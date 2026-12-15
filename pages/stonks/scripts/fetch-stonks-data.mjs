#!/usr/bin/env node
/**
 * Fetches Yahoo Finance daily/weekly history, live v7 quotes, and screener market-cap fallbacks
 * for the entire Stonks universe (~383 symbols), computes exact technical metrics & Stat Trends
 * history, and writes:
 *   - metrics.json          (daily & weekly metrics, market caps, ETF list, company names, stat refs)
 *   - quotes-snapshot.json  (latest v7 quotes baseline / fallback)
 *   - stat-history.json     (accumulated daily Stat Trends log, backfilled from historical series)
 *
 * Usage:
 *   node pages/stonks/scripts/fetch-stonks-data.mjs --out .stonks-data
 *   node pages/stonks/scripts/fetch-stonks-data.mjs --out .stonks-data --existing-history .stonks-data/stat-history.json
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_UNIVERSE_SYMBOLS,
  BENCHMARK_SYMBOL,
  YTD_START_PRICE_OVERRIDES,
} from '../src/domain/universe.js';
import {
  MARKET_STATE,
  SECONDS_PER_DAY,
  easternDayKey,
  getDaySchedule,
  mostRecentClose,
} from '../src/domain/schedule.js';
import {
  buildDailyMetrics,
  buildWeeklyMetrics,
  calculateEMAValues,
  closeOnOrBefore,
  computeMarketStats,
  lookbackSecondsYears,
  marketStatSinceDefinitions,
  oneBarPerWeek,
  ytdStartPrice,
} from '../src/domain/metrics.js';

const YAHOO_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
const COOKIE_URL = 'https://fc.yahoo.com/v1/test';
const CRUMB_URL = 'https://query2.finance.yahoo.com/v1/test/getcrumb';
const QUOTE_URL = 'https://query2.finance.yahoo.com/v7/finance/quote';
const SCREENER_URL = 'https://query2.finance.yahoo.com/v1/finance/screener';
const CHART_URL = 'https://query2.finance.yahoo.com/v8/finance/chart/';

const BATCH_SIZE = 60;
const CONCURRENCY = 4;
const RETAINED_HISTORY_DAYS = 200;
const BACKFILL_TRADING_DAYS = 35;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseArgs(argv) {
  const args = { out: '.stonks-data', existingHistory: null, backfill: false };
  for (let i = 2; i < argv.length; i += 1) {
    if (argv[i] === '--out' && argv[i + 1]) {
      args.out = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--existing-history' && argv[i + 1]) {
      args.existingHistory = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--backfill') {
      args.backfill = true;
    }
  }
  return args;
}

function extractCookies(headers) {
  const raw = typeof headers.getSetCookie === 'function'
    ? headers.getSetCookie()
    : [headers.get('set-cookie')].filter(Boolean);
  return raw.map((c) => c.split(';')[0]?.trim()).filter(Boolean).join('; ');
}

async function fetchYahooSession() {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const r1 = await fetch(COOKIE_URL, { headers: { 'User-Agent': YAHOO_UA }, redirect: 'manual' });
      const cookie = extractCookies(r1.headers);
      if (!cookie) throw new Error('No Yahoo cookie returned');
      const r2 = await fetch(CRUMB_URL, { headers: { 'User-Agent': YAHOO_UA, Cookie: cookie } });
      if (!r2.ok) throw new Error(`Crumb HTTP ${r2.status}`);
      const crumb = (await r2.text()).trim();
      if (!crumb) throw new Error('Empty crumb');
      return { cookie, crumb };
    } catch (err) {
      if (attempt === 3) throw err;
      await sleep(1000 * (attempt + 1));
    }
  }
  throw new Error('Failed to obtain Yahoo session');
}

function finite(v) {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

async function fetchQuotesBatched(symbols, session, now) {
  const liveState = getDaySchedule(now).state;
  const quotes = {};
  const caps = {};
  const etfSet = new Set();
  const names = {};

  for (let i = 0; i < symbols.length; i += BATCH_SIZE) {
    const chunk = symbols.slice(i, i + BATCH_SIZE);
    const url = `${QUOTE_URL}?symbols=${encodeURIComponent(chunk.join(','))}&crumb=${encodeURIComponent(session.crumb)}`;
    let ok = false;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const res = await fetch(url, { headers: { 'User-Agent': YAHOO_UA, Cookie: session.cookie } });
      if (res.ok) {
        const data = await res.json();
        const results = data?.quoteResponse?.result || [];
        for (const item of results) {
          const price = finite(item.regularMarketPrice);
          const previousClose = finite(item.regularMarketPreviousClose);
          if (!item.symbol || price === null || previousClose === null) continue;
          const quoteType = typeof item.quoteType === 'string' ? item.quoteType : null;
          if (quoteType === 'ETF') etfSet.add(item.symbol);
          const rawCap = finite(item.marketCap);
          const cap = quoteType !== 'ETF' && rawCap > 0 ? rawCap : null;
          if (cap) caps[item.symbol] = cap;
          const rawPE = finite(item.forwardPE);
          const forwardPE = quoteType !== 'ETF' && rawPE > 0 ? rawPE : null;
          const name = item.longName || item.shortName || null;
          if (name) names[item.symbol] = name;

          const rawPre = finite(item.preMarketChangePercent);
          const rawPost = finite(item.postMarketChangePercent);
          quotes[item.symbol] = {
            symbol: item.symbol,
            price,
            previousClose,
            marketState: typeof item.marketState === 'string' ? item.marketState : null,
            preMarketChangePercent: liveState === MARKET_STATE.PRE_MARKET ? (rawPre ?? 0) : rawPre,
            postMarketChangePercent: liveState === MARKET_STATE.AFTER_HOURS ? (rawPost ?? 0) : rawPost,
            marketCap: cap,
            forwardPE,
            quoteType,
            name,
          };
        }
        ok = true;
        break;
      }
      await sleep(750 * (attempt + 1));
    }
    if (!ok) {
      console.warn(`Quote batch starting at ${i} failed`);
    }
    await sleep(300);
  }

  return { quotes, caps, etfSet, names };
}

async function fetchScreenerCaps(symbols, session) {
  const caps = {};
  for (let i = 0; i < symbols.length; i += BATCH_SIZE) {
    const chunk = symbols.slice(i, i + BATCH_SIZE);
    const url = `${SCREENER_URL}?crumb=${encodeURIComponent(session.crumb)}&lang=en-US&region=US`;
    const body = JSON.stringify({
      size: chunk.length,
      offset: 0,
      sortField: 'intradaymarketcap',
      sortType: 'DESC',
      quoteType: 'EQUITY',
      userId: '',
      userIdType: 'guid',
      query: {
        operator: 'OR',
        operands: chunk.map((s) => ({ operator: 'EQ', operands: ['ticker', s] })),
      },
    });
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'User-Agent': YAHOO_UA,
          Cookie: session.cookie,
          'Content-Type': 'application/json',
        },
        body,
      });
      if (res.ok) {
        const data = await res.json();
        const rows = data?.finance?.result?.[0]?.quotes || [];
        for (const r of rows) {
          if (r.symbol && r.quoteType !== 'ETF' && finite(r.marketCap) > 0) {
            caps[r.symbol] = r.marketCap;
          }
        }
        break;
      }
      await sleep(750 * (attempt + 1));
    }
    await sleep(300);
  }
  return caps;
}

async function fetchChart(symbol, period1, period2, interval) {
  const url = `${CHART_URL}${encodeURIComponent(symbol)}?period1=${period1}&period2=${period2}&interval=${interval}`;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': YAHOO_UA } });
      if (res.status === 404) return null;
      if (res.status === 429 || res.status >= 500) {
        await sleep(800 * (2 ** attempt));
        continue;
      }
      if (!res.ok) return null;
      const data = await res.json();
      const first = data?.chart?.result?.[0];
      const rawTs = first?.timestamp;
      const rawCloses = first?.indicators?.quote?.[0]?.close;
      if (!Array.isArray(rawTs) || !Array.isArray(rawCloses)) return null;
      const closes = [];
      const timestamps = [];
      const len = Math.min(rawTs.length, rawCloses.length);
      for (let i = 0; i < len; i += 1) {
        const c = rawCloses[i];
        if (typeof c === 'number' && Number.isFinite(c)) {
          timestamps.push(rawTs[i]);
          closes.push(c);
        }
      }
      return closes.length > 0 ? { closes, timestamps } : null;
    } catch {
      await sleep(800 * (2 ** attempt));
    }
  }
  return null;
}

async function mapPool(items, concurrency, worker) {
  let cursor = 0;
  const results = new Array(items.length);
  const runners = Array.from({ length: concurrency }, async () => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
  return results;
}

/**
 * Reconstruct recent completed trading days' Stat Trends from already-fetched daily & weekly series.
 */
