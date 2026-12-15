import type { APIGatewayProxyResult } from "aws-lambda";
// Domain modules are shared with the frontend and daily pipeline (compiled to CommonJS by tsc).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const universe = require("./pages/stonks/src/domain/universe");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const schedule = require("./pages/stonks/src/domain/schedule");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const metricsMod = require("./pages/stonks/src/domain/metrics");

export interface StonksEvent {
  httpMethod?: string;
  path?: string;
  rawPath?: string;
  rawQueryString?: string;
  queryStringParameters?: Record<string, string | undefined>;
  requestContext?: { http?: { method?: string } };
}

export interface RawLiveQuote {
  symbol: string;
  price: number;
  previousClose: number;
  marketState: string | null;
  preMarketChangePercent: number | null;
  postMarketChangePercent: number | null;
  marketCap: number | null;
  forwardPE: number | null;
  quoteType: string | null;
  name: string | null;
}

const YAHOO_USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";
const COOKIE_SETUP_URL = "https://fc.yahoo.com/v1/test";
const CRUMB_URL = "https://query2.finance.yahoo.com/v1/test/getcrumb";
const QUOTE_BASE_URL = "https://query2.finance.yahoo.com/v7/finance/quote";
const CHART_BASE_URL = "https://query2.finance.yahoo.com/v8/finance/chart/";

const BATCH_SIZE = 60;
const MAX_EXTRA_SYMBOLS = 25;
const SYMBOL_RE = /^[A-Z0-9^.=_-]{1,12}$/;

interface YahooSession {
  cookie: string;
  crumb: string;
  fetchedAt: number;
}

let cachedSession: YahooSession | null = null;
const SESSION_TTL_MS = 20 * 60 * 1000;

export function resetYahooSessionForTests(): void {
  cachedSession = null;
}

function jsonResponse(statusCode: number, body: unknown, maxAgeSeconds: number): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": `public, max-age=${maxAgeSeconds}`,
    },
    body: JSON.stringify(body),
  };
}

function parseQueryParams(event: StonksEvent): URLSearchParams {
  if (event.rawQueryString) {
    return new URLSearchParams(event.rawQueryString);
  }
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(event.queryStringParameters ?? {})) {
    if (v !== undefined) params.set(k, v);
  }
  return params;
}

function extractCookies(headers: Headers): string {
  const maybeGetSetCookie = (headers as Headers & { getSetCookie?: () => string[] }).getSetCookie;
  const rawList = typeof maybeGetSetCookie === "function"
    ? maybeGetSetCookie.call(headers)
    : [headers.get("set-cookie")].filter((v): v is string => Boolean(v));
  return rawList
    .map((c) => c.split(";")[0]?.trim())
    .filter(Boolean)
    .join("; ");
}

async function fetchYahooSession(forceRefresh = false): Promise<YahooSession | null> {
  if (!forceRefresh && cachedSession && Date.now() - cachedSession.fetchedAt < SESSION_TTL_MS) {
    return cachedSession;
  }

  let cookie = "";
  try {
    const r1 = await fetch(COOKIE_SETUP_URL, {
      headers: { "User-Agent": YAHOO_USER_AGENT },
      redirect: "manual",
    });
    cookie = extractCookies(r1.headers);
  } catch {
    return null;
  }
  if (!cookie) return null;

  try {
    const r2 = await fetch(CRUMB_URL, {
      headers: { "User-Agent": YAHOO_USER_AGENT, Cookie: cookie },
    });
    if (!r2.ok) return null;
    const crumb = (await r2.text()).trim();
    if (!crumb) return null;
    cachedSession = { cookie, crumb, fetchedAt: Date.now() };
    return cachedSession;
  } catch {
    return null;
  }
}

function finiteNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function mapQuoteResult(item: Record<string, unknown>, liveState: string): RawLiveQuote | null {
  const symbol = typeof item.symbol === "string" ? item.symbol : null;
  const price = finiteNumber(item.regularMarketPrice);
  const previousClose = finiteNumber(item.regularMarketPreviousClose);
  if (!symbol || price === null || previousClose === null) return null;

  const quoteType = typeof item.quoteType === "string" ? item.quoteType : null;
  const rawPE = finiteNumber(item.forwardPE);
  const forwardPE = quoteType !== "ETF" && rawPE !== null && rawPE > 0 ? rawPE : null;
  const rawCap = finiteNumber(item.marketCap);
  const marketCap = quoteType !== "ETF" && rawCap !== null && rawCap > 0 ? rawCap : null;

  const rawPre = finiteNumber(item.preMarketChangePercent);
  const rawPost = finiteNumber(item.postMarketChangePercent);

  const preMarketChangePercent = liveState === schedule.MARKET_STATE.PRE_MARKET ? (rawPre ?? 0) : rawPre;
  const postMarketChangePercent = liveState === schedule.MARKET_STATE.AFTER_HOURS ? (rawPost ?? 0) : rawPost;

  const name = (typeof item.longName === "string" && item.longName)
    || (typeof item.shortName === "string" && item.shortName)
    || null;

  return {
    symbol,
    price,
    previousClose,
    marketState: typeof item.marketState === "string" ? item.marketState : null,
    preMarketChangePercent,
    postMarketChangePercent,
    marketCap,
    forwardPE,
    quoteType,
    name,
  };
}

type BatchOutcome =
  | { kind: "ok"; results: Record<string, unknown>[] }
  | { kind: "rateLimited" }
  | { kind: "failed" };

async function fetchQuoteBatch(symbols: string[], session: YahooSession): Promise<BatchOutcome> {
  const url = `${QUOTE_BASE_URL}?symbols=${encodeURIComponent(symbols.join(","))}&crumb=${encodeURIComponent(session.crumb)}`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": YAHOO_USER_AGENT, Cookie: session.cookie },
    });
    if (res.status === 429) return { kind: "rateLimited" };
    if (!res.ok) return { kind: "failed" };
    const payload = (await res.json()) as { quoteResponse?: { result?: Record<string, unknown>[] } };
    const results = payload?.quoteResponse?.result;
    if (!Array.isArray(results)) return { kind: "failed" };
    return { kind: "ok", results };
  } catch {
    return { kind: "failed" };
  }
}

async function fetchLiveQuotes(symbols: string[], now = new Date()): Promise<{
  quotes: Record<string, RawLiveQuote>;
  etfSymbols: string[];
  isComplete: boolean;
}> {
  const unique = [...new Set(symbols)];
  const quotes: Record<string, RawLiveQuote> = {};
  const etfSet = new Set<string>();
  let isComplete = true;

  let session = await fetchYahooSession(false);
  if (!session) return { quotes, etfSymbols: [], isComplete: false };

  const liveState: string = schedule.getDaySchedule(now).state;
  let hasRefreshed = false;

  const chunks: string[][] = [];
  for (let i = 0; i < unique.length; i += BATCH_SIZE) {
    chunks.push(unique.slice(i, i + BATCH_SIZE));
  }

  for (let i = 0; i < chunks.length; i += 1) {
    const chunk = chunks[i];
    let outcome = await fetchQuoteBatch(chunk, session);
    if (outcome.kind === "failed" && !hasRefreshed) {
      hasRefreshed = true;
      const fresh = await fetchYahooSession(true);
      if (fresh) {
        session = fresh;
        outcome = await fetchQuoteBatch(chunk, session);
      }
    }
    if (outcome.kind !== "ok") {
      isComplete = false;
      break;
    }
    for (const raw of outcome.results) {
      const mapped = mapQuoteResult(raw, liveState);
      if (mapped) {
        quotes[mapped.symbol] = mapped;
        if (mapped.quoteType === "ETF") etfSet.add(mapped.symbol);
      }
    }
  }

  return { quotes, etfSymbols: [...etfSet], isComplete };
}

async function fetchChartSeries(
  symbol: string,
  period1: number,
  period2: number,
  interval: "1d" | "1wk",
): Promise<{ closes: number[]; timestamps: number[] } | null> {
  const url = `${CHART_BASE_URL}${encodeURIComponent(symbol)}?period1=${period1}&period2=${period2}&interval=${interval}`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": YAHOO_USER_AGENT } });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      chart?: {
        result?: Array<{
          timestamp?: number[];
          indicators?: { quote?: Array<{ close?: Array<number | null> }> };
        }>;
      };
    };
    const first = data?.chart?.result?.[0];
    const rawTs = first?.timestamp;
    const rawCloses = first?.indicators?.quote?.[0]?.close;
    if (!Array.isArray(rawTs) || !Array.isArray(rawCloses)) return null;

    const closes: number[] = [];
    const timestamps: number[] = [];
    const len = Math.min(rawTs.length, rawCloses.length);
    for (let i = 0; i < len; i += 1) {
      const c = rawCloses[i];
      if (typeof c === "number" && Number.isFinite(c)) {
        timestamps.push(rawTs[i]);
        closes.push(c);
      }
    }
    return closes.length > 0 ? { closes, timestamps } : null;
  } catch {
    return null;
  }
}

