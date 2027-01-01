import { createHash } from "crypto";
import type { SESv2Client } from "@aws-sdk/client-sesv2";
import type { APIGatewayProxyResult } from "aws-lambda";

// The recipient never appears in the repo or the page bundle: the deploy
// workflow copies the CONTACT_EMAIL GitHub secret into the Lambda environment.
// The sender is a verified SES identity on the site's own domain.
const DEFAULT_FROM = "alanmarcero.com contact form <contact@alanmarcero.com>";

// Spam and abuse defences, in the order the handler applies them:
//   origin      — Origin must match this site; Sec-Fetch-Site cannot be cross-site
//   body size   — oversized raw bodies are rejected before Base64 or JSON parsing
//   honeypot    — a field humans never see; a filled one is a bot
//   fill time   — a form completed faster than a person could type it
//   stamp       — proof of work bound to the message via canonical JSON array
//   freshness   — the stamp's timestamp must be recent (no stockpiling)
//   content     — strict email syntax, control/bidi stripping, length and link caps
//   replay      — the same stamp digest is accepted once per container
//   rate limit  — bounded container-wide send rate with zero IP tracking
// Bot-detected submissions get the same 200 a real one does, so a bot learns
// nothing from the response.
export const POW_BITS = 16;
const MIN_FILL_MS = 3_000;
const MAX_STAMP_AGE_MS = 15 * 60_000;
const MAX_CLOCK_SKEW_MS = 60_000;
const RATE_WINDOW_MS = 10 * 60_000;
const RATE_MAX = 5;
const MAX_SEEN_STAMPS = 1_000;
const MAX_RAW_BODY_LENGTH = 65_536;
const MAX_LINKS = 2;
const MAX_EMAIL_LOCAL = 64;

const LIMITS = { name: 100, email: 254, message: 5000 } as const;
const MIN_MESSAGE = 10;

const ALLOWED_ORIGINS = new Set([
  "https://alanmarcero.com",
  "https://www.alanmarcero.com",
]);
const ALLOWED_FETCH_SITES = new Set(["same-origin", "same-site"]);

const EMAIL_LOCAL_RE = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
const EMAIL_DOMAIN_RE = /^(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;
const SINGLE_LINK_RE = /https?:\/\/|www\./i;
const LINK_RE = /https?:\/\/|www\./gi;
const INVISIBLE_FORMAT_RE = /[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
// eslint-disable-next-line no-control-regex
const HEADER_CTRL_RE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g;
// eslint-disable-next-line no-control-regex
const BODY_CTRL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g;

export const CONTACT_HEADERS: Record<string, string> = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};

export interface ContactEvent {
  body?: string | null;
  isBase64Encoded?: boolean;
  headers?: Record<string, string | undefined>;
}

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
  website: string;
  elapsedMs: number;
  ts: number;
  nonce: number;
}

export type SendMail = (args: { from: string; to: string; replyTo: string; subject: string; text: string }) => Promise<void>;

const respond = (statusCode: number, body: unknown): APIGatewayProxyResult => ({
  statusCode,
  headers: CONTACT_HEADERS,
  body: JSON.stringify(body),
});
const OK = () => respond(200, { ok: true });
const reject = (statusCode: number, error: string) => respond(statusCode, { error });

// Must match src/utils/contactStamp.js byte for byte.
export const stampInput = (p: Pick<ContactPayload, "name" | "email" | "message" | "ts" | "nonce">): string =>
  JSON.stringify([p.ts, p.name, p.email, p.message, p.nonce]);

export const leadingZeroBits = (digest: Buffer): number => {
  let bits = 0;
  for (const byte of digest) {
    if (byte === 0) {
      bits += 8;
      continue;
    }
    return bits + Math.clz32(byte) - 24;
  }
  return bits;
};

const stampDigest = (p: ContactPayload): Buffer =>
  createHash("sha256").update(stampInput(p)).digest();

const asString = (v: unknown): string => (typeof v === "string" ? v : "");
const asNumber = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : NaN);

const parseJsonObject = (raw: string): Record<string, unknown> | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

export const parsePayload = (event: ContactEvent): ContactPayload | null => {
  if (!event.body || event.body.length > MAX_RAW_BODY_LENGTH) return null;
  const raw = event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : event.body;
  const data = parseJsonObject(raw);
  if (!data) return null;
  return {
    name: asString(data.name).trim(),
    email: asString(data.email).trim(),
    message: asString(data.message).trim(),
    website: asString(data.website),
    elapsedMs: asNumber(data.elapsedMs),
    ts: asNumber(data.ts),
    nonce: asNumber(data.nonce),
  };
};

// Strip invisible bidi/zero-width spoof chars and collapse control or line-break runs.
const oneLine = (s: string): string =>
  s.replace(INVISIBLE_FORMAT_RE, "").replace(HEADER_CTRL_RE, " ").trim();

const cleanMessage = (s: string): string =>
  s.replace(/\r\n?/g, "\n").replace(INVISIBLE_FORMAT_RE, "").replace(BODY_CTRL_RE, "").trim();

const isValidEmail = (email: string): boolean => {
  if (!email || email.length > LIMITS.email) return false;
  const at = email.indexOf("@");
  if (at <= 0 || at > MAX_EMAIL_LOCAL || email.indexOf("@", at + 1) !== -1) return false;
  return EMAIL_LOCAL_RE.test(email.slice(0, at)) && EMAIL_DOMAIN_RE.test(email.slice(at + 1));
};

