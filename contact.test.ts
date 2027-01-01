import { createHash } from "crypto";
import {
  CONTACT_HEADERS, handleContact, resetContactState, stampInput, leadingZeroBits, validationError,
  POW_BITS, type ContactPayload, type SendMail,
} from "./contact";
import { handler } from "./index";

const NOW = 1_800_000_000_000;

const mint = (fields: Omit<ContactPayload, "nonce" | "website" | "elapsedMs">): number => {
  for (let nonce = 0; ; nonce++) {
    const digest = createHash("sha256").update(stampInput({ ...fields, nonce })).digest();
    if (leadingZeroBits(digest) >= POW_BITS) return nonce;
  }
};

const BASE = { name: "Ada", email: "ada@example.com", message: "Loved the JP-08 bank, thanks!", ts: NOW - 10_000 };
const GOOD_NONCE = mint(BASE);

const payload = (over: Partial<ContactPayload> = {}): ContactPayload => ({
  ...BASE, website: "", elapsedMs: 20_000, nonce: GOOD_NONCE, ...over,
});

const event = (body: unknown, headers: Record<string, string> = {}) => ({
  body: typeof body === "string" ? body : JSON.stringify(body),
  headers: {
    origin: "https://alanmarcero.com",
    "content-type": "application/json",
    ...headers,
  },
});

let send: jest.MockedFunction<SendMail>;
const run = (e: ReturnType<typeof event>) => handleContact(e, { now: NOW, send });

beforeEach(() => {
  resetContactState();
  process.env.CONTACT_EMAIL = "owner@example.net";
  delete process.env.CONTACT_FROM_EMAIL;
  send = jest.fn().mockResolvedValue(undefined);
});