async function handleQuotes(event: StonksEvent): Promise<APIGatewayProxyResult> {
  const now = new Date();
  const params = parseQueryParams(event);
  const extraRaw = params.get("extra") ?? "";
  const extraSymbols = extraRaw
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => SYMBOL_RE.test(s))
    .slice(0, MAX_EXTRA_SYMBOLS);

  const requested = [...(universe.ALL_UNIVERSE_SYMBOLS as string[]), ...extraSymbols];
  const { quotes, etfSymbols, isComplete } = await fetchLiveQuotes(requested, now);

  const count = Object.keys(quotes).length;
  if (count === 0) {
    return jsonResponse(502, { error: "Yahoo quote fetch failed" }, 30);
  }

  const daySchedule = schedule.getDaySchedule(now);
  const isClosed = daySchedule.state === schedule.MARKET_STATE.CLOSED;
  const maxAge = isClosed ? 180 : 45;
  const benchmarkState = quotes[universe.BENCHMARK_SYMBOL]?.marketState ?? null;

  return jsonResponse(200, {
    fetchedAt: now.toISOString(),
    marketState: benchmarkState,
    isComplete,
    count,
    etfSymbols,
    quotes,
  }, maxAge);
}

async function handleLookup(event: StonksEvent): Promise<APIGatewayProxyResult> {
  const params = parseQueryParams(event);
  const symbol = (params.get("symbol") ?? "").trim().toUpperCase();
  if (!SYMBOL_RE.test(symbol)) {
    return jsonResponse(400, { error: "Invalid symbol" }, 60);
  }

  const now = new Date();
  const period2 = Math.floor(now.getTime() / 1000);
  const dailyPeriod1 = period2 - metricsMod.lookbackSecondsYears(3.0);
  const weeklyPeriod1 = period2 - metricsMod.lookbackSecondsYears(11.0);

  const [live, dailySeries, weeklySeries] = await Promise.all([
    fetchLiveQuotes([symbol], now),
    fetchChartSeries(symbol, dailyPeriod1, period2, "1d"),
    fetchChartSeries(symbol, weeklyPeriod1, period2, "1wk"),
  ]);

  const quote = live.quotes[symbol];
  if (!quote) {
    return jsonResponse(404, { error: `${symbol} isn't a valid symbol` }, 120);
  }

  let daily = null;
  if (dailySeries) {
    const closeDate = schedule.mostRecentClose(now);
    const lastCompletedDayKey: string = closeDate
      ? schedule.easternDayKey(closeDate)
      : schedule.easternDayKey(now);
    const isCrypto = symbol.endsWith("-USD");
    const completedCloses: number[] = [];
    const completedTs: number[] = [];
    for (let i = 0; i < dailySeries.closes.length; i += 1) {
      const barDayKey: string = schedule.easternDayKey(new Date(dailySeries.timestamps[i] * 1000));
      if (isCrypto || barDayKey <= lastCompletedDayKey) {
        completedCloses.push(dailySeries.closes[i]);
        completedTs.push(dailySeries.timestamps[i]);
      }
    }
    if (completedCloses.length > 0) {
      daily = metricsMod.buildDailyMetrics(completedCloses, completedTs, now);
    }
  }

  const weekly = weeklySeries
    ? metricsMod.buildWeeklyMetrics(weeklySeries.closes, weeklySeries.timestamps, now)
    : null;

  return jsonResponse(200, {
    symbol,
    fetchedAt: now.toISOString(),
    quote,
    metrics: { daily, weekly },
  }, 60);
}

export async function handleStonks(event: StonksEvent): Promise<APIGatewayProxyResult> {
  const method = (event.requestContext?.http?.method ?? event.httpMethod ?? "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return {
      statusCode: 405,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store", Allow: "GET, HEAD" },
      body: JSON.stringify({ error: "Method Not Allowed" }),
    };
  }

  const path = (event.rawPath ?? event.path ?? "").replace(/\/+$/, "");
  if (path.endsWith("/api/stonks/quotes")) {
    return handleQuotes(event);
  }
  if (path.endsWith("/api/stonks/lookup")) {
    return handleLookup(event);
  }

  return jsonResponse(404, { error: "Not Found" }, 60);
}