// Validation failures a person can fix; returned as a message they can read.
export const validationError = (p: ContactPayload): string | null => {
  const name = oneLine(p.name);
  if (!name || p.name.length > LIMITS.name) return "Please enter your name.";
  if (SINGLE_LINK_RE.test(name)) return "Please enter your name without links.";
  if (!isValidEmail(p.email)) return "Please enter a valid email address.";
  const message = cleanMessage(p.message);
  if (message.length < MIN_MESSAGE) return "Your message is a little short.";
  if (p.message.length > LIMITS.message) return "Your message is too long.";
  if ((message.match(LINK_RE) ?? []).length > MAX_LINKS) return "Please include no more than two links.";
  return null;
};

const header = (event: ContactEvent, name: string): string | undefined => {
  const headers = event.headers ?? {};
  return headers[name] ?? Object.entries(headers).find(([k]) => k.toLowerCase() === name)?.[1];
};

// Per-container memory: a warm Lambda keeps it, a cold one starts clean.
// Best effort by design — the stamp is the defence that holds across containers.
const recentSends: number[] = [];
const seenStamps = new Map<string, number>();

export const resetContactState = (): void => {
  recentSends.length = 0;
  seenStamps.clear();
};

const rateLimited = (now: number): boolean => {
  const active = recentSends.filter(t => now - t < RATE_WINDOW_MS);
  recentSends.length = 0;
  recentSends.push(...active);
  if (recentSends.length >= RATE_MAX) return true;
  recentSends.push(now);
  return false;
};

const replayed = (stampKey: string, now: number): boolean => {
  seenStamps.forEach((at, key) => {
    if (now - at > MAX_STAMP_AGE_MS) seenStamps.delete(key);
  });
  if (seenStamps.has(stampKey)) return true;
  if (seenStamps.size >= MAX_SEEN_STAMPS) {
    const oldestKey = seenStamps.keys().next().value;
    if (oldestKey !== undefined) seenStamps.delete(oldestKey);
  }
  seenStamps.set(stampKey, now);
  return false;
};

const describeSendError = (err: unknown): string => {
  const code = err instanceof Error && err.name ? err.name : "UnknownError";
  const status = (err as { $metadata?: { httpStatusCode?: unknown } })?.$metadata?.httpStatusCode;
  return typeof status === "number" ? `${code} (${status})` : code;
};

// The SDK ships with the Lambda Node.js runtime, so it is not bundled. It is
// loaded on first send: a playlist request never pays for it, and a problem
// loading it can only break this route.
let sesClient: SESv2Client | undefined;
const sesSend: SendMail = async ({ from, to, replyTo, subject, text }) => {
  const { SESv2Client, SendEmailCommand } = await import("@aws-sdk/client-sesv2");
  sesClient ??= new SESv2Client({});
  await sesClient.send(new SendEmailCommand({
    FromEmailAddress: from,
    Destination: { ToAddresses: [to] },
    ReplyToAddresses: [replyTo],
    Content: {
      Simple: {
        Subject: { Data: subject, Charset: "UTF-8" },
        Body: { Text: { Data: text, Charset: "UTF-8" } },
      },
    },
  }));
};

export const handleContact = async (
  event: ContactEvent,
  { now = Date.now(), send = sesSend }: { now?: number; send?: SendMail } = {},
): Promise<APIGatewayProxyResult> => {
  const to = process.env.CONTACT_EMAIL;
  if (!to) return reject(503, "Contact form is unavailable.");

  const origin = header(event, "origin");
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return reject(403, "Forbidden");

  const fetchSite = header(event, "sec-fetch-site")?.trim().toLowerCase();
  if (fetchSite && !ALLOWED_FETCH_SITES.has(fetchSite)) return reject(403, "Forbidden");

  const contentType = header(event, "content-type")?.split(";")[0]?.trim().toLowerCase();
  if (contentType !== "application/json") return reject(415, "Unsupported Media Type");

  if (event.body && event.body.length > MAX_RAW_BODY_LENGTH) {
    return reject(413, "Your message is too long.");
  }

  const p = parsePayload(event);
  if (!p) return reject(400, "Invalid request.");

  if (p.website) return OK();
  if (!Number.isFinite(p.elapsedMs) || p.elapsedMs < MIN_FILL_MS) return OK();

  if (!Number.isSafeInteger(p.nonce) || p.nonce < 0 || !Number.isSafeInteger(p.ts) || p.ts <= 0) {
    return reject(400, "Invalid request.");
  }
  if (now - p.ts > MAX_STAMP_AGE_MS || p.ts - now > MAX_CLOCK_SKEW_MS) {
    return reject(400, "This form has expired. Please reload the page and try again.");
  }
  const digest = stampDigest(p);
  if (leadingZeroBits(digest) < POW_BITS) return reject(400, "Invalid request.");

  const problem = validationError(p);
  if (problem) return reject(400, problem);

  if (replayed(digest.toString("hex"), now)) return OK();
  if (rateLimited(now)) return reject(429, "Too many messages. Please try again later.");

  const name = oneLine(p.name);
  const message = cleanMessage(p.message);
  try {
    await send({
      from: process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM,
      to,
      replyTo: p.email,
      subject: `Contact form: ${name}`,
      text: `From: ${name} <${p.email}>\n\n${message}\n`,
    });
  } catch (err) {
    console.error("Contact send failed", describeSendError(err));
    return reject(502, "Your message could not be sent. Please try again later.");
  }
  return OK();
};