function buildHistoricalStatDays({
  dailySeriesBySymbol,
  weeklySeriesBySymbol,
  caps,
  statReferences,
  maxDays = BACKFILL_TRADING_DAYS,
}) {
  const spx = dailySeriesBySymbol['^GSPC'];
  if (!spx || spx.timestamps.length === 0) return {};

  // Precompute day keys, 5D EMA, 200D SMA, 252D rolling high, and weekly 5W EMA per symbol
  const prepared = {};
  for (const [sym, series] of Object.entries(dailySeriesBySymbol)) {
    const { closes, timestamps } = series;
    const dayKeys = timestamps.map((ts) => easternDayKey(new Date(ts * 1000)));
    const dayToIdx = new Map();
    for (let i = 0; i < dayKeys.length; i += 1) dayToIdx.set(dayKeys[i], i);

    const ema5d = calculateEMAValues(closes, 5);
    const prefix = new Array(closes.length + 1);
    prefix[0] = 0;
    for (let i = 0; i < closes.length; i += 1) prefix[i + 1] = prefix[i] + closes[i];

    const wkRaw = weeklySeriesBySymbol[sym];
    let wkSeries = null;
    if (wkRaw && wkRaw.closes.length >= 5) {
      const dedup = oneBarPerWeek(wkRaw.closes, wkRaw.timestamps);
      const wkEma = calculateEMAValues(dedup.closes, 5);
      wkSeries = { timestamps: dedup.timestamps, ema: wkEma };
    }

    prepared[sym] = { closes, timestamps, dayToIdx, ema5d, prefix, wkSeries };
  }

  const spxIndices = [];
  const startIdx = Math.max(1, spx.timestamps.length - maxDays);
  for (let i = startIdx; i < spx.timestamps.length; i += 1) spxIndices.push(i);

  const history = {};
  for (const spxIdx of spxIndices) {
    const dayTs = spx.timestamps[spxIdx];
    const dayDate = new Date(dayTs * 1000);
    const dayKey = easternDayKey(dayDate);

    // Compute quarter ref as of that historical day for spx-quarter accuracy
    const defs = marketStatSinceDefinitions(dayDate);
    const dayRefs = { ...statReferences };
    for (const def of defs) {
      const refClose = closeOnOrBefore(def.referenceDate, spx.closes, spx.timestamps);
      if (refClose !== null) dayRefs[def.id] = { close: refClose };
    }

    const dayQuotes = {};
    const dayMetrics = {};

    for (const [sym, p] of Object.entries(prepared)) {
      let idx = p.dayToIdx.get(dayKey);
      if (idx === undefined) {
        // Find last close at or before dayTs
        for (let k = p.timestamps.length - 1; k >= 0; k -= 1) {
          if (p.timestamps[k] <= dayTs + SECONDS_PER_DAY) {
            idx = k;
            break;
          }
        }
      }
      if (idx === undefined || idx < 0) continue;

      const close = p.closes[idx];
      const prevClose = idx > 0 ? p.closes[idx - 1] : close;
      const changePercent = prevClose > 0 ? ((close - prevClose) / prevClose) * 100 : 0;
      dayQuotes[sym] = {
        symbol: sym,
        price: close,
        previousClose: prevClose,
        changePercent,
        marketCap: caps[sym] ?? null,
      };

      const dailyEMA = p.ema5d && idx >= 4 ? p.ema5d[idx - 4] : null;
      const sma200 = idx >= 199 ? (p.prefix[idx + 1] - p.prefix[idx + 1 - 200]) / 200 : null;
      const highStart = Math.max(0, idx - 251);
      let high252 = close;
      for (let k = highStart; k <= idx; k += 1) {
        if (p.closes[k] > high252) high252 = p.closes[k];
      }

      const subCloses = p.closes.slice(0, idx + 1);
      const subTs = p.timestamps.slice(0, idx + 1);
      const ytd = YTD_START_PRICE_OVERRIDES[sym] ?? ytdStartPrice(subCloses, subTs, dayDate);

      let weekEMA = null;
      if (p.wkSeries && p.wkSeries.ema) {
        let wIdx = -1;
        for (let w = p.wkSeries.timestamps.length - 1; w >= 0; w -= 1) {
          if (p.wkSeries.timestamps[w] <= dayTs) {
            wIdx = w;
            break;
          }
        }
        if (wIdx >= 4) weekEMA = p.wkSeries.ema[wIdx - 4];
      }

      dayMetrics[sym] = {
        daily: {
          dailyEMA,
          sma200,
          highestClose: high252,
          closingHigh252: high252,
          ytdStartPrice: ytd,
        },
        weekly: { weekEMA },
      };
    }

    const stats = computeMarketStats({
      quotes: dayQuotes,
      metricsBySymbol: dayMetrics,
      statReferences: dayRefs,
      caps,
      now: dayDate,
    });
    const readings = {};
    for (const s of stats) {
      if (s.percent !== null && s.percent !== undefined && Number.isFinite(s.percent)) {
        readings[s.id] = Number(s.percent.toFixed(3));
      }
    }
    if (Object.keys(readings).length > 0) {
      history[dayKey] = readings;
    }
  }
  return history;
}

