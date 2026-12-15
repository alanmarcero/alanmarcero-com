import { handleStonks, resetYahooSessionForTests } from "./stonks";
import { handler } from "./index";

describe("stonks Lambda handler", () => {
  beforeEach(() => {
    resetYahooSessionForTests();
    global.fetch = jest.fn();
  });

  function mockYahooQuotesResponse(quotes: Record<string, unknown>[]) {
    (global.fetch as jest.Mock).mockImplementation(async (url: string) => {
      if (url.includes("fc.yahoo.com")) {
        return {
          ok: false,
          status: 404,
          headers: new Headers({ "set-cookie": "A3=testcookie; Path=/" }),
          text: async () => "",
        };
      }
      if (url.includes("/getcrumb")) {
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          text: async () => "testcrumb123",
        };
      }
      if (url.includes("/v7/finance/quote")) {
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          json: async () => ({ quoteResponse: { result: quotes } }),
        };
      }
      if (url.includes("/v8/finance/chart/")) {
        const now = Math.floor(Date.now() / 1000);
        const ts = Array.from({ length: 12 }, (_, i) => now - (12 - i) * 86400 * 7);
        const closes = ts.map((_, i) => 100 + i * 2);
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          json: async () => ({
            chart: {
              result: [{ timestamp: ts, indicators: { quote: [{ close: closes }] } }],
            },
          }),
        };
      }
      return { ok: false, status: 404, headers: new Headers(), json: async () => ({}) };
    });
  }

  it("rejects non-GET methods with 405", async () => {
    const res = await handleStonks({
      rawPath: "/api/stonks/quotes",
      requestContext: { http: { method: "POST" } },
    });
    expect(res.statusCode).toBe(405);
    expect(res.headers?.Allow).toBe("GET, HEAD");
  });

  it("serves batched live quotes through the main index handler", async () => {
    mockYahooQuotesResponse([
      {
        symbol: "SPY",
        regularMarketPrice: 600.5,
        regularMarketPreviousClose: 595.0,
        quoteType: "ETF",
        marketState: "REGULAR",
        shortName: "SPDR S&P 500",
        forwardPE: -12,
      },
      {
        symbol: "NVDA",
        regularMarketPrice: 140.0,
        regularMarketPreviousClose: 135.0,
        quoteType: "EQUITY",
        marketCap: 3400000000000,
        forwardPE: 29.4,
        marketState: "REGULAR",
        longName: "NVIDIA Corporation",
      },
    ]);

    const res = await handler({
      rawPath: "/api/stonks/quotes",
      requestContext: { http: { method: "GET" } },
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers?.["Content-Type"]).toBe("application/json");
    expect(String(res.headers?.["Cache-Control"])).toMatch(/^public, max-age=/);

    const body = JSON.parse(res.body);
    expect(body.quotes.SPY.marketCap).toBeNull();
    expect(body.quotes.SPY.forwardPE).toBeNull();
    expect(body.quotes.NVDA.marketCap).toBe(3400000000000);
    expect(body.quotes.NVDA.forwardPE).toBe(29.4);
    expect(body.etfSymbols).toContain("SPY");
  });

  it("returns cached 502 when Yahoo session cannot be established", async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new Error("offline"));

    const res = await handleStonks({
      rawPath: "/api/stonks/quotes",
      requestContext: { http: { method: "GET" } },
    });

    expect(res.statusCode).toBe(502);
    expect(res.headers?.["Cache-Control"]).toBe("public, max-age=30");
  });

  it("validates and looks up an individual symbol with daily & weekly metrics", async () => {
    mockYahooQuotesResponse([
      {
        symbol: "RKLB",
        regularMarketPrice: 32.5,
        regularMarketPreviousClose: 31.0,
        quoteType: "EQUITY",
        marketCap: 16000000000,
        marketState: "REGULAR",
        longName: "Rocket Lab USA, Inc.",
      },
    ]);

    const bad = await handleStonks({
      rawPath: "/api/stonks/lookup",
      rawQueryString: "symbol=bad$sym!",
      requestContext: { http: { method: "GET" } },
    });
    expect(bad.statusCode).toBe(400);

    const ok = await handleStonks({
      rawPath: "/api/stonks/lookup",
      rawQueryString: "symbol=rklb",
      requestContext: { http: { method: "GET" } },
    });
    expect(ok.statusCode).toBe(200);
    const body = JSON.parse(ok.body);
    expect(body.symbol).toBe("RKLB");
    expect(body.quote.price).toBe(32.5);
    expect(body.metrics.daily).toBeTruthy();
    expect(body.metrics.weekly).toBeTruthy();
  });
});