describe("handleContact", () => {
  it("sends a valid message without tracking or emailing any IP address", async () => {
    const res = await run(event(payload(), { "x-site-viewer-ip": "203.0.113.9" }));
    expect(res.statusCode).toBe(200);
    expect(res.headers).toEqual(CONTACT_HEADERS);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      to: "owner@example.net",
      replyTo: "ada@example.com",
      subject: "Contact form: Ada",
      from: expect.stringContaining("@alanmarcero.com"),
      text: `From: Ada <ada@example.com>\n\n${BASE.message}\n`,
    }));
    expect(send.mock.calls[0][0].text).not.toContain("203.0.113.9");
    expect(send.mock.calls[0][0].text).not.toContain("IP:");
  });

  it("never returns the recipient address", async () => {
    const res = await run(event(payload()));
    expect(res.body).not.toContain("owner@example.net");
  });

  it("is unavailable when CONTACT_EMAIL is not configured", async () => {
    delete process.env.CONTACT_EMAIL;
    expect((await run(event(payload()))).statusCode).toBe(503);
    expect(send).not.toHaveBeenCalled();
  });

  it("rejects a foreign, localhost, or missing Origin", async () => {
    expect((await run(event(payload(), { origin: "https://evil.example" }))).statusCode).toBe(403);
    expect((await run(event(payload(), { origin: "http://localhost:5173" }))).statusCode).toBe(403);
    const noOrigin = { body: JSON.stringify(payload()), headers: {} };
    expect((await handleContact(noOrigin, { now: NOW, send })).statusCode).toBe(403);
    expect(send).not.toHaveBeenCalled();
  });

  it("rejects non-same-site Sec-Fetch-Site headers", async () => {
    expect((await run(event(payload(), { "sec-fetch-site": "cross-site" }))).statusCode).toBe(403);
    expect((await run(event(payload(), { "sec-fetch-site": "none" }))).statusCode).toBe(403);
    expect(send).not.toHaveBeenCalled();
    expect((await run(event(payload(), { "sec-fetch-site": "same-origin" }))).statusCode).toBe(200);
  });

  it("rejects non-JSON Content-Type", async () => {
    expect((await run(event(payload(), { "content-type": "text/plain" }))).statusCode).toBe(415);
    expect(send).not.toHaveBeenCalled();
  });

  it("rejects oversized raw payloads with 413", async () => {
    expect((await run(event("x".repeat(65_537)))).statusCode).toBe(413);
    expect(send).not.toHaveBeenCalled();
  });

  it("rejects malformed or non-object JSON", async () => {
    expect((await run(event("{nope"))).statusCode).toBe(400);
    expect((await run(event("[]"))).statusCode).toBe(400);
  });

  it("decodes a base64 body", async () => {
    const e = { ...event(payload()), isBase64Encoded: true };
    e.body = Buffer.from(e.body).toString("base64");
    expect((await handleContact(e, { now: NOW, send })).statusCode).toBe(200);
    expect(send).toHaveBeenCalled();
  });

  it("silently drops a filled honeypot", async () => {
    const res = await run(event(payload({ website: "http://spam.example" })));
    expect(res.statusCode).toBe(200);
    expect(send).not.toHaveBeenCalled();
  });

  it("silently drops a form filled faster than a person could", async () => {
    const res = await run(event(payload({ elapsedMs: 800 })));
    expect(res.statusCode).toBe(200);
    expect(send).not.toHaveBeenCalled();
  });

  it("rejects a missing, negative, or wrong proof of work", async () => {
    expect((await run(event(payload({ nonce: GOOD_NONCE + 1 })))).statusCode).toBe(400);
    expect((await run(event(payload({ nonce: -1 })))).statusCode).toBe(400);
    expect((await run(event({ ...payload(), nonce: "x" }))).statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it("rejects a stamp bound to a different message", async () => {
    expect((await run(event(payload({ message: "A different message entirely." })))).statusCode).toBe(400);
  });

  it("rejects a stale or future-dated stamp", async () => {
    const stale = { ...BASE, ts: NOW - 16 * 60_000 };
    const future = { ...BASE, ts: NOW + 5 * 60_000 };
    expect((await run(event(payload({ ...stale, nonce: mint(stale) })))).statusCode).toBe(400);
    expect((await run(event(payload({ ...future, nonce: mint(future) })))).statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it("accepts a replayed stamp once", async () => {
    await run(event(payload()));
    const res = await run(event(payload()));
    expect(res.statusCode).toBe(200);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("rate-limits the container after five messages without tracking IPs", async () => {
    const sendNumbered = (n: number) => {
      const f = { ...BASE, email: `user${n}@example.com`, message: `${BASE.message} #${n}` };
      return run(event(payload({ ...f, nonce: mint(f) })));
    };
    expect((await sendNumbered(1)).statusCode).toBe(200);
    expect((await sendNumbered(2)).statusCode).toBe(200);
    expect((await sendNumbered(3)).statusCode).toBe(200);
    expect((await sendNumbered(4)).statusCode).toBe(200);
    expect((await sendNumbered(5)).statusCode).toBe(200);
    expect((await sendNumbered(6)).statusCode).toBe(429);
    expect(send).toHaveBeenCalledTimes(5);
  });

  it("strips line breaks, control chars, and bidi overrides from the subject and body", async () => {
    const f = { ...BASE, name: "Ada\u202e\r\nBcc: x@y.z", message: "Hello\u202e\u0007 world, lovely patches." };
    await run(event(payload({ ...f, nonce: mint(f) })));
    expect(send.mock.calls[0][0].subject).toBe("Contact form: Ada Bcc: x@y.z");
    expect(send.mock.calls[0][0].text).toContain("Hello world, lovely patches.");
  });

  it("returns a generic 502 and redacts email addresses from logs when SES fails", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    const sesErr = Object.assign(new Error("MessageRejected: owner@example.net not verified"), {
      name: "MessageRejected",
      $metadata: { httpStatusCode: 400 },
    });
    send.mockRejectedValue(sesErr);
    const res = await run(event(payload()));
    expect(res.statusCode).toBe(502);
    expect(res.body).not.toContain("owner@example.net");
    expect(JSON.stringify(spy.mock.calls)).not.toContain("owner@example.net");
    expect(spy).toHaveBeenCalledWith("Contact send failed", "MessageRejected (400)");
    spy.mockRestore();
  });

  it("uses CONTACT_FROM_EMAIL when set", async () => {
    process.env.CONTACT_FROM_EMAIL = "Site <hello@alanmarcero.com>";
    await run(event(payload()));
    expect(send.mock.calls[0][0].from).toBe("Site <hello@alanmarcero.com>");
  });
});

describe("validationError", () => {
  it.each([
    [{ name: "" }, /name/],
    [{ name: "\u200b\u0007" }, /name/],
    [{ name: "x".repeat(101) }, /name/],
    [{ name: "Ada https://evil.example" }, /links/],
    [{ email: "not-an-email" }, /email/],
    [{ email: "a@b" }, /email/],
    [{ email: "ada\u0000@example.com" }, /email/],
    [{ email: ".ada@example.com" }, /email/],
    [{ email: "ada..b@example.com" }, /email/],
    [{ email: "ada@-example.com" }, /email/],
    [{ email: `${"a".repeat(65)}@example.com` }, /email/],
    [{ message: "hi" }, /short/],
    [{ message: `hi${"\u200b".repeat(10)}` }, /short/],
    [{ message: "x".repeat(5001) }, /long/],
    [{ message: "see http://a.example http://b.example www.c.example" }, /links/],
    [{ message: "see https:\u200b//a.example http://b.example www.c.example" }, /links/],
  ])("rejects %o", (over, pattern) => {
    expect(validationError(payload(over))).toMatch(pattern);
  });

  it("accepts a normal message with a link", () => {
    expect(validationError(payload({ message: "My track: https://example.com/x" }))).toBeNull();
  });
});

describe("handler routing", () => {
  it("sends a Function URL POST to /api/contact to the contact handler", async () => {
    process.env.YOUTUBE_API_KEY = "k";
    global.fetch = jest.fn();
    delete process.env.CONTACT_EMAIL;
    const res = await handler({
      rawPath: "/api/contact",
      requestContext: { http: { method: "POST" } },
      headers: {},
      body: "{}",
    });
    expect(res.statusCode).toBe(503);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it.each(["GET", "OPTIONS", "PUT"])("rejects %s on the contact route without calling YouTube", async (method) => {
    process.env.YOUTUBE_API_KEY = "k";
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [] }) });
    const res = await handler({ rawPath: "/api/contact/", requestContext: { http: { method } } });
    expect(res.statusCode).toBe(405);
    expect(res.headers).toMatchObject({ ...CONTACT_HEADERS, Allow: "POST" });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("keeps GET /api on the playlist", async () => {
    process.env.YOUTUBE_API_KEY = "k";
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [] }) });
    const res = await handler({ rawPath: "/api", requestContext: { http: { method: "GET" } } });
    expect(res.statusCode).toBe(200);
    expect(global.fetch).toHaveBeenCalled();
  });
});