async function main() {
  const args = parseArgs(process.argv);
  const now = new Date();
  const period2 = Math.floor(now.getTime() / 1000);
  const dailyPeriod1 = period2 - lookbackSecondsYears(3.1);
  const weeklyPeriod1 = period2 - lookbackSecondsYears(11.1);
  const spxPeriod1 = Math.floor(Date.UTC(2022, 10, 20) / 1000); // before ChatGPT release (2022-11-30)

  const closeDate = mostRecentClose(now);
  // Compare by Eastern calendar day (YYYY-MM-DD) rather than exact 4:00:00 PM second:
  // Yahoo stamps today's closing daily bar with 4:00:01+ PM ET until late evening,
  // so a strict timestamp <= 16:00:00 check drops today's completed session for equities/ETFs.
  const lastCompletedDayKey = closeDate ? easternDayKey(closeDate) : easternDayKey(now);

  console.log(`Fetching Stonks universe (${ALL_UNIVERSE_SYMBOLS.length} symbols)...`);
  const session = await fetchYahooSession();

  // 1. Live quotes + initial market caps
  const { quotes, caps, etfSet, names } = await fetchQuotesBatched(ALL_UNIVERSE_SYMBOLS, session, now);
  console.log(`Live quotes fetched: ${Object.keys(quotes).length}/${ALL_UNIVERSE_SYMBOLS.length}`);

  // 2. Screener market-cap fallback for non-ETF, non-index symbols missing caps
  const capHoles = ALL_UNIVERSE_SYMBOLS.filter(
    (s) => !s.startsWith('^') && !s.endsWith('-USD') && !etfSet.has(s) && !caps[s],
  );
  if (capHoles.length > 0) {
    console.log(`Fetching screener market-cap fallback for ${capHoles.length} symbols...`);
    const screenerCaps = await fetchScreenerCaps(capHoles, session);
    Object.assign(caps, screenerCaps);
    for (const [sym, cap] of Object.entries(screenerCaps)) {
      if (quotes[sym]) quotes[sym].marketCap = cap;
    }
    console.log(`Screener filled ${Object.keys(screenerCaps).length} market caps.`);
  }

  // 3. Daily & weekly series for all symbols
  const dailySeriesBySymbol = {};
  const weeklySeriesBySymbol = {};
  const metrics = {};
  let completed = 0;

  await mapPool(ALL_UNIVERSE_SYMBOLS, CONCURRENCY, async (symbol) => {
    const startDaily = symbol === '^GSPC' ? Math.min(dailyPeriod1, spxPeriod1) : dailyPeriod1;
    const [dailyRaw, weeklyRaw] = await Promise.all([
      fetchChart(symbol, startDaily, period2, '1d'),
      fetchChart(symbol, weeklyPeriod1, period2, '1wk'),
    ]);

    let daily = null;
    if (dailyRaw) {
      // Completed sessions only (crypto 24/7 keeps all bars)
      const isCrypto = symbol.endsWith('-USD');
      const dCloses = [];
      const dTs = [];
      for (let i = 0; i < dailyRaw.closes.length; i += 1) {
        const barDayKey = easternDayKey(new Date(dailyRaw.timestamps[i] * 1000));
        if (isCrypto || barDayKey <= lastCompletedDayKey) {
          dCloses.push(dailyRaw.closes[i]);
          dTs.push(dailyRaw.timestamps[i]);
        }
      }
      if (dCloses.length > 0) {
        dailySeriesBySymbol[symbol] = { closes: dCloses, timestamps: dTs };
        daily = buildDailyMetrics(dCloses, dTs, now);
      }
    }

    let weekly = null;
    if (weeklyRaw) {
      weeklySeriesBySymbol[symbol] = weeklyRaw;
      weekly = buildWeeklyMetrics(weeklyRaw.closes, weeklyRaw.timestamps, now);
    }

    if (daily || weekly) {
      metrics[symbol] = { daily, weekly };
    }

    completed += 1;
    if (completed % 60 === 0 || completed === ALL_UNIVERSE_SYMBOLS.length) {
      console.log(`Charts progress: ${completed}/${ALL_UNIVERSE_SYMBOLS.length}`);
    }
    await sleep(60);
  });

  // 4. Market stat reference closes (SPX since ChatGPT / Inauguration / Quarter)
  const statReferences = {};
  const spxDaily = dailySeriesBySymbol['^GSPC'];
  if (spxDaily) {
    for (const def of marketStatSinceDefinitions(now)) {
      const refClose = closeOnOrBefore(def.referenceDate, spxDaily.closes, spxDaily.timestamps);
      if (refClose !== null) {
        statReferences[def.id] = {
          close: refClose,
          referenceDate: easternDayKey(def.referenceDate),
        };
      }
    }
  }

  // 5. Stat Trends history: load existing + backfill missing historical trading days
  let existingDays = {};
  if (args.existingHistory && fs.existsSync(args.existingHistory)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(args.existingHistory, 'utf8'));
      existingDays = parsed.days || parsed || {};
    } catch {
      console.warn('Could not parse existing stat history; starting fresh.');
    }
  }

  const reconstructed = buildHistoricalStatDays({
    dailySeriesBySymbol,
    weeklySeriesBySymbol,
    caps,
    statReferences,
    maxDays: BACKFILL_TRADING_DAYS,
  });

  const mergedDays = { ...reconstructed };
  if (!args.backfill) {
    // Existing logged close snapshots win over reconstructions so real 4:05 PM logs never shift
    for (const [day, readings] of Object.entries(existingDays)) {
      mergedDays[day] = { ...(mergedDays[day] || {}), ...readings };
    }
  }

  // Trim to RETAINED_HISTORY_DAYS most recent days
  const sortedKeys = Object.keys(mergedDays).sort();
  const keptKeys = sortedKeys.slice(-RETAINED_HISTORY_DAYS);
  const finalDays = {};
  for (const k of keptKeys) finalDays[k] = mergedDays[k];

  // Write outputs
  fs.mkdirSync(args.out, { recursive: true });

  const metricsPayload = {
    generatedAt: now.toISOString(),
    symbolCount: Object.keys(metrics).length,
    metrics,
    caps,
    etfSymbols: [...etfSet].sort(),
    names,
    statReferences,
  };

  const quotesPayload = {
    fetchedAt: now.toISOString(),
    marketState: quotes[BENCHMARK_SYMBOL]?.marketState ?? null,
    isComplete: Object.keys(quotes).length > 0,
    count: Object.keys(quotes).length,
    etfSymbols: [...etfSet].sort(),
    quotes,
  };

  const historyPayload = {
    updatedAt: now.toISOString(),
    days: finalDays,
  };

  fs.writeFileSync(path.join(args.out, 'metrics.json'), JSON.stringify(metricsPayload));
  fs.writeFileSync(path.join(args.out, 'quotes-snapshot.json'), JSON.stringify(quotesPayload));
  fs.writeFileSync(path.join(args.out, 'stat-history.json'), JSON.stringify(historyPayload));

  console.log(
    `Wrote Stonks data to ${args.out}: ${metricsPayload.symbolCount} metrics, `
    + `${quotesPayload.count} quotes, ${keptKeys.length} stat-history days.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
