/**
 * Technical analysis math, quote derivations, formatting, Market Stats, and Stat Trends.
 * Ported faithfully from StockTicker-macOS (EMAAnalysis, SMAAnalysis, TrailingPerformanceAnalysis,
 * SymbolMetrics, StockData, MarketStat, StatTrends).
 */

import {
  MARKET_STATE,
  SECONDS_PER_DAY,
  TRADING_HOURS,
  easternDayKey,
  easternWallDate,
  getDaySchedule,
  getEasternParts,
  isCurrentWeekComplete,
  marketStateFromYahoo,
  tradingDaysBetween,
} from './schedule.js';
import {
  ALL_SOURCE_SYMBOLS,
  MEGA_CAP_EQUITIES,
  SECTOR_ETFS,
  YTD_START_PRICE_OVERRIDES,
} from './universe.js';

export const INSUFFICIENT_HISTORY_SENTINEL = -1.0;

// --- EMA ---

export function calculateEMAValues(closes, period = 5) {
  if (!closes || closes.length < period) return null;
  let sum = 0;
  for (let i = 0; i < period; i += 1) sum += closes[i];
  const values = [sum / period];
  const multiplier = 2 / (period + 1);
  for (let i = period; i < closes.length; i += 1) {
    const prev = values[values.length - 1];
    values.push((closes[i] - prev) * multiplier + prev);
  }
  return values;
}

export function calculateEMA(closes, period = 5) {
  const values = calculateEMAValues(closes, period);
  return values ? values[values.length - 1] : null;
}

/**
 * Signed run length (>= 1) of consecutive closes on the current side of period-EMA.
 * + = at/above, - = below. Display shows |run| - 1 with run's sign ("+0" / "-0" on crossover).
 */
export function periodsSinceEMACrossover(closes, period = 5) {
  const emaValues = calculateEMAValues(closes, period);
  if (!emaValues) return null;
  const offset = period - 1;
  const last = emaValues.length - 1;
  const isAbove = (i) => closes[offset + i] >= emaValues[i];
  const currentlyAbove = isAbove(last);
  let run = 0;
  for (let i = last; i >= 0 && isAbove(i) === currentlyAbove; i -= 1) {
    run += 1;
  }
  return currentlyAbove ? run : -run;
}

// --- SMA ---

export function calculateSMA(closes, period = 200) {
  if (!closes || period <= 0 || closes.length < period) return null;
  let sum = 0;
  for (let i = closes.length - period; i < closes.length; i += 1) sum += closes[i];
  return sum / period;
}

export function periodsSinceSMACrossover(closes, period = 200) {
  if (!closes || period <= 0 || closes.length < period) return null;
  const prefix = new Array(closes.length + 1);
  prefix[0] = 0;
  for (let i = 0; i < closes.length; i += 1) prefix[i + 1] = prefix[i] + closes[i];
  const isAbove = (d) => {
    const sma = (prefix[d + 1] - prefix[d + 1 - period]) / period;
    return closes[d] >= sma;
  };
  const last = closes.length - 1;
  const currentlyAbove = isAbove(last);
  let run = 0;
  for (let d = last; d >= period - 1 && isAbove(d) === currentlyAbove; d -= 1) {
    run += 1;
  }
  return currentlyAbove ? run : -run;
}

// --- RSI (14-period Wilder) ---

export function calculateRSI(closes, period = 14) {
  if (!closes || period <= 0 || closes.length <= period) return null;
  const deltas = closes.slice(1).map((close, idx) => close - closes[idx]);
  const seed = deltas.slice(0, period);
  const initialGain = seed.reduce((sum, d) => sum + Math.max(d, 0), 0) / period;
  const initialLoss = seed.reduce((sum, d) => sum + Math.max(-d, 0), 0) / period;
  const { avgGain, avgLoss } = deltas.slice(period).reduce(
    (acc, d) => ({
      avgGain: (acc.avgGain * (period - 1) + Math.max(d, 0)) / period,
      avgLoss: (acc.avgLoss * (period - 1) + Math.max(-d, 0)) / period,
    }),
    { avgGain: initialGain, avgLoss: initialLoss },
  );
  if (avgLoss <= 0) return avgGain > 0 ? 100 : 50;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

// --- Trailing Performance, High Recency, YTD, Bear History ---

export const lookbackSecondsYears = (years) => Math.trunc(years * 365.25 * SECONDS_PER_DAY);
export const lookbackSecondsMonths = (months) => Math.trunc(months * (365.25 / 12) * SECONDS_PER_DAY);
export const lookbackSecondsWeeks = (weeks) => weeks * 7 * SECONDS_PER_DAY;

export function referenceClose(closes, timestamps, lookbackSec) {
  if (!closes || !timestamps || closes.length !== timestamps.length || closes.length === 0) return null;
  const latest = timestamps[timestamps.length - 1];
  const earliest = timestamps[0];
  const target = latest - lookbackSec;
  if (earliest > target) return null;

  let bestIdx = 0;
  let bestDist = Math.abs(timestamps[0] - target);
  for (let i = 1; i < timestamps.length; i += 1) {
    const dist = Math.abs(timestamps[i] - target);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return closes[bestIdx];
}

export function highestCloseTimestamp(closes, timestamps) {
  if (!closes || !timestamps || closes.length !== timestamps.length || closes.length === 0) return null;
  let highest = -Infinity;
  let idx = -1;
  for (let i = 0; i < closes.length; i += 1) {
    if (closes[i] >= highest) {
      highest = closes[i];
      idx = i;
    }
  }
  return idx >= 0 ? timestamps[idx] : null;
}

export function ytdStartPrice(closes, timestamps, now = new Date()) {
  if (!closes || !timestamps || closes.length === 0 || closes.length !== timestamps.length) return null;
  const { year } = getEasternParts(now);
  const jan1 = easternWallDate(year, 1, 1, 0, 0);
  const boundary = Math.floor(jan1.getTime() / 1000);
  for (let i = timestamps.length - 1; i >= 0; i -= 1) {
    if (timestamps[i] < boundary) return closes[i];
  }
  return closes[0];
}

export const BEAR_DRAWDOWN_PERCENT = 20.0;
export const BEAR_LOOKBACK_SESSIONS = 252;

export function isInBear(close, closingHigh) {
  return close <= closingHigh * (1 - BEAR_DRAWDOWN_PERCENT / 100);
}

export function buildDailyMetrics(closes, timestamps, now = new Date()) {
  const n = closes.length;
  const start252 = n > 252 ? n - 252 : 0;
  const last252 = closes.slice(start252);
  const last252Ts = timestamps.slice(start252);

  let highestClose = null;
  let lowestClose = null;
  for (const c of last252) {
    if (highestClose === null || c > highestClose) highestClose = c;
    if (lowestClose === null || c < lowestClose) lowestClose = c;
  }

  const ref2_5Y = referenceClose(closes, timestamps, lookbackSecondsYears(2.5));

  return {
    highestClose,
    highestCloseDate: highestCloseTimestamp(last252, last252Ts),
    lowestClose,
    dailyEMA: calculateEMA(closes, 5),
    dailyRSI: calculateRSI(closes, 14),
    sma200: calculateSMA(closes, 200),
    perf2_5YStartPrice: ref2_5Y ?? INSUFFICIENT_HISTORY_SENTINEL,
    sma200StreakDays: periodsSinceSMACrossover(closes, 200),
    ytdStartPrice: ytdStartPrice(closes, timestamps, now),
    closingHigh252: highestClose,
  };
}

function easternWeekStartKey(ts) {
  const p = getEasternParts(new Date(ts * 1000));
  const daysFromSun = p.weekday; // Sunday=0
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day - daysFromSun));
  return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
}

export function oneBarPerWeek(closes, timestamps) {
  const bars = [];
  for (let i = 0; i < closes.length; i += 1) {
    const wk = easternWeekStartKey(timestamps[i]);
    if (bars.length > 0 && bars[bars.length - 1].wk === wk) {
      bars[bars.length - 1].close = closes[i];
    } else {
      bars.push({ wk, close: closes[i], ts: timestamps[i] });
    }
  }
  return {
    closes: bars.map((b) => b.close),
    timestamps: bars.map((b) => b.ts),
  };
}

function completedWeeklyBarCount(timestamps, now) {
  const p = getEasternParts(now);
  const daysFromMonday = (p.weekday - 1 + 7) % 7;
  const monUtc = new Date(Date.UTC(p.year, p.month - 1, p.day - daysFromMonday));
  const monday = easternWallDate(monUtc.getUTCFullYear(), monUtc.getUTCMonth() + 1, monUtc.getUTCDate(), 0, 0);
  const cutoff = Math.floor(monday.getTime() / 1000);
  let count = 0;
  for (const ts of timestamps) {
    if (ts < cutoff) count += 1;
  }
  return count;
}

function resampledCloses(closes, timestamps, grain, now) {
  const nowMs = now.getTime();
  const weekCloseOffsetMs = 4 * SECONDS_PER_DAY * 1000;
  const buckets = [];
  for (let i = 0; i < closes.length; i += 1) {
    const closeDate = new Date(Math.min(timestamps[i] * 1000 + weekCloseOffsetMs, nowMs));
    const p = getEasternParts(closeDate);
    const key = grain === 'month'
      ? p.year * 12 + p.month
      : p.year * 4 + Math.floor((p.month - 1) / 3);
    if (buckets.length > 0 && buckets[buckets.length - 1].key === key) {
      buckets[buckets.length - 1].close = closes[i];
    } else {
      buckets.push({ key, close: closes[i] });
    }
  }
  return buckets.map((b) => b.close);
}

export function buildWeeklyMetrics(rawCloses, rawTimestamps, now = new Date()) {
  const { closes, timestamps } = oneBarPerWeek(rawCloses, rawTimestamps);
  const orSentinel = (val) => (val ?? INSUFFICIENT_HISTORY_SENTINEL);

  const count = completedWeeklyBarCount(timestamps, now);
  const completed = closes.slice(0, count);
  let weeklyCloses = null;
  if (isCurrentWeekComplete(now) && closes.length > 0) {
    weeklyCloses = [...completed, closes[closes.length - 1]];
  } else if (completed.length > 0) {
    weeklyCloses = completed;
  }

  const monthly = resampledCloses(closes, timestamps, 'month', now);
  const quarterly = resampledCloses(closes, timestamps, 'quarter', now);

  return {
    weekEMA: calculateEMA(closes, 5),
    weeklyRSI: calculateRSI(closes, 14),
    week200SMA: calculateSMA(closes, 200),
    week20SMA: calculateSMA(closes, 20),
    perf2WStartPrice: orSentinel(referenceClose(closes, timestamps, lookbackSecondsWeeks(2))),
    perf1MStartPrice: orSentinel(referenceClose(closes, timestamps, lookbackSecondsMonths(1))),
    perf3MStartPrice: orSentinel(referenceClose(closes, timestamps, lookbackSecondsMonths(3))),
    perf6MStartPrice: orSentinel(referenceClose(closes, timestamps, lookbackSecondsMonths(6))),
    perf1YStartPrice: orSentinel(referenceClose(closes, timestamps, lookbackSecondsYears(1))),
    perf5YStartPrice: orSentinel(referenceClose(closes, timestamps, lookbackSecondsYears(5))),
    perf10YStartPrice: orSentinel(referenceClose(closes, timestamps, lookbackSecondsYears(10))),
    ema5wStreakWeeks: weeklyCloses ? periodsSinceEMACrossover(weeklyCloses, 5) : null,
    ema5mStreakMonths: periodsSinceEMACrossover(monthly, 5),
    ema5qStreakQuarters: periodsSinceEMACrossover(quarterly, 5),
    sma20wStreakWeeks: weeklyCloses ? periodsSinceSMACrossover(weeklyCloses, 20) : null,
  };
}

// --- Formatting ---

const currencyFmt = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '--';
  return currencyFmt.format(value);
}

export function formatSignedPercent(value, decimals = 2) {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  const clean = value + 0; // avoid -0.00%
  const sign = clean >= 0 ? '+' : '';
  return `${sign}${clean.toFixed(decimals)}%`;
}

export function formatMarketCap(value) {
  if (value === null || value === undefined || value <= 0) return '--';
  const trillion = 1e12;
  const billion = 1e9;
  const million = 1e6;
  if (value >= trillion) {
    const scaled = value / trillion;
    return scaled >= 100 ? `$${scaled.toFixed(0)}T` : `$${scaled.toFixed(1)}T`;
  }
  if (value >= billion) return `$${Math.round(value / billion)}B`;
  if (value >= million) return `$${Math.round(value / million)}M`;
  return `$${Math.round(value)}`;
}

export function formatForwardPE(value) {
  if (value === null || value === undefined || value <= 0) return '--';
  return value.toFixed(1);
}

export function formatRSIPair(dailyRSI, weeklyRSI) {
  const hasDaily = dailyRSI !== null && dailyRSI !== undefined && Number.isFinite(dailyRSI);
  const hasWeekly = weeklyRSI !== null && weeklyRSI !== undefined && Number.isFinite(weeklyRSI);
  if (!hasDaily && !hasWeekly) return null;
  const dailyText = hasDaily ? dailyRSI.toFixed(1) : '--';
  const weeklyText = hasWeekly ? weeklyRSI.toFixed(1) : '--';
  return `${dailyText}/${weeklyText}`;
}

export function formatStreak(streak) {
  if (streak === null || streak === undefined) return null;
  const mag = Math.max(0, Math.abs(streak) - 1);
  return streak < 0 ? `-${mag}` : `+${mag}`;
}

/**
 * Signed display value for streak sorting/filtering so "-0" < "+0" cleanly,
 * while numeric magnitude matches the user-facing display integer (+/- (|run|-1)).
 */
export function streakDisplayNumber(streak) {
  if (streak === null || streak === undefined) return null;
  const mag = Math.max(0, Math.abs(streak) - 1);
  return streak < 0 ? -mag : mag;
}

// --- Quote Enrichment ---

function percentVs(price, reference) {
  if (price === null || price === undefined || reference === null || reference === undefined || reference <= 0) {
    return null;
  }
  return ((price - reference) / reference) * 100;
}

function formatTrailing(price, start) {
  const pct = percentVs(price, start);
  if (pct !== null) return formatSignedPercent(pct);
  return start === INSUFFICIENT_HISTORY_SENTINEL ? '--' : null;
}

/**
 * Combine a live quote with daily/weekly metrics, market cap, company name, and current clock
 * into a rich quote object ready for sorting, filtering, and rendering.
 */
export function enrichQuote(rawQuote, metrics, { cap, isEtf, name, now = new Date() } = {}) {
  if (!rawQuote || (rawQuote.price === 0 && rawQuote.previousClose === 0)) return null;

  const symbol = rawQuote.symbol;
  const price = rawQuote.price;
  const previousClose = rawQuote.previousClose;
  const change = price - previousClose;
  const changePercent = previousClose ? (change / previousClose) * 100 : 0;

  const daily = metrics?.daily || null;
  const weekly = metrics?.weekly || null;

  const effectiveIsEtf = isEtf || rawQuote.quoteType === 'ETF';
  const marketCap = effectiveIsEtf ? null : (rawQuote.marketCap ?? cap ?? null);
  const forwardPE = effectiveIsEtf ? null : (rawQuote.forwardPE > 0 ? rawQuote.forwardPE : null);

  const ytdStart = YTD_START_PRICE_OVERRIDES[symbol] ?? daily?.ytdStartPrice ?? null;
  const highestClose = daily?.highestClose ?? null;
  const lowestClose = daily?.lowestClose ?? null;

  const highestCloseChangePercent = (highestClose && highestClose > 0)
    ? percentVs(price, Math.max(highestClose, price))
    : null;

  let daysSinceHigh = null;
  if (daily?.highestCloseDate) {
    const rawDays = tradingDaysBetween(new Date(daily.highestCloseDate * 1000), now);
    daysSinceHigh = (highestClose && highestClose > 0 && price >= highestClose) ? 0 : rawDays;
  }

  const lowestCloseChangePercent = percentVs(price, lowestClose);
  const ytdChangePercent = percentVs(price, ytdStart);
  const ema5dChangePercent = percentVs(price, daily?.dailyEMA);
  const ema5wChangePercent = percentVs(price, weekly?.weekEMA);
  const sma200ChangePercent = percentVs(price, daily?.sma200);
  const sma200wChangePercent = percentVs(price, weekly?.week200SMA);
  const sma20wChangePercent = percentVs(price, weekly?.week20SMA);

  const perf2WChangePercent = percentVs(price, weekly?.perf2WStartPrice);
  const perf1MChangePercent = percentVs(price, weekly?.perf1MStartPrice);
  const perf3MChangePercent = percentVs(price, weekly?.perf3MStartPrice);
  const perf6MChangePercent = percentVs(price, weekly?.perf6MStartPrice);
  const perf1YChangePercent = percentVs(price, weekly?.perf1YStartPrice);
  const perf2_5YChangePercent = percentVs(price, daily?.perf2_5YStartPrice);
  const perf5YChangePercent = percentVs(price, weekly?.perf5YStartPrice);
  const perf10YChangePercent = percentVs(price, weekly?.perf10YStartPrice);

  // Extended hours resolution
  const localSession = getDaySchedule(now).state;
  const storedSession = marketStateFromYahoo(rawQuote.marketState);
  const storedIsExt = storedSession === MARKET_STATE.PRE_MARKET || storedSession === MARKET_STATE.AFTER_HOURS;
  let effectiveSession = storedSession;
  if ((localSession === MARKET_STATE.PRE_MARKET || localSession === MARKET_STATE.AFTER_HOURS) && !storedIsExt) {
    effectiveSession = localSession;
  } else if (storedSession === MARKET_STATE.CLOSED) {
    effectiveSession = localSession;
  }

  let extendedHoursChangePercent = null;
  let extendedHoursLabel = '';
  if (effectiveSession === MARKET_STATE.PRE_MARKET && rawQuote.preMarketChangePercent !== null && rawQuote.preMarketChangePercent !== undefined) {
    extendedHoursChangePercent = rawQuote.preMarketChangePercent;
    extendedHoursLabel = 'Pre';
  } else if (effectiveSession === MARKET_STATE.AFTER_HOURS && rawQuote.postMarketChangePercent !== null && rawQuote.postMarketChangePercent !== undefined) {
    extendedHoursChangePercent = rawQuote.postMarketChangePercent;
    extendedHoursLabel = 'AH';
  }

  return {
    symbol,
    name: name || rawQuote.name || null,
    price,
    previousClose,
    change,
    changePercent,
    marketCap,
    forwardPE,
    isETF: marketCap === null,
    isAsset: marketCap !== null,
    yahooMarketState: rawQuote.marketState || null,
    preMarketChangePercent: rawQuote.preMarketChangePercent ?? null,
    postMarketChangePercent: rawQuote.postMarketChangePercent ?? null,
    extendedHoursChangePercent,
    extendedHoursLabel,

    ytdStartPrice: ytdStart,
    highestClose,
    lowestClose,
    dailyEMA: daily?.dailyEMA ?? null,
    dailyRSI: daily?.dailyRSI ?? null,
    weeklyEMA: weekly?.weekEMA ?? null,
    weeklyRSI: weekly?.weeklyRSI ?? null,
    sma200: daily?.sma200 ?? null,
    sma200w: weekly?.week200SMA ?? null,
    sma20w: weekly?.week20SMA ?? null,

    ytdChangePercent,
    highestCloseChangePercent,
    lowestCloseChangePercent,
    daysSinceHigh,
    ema5dChangePercent,
    ema5wChangePercent,
    sma200ChangePercent,
    sma200wChangePercent,
    sma20wChangePercent,

    perf2WChangePercent,
    perf1MChangePercent,
    perf3MChangePercent,
    perf6MChangePercent,
    perf1YChangePercent,
    perf2_5YChangePercent,
    perf5YChangePercent,
    perf10YChangePercent,

    sma200StreakDays: daily?.sma200StreakDays ?? null,
    ema5wStreakWeeks: weekly?.ema5wStreakWeeks ?? null,
    ema5mStreakMonths: weekly?.ema5mStreakMonths ?? null,
    ema5qStreakQuarters: weekly?.ema5qStreakQuarters ?? null,
    sma20wStreakWeeks: weekly?.sma20wStreakWeeks ?? null,

    // Formatted trailing strings (keeps "--" sentinel vs blank)
    formattedPerf2W: formatTrailing(price, weekly?.perf2WStartPrice),
    formattedPerf1M: formatTrailing(price, weekly?.perf1MStartPrice),
    formattedPerf3M: formatTrailing(price, weekly?.perf3MStartPrice),
    formattedPerf6M: formatTrailing(price, weekly?.perf6MStartPrice),
    formattedPerf1Y: formatTrailing(price, weekly?.perf1YStartPrice),
    formattedPerf2_5Y: formatTrailing(price, daily?.perf2_5YStartPrice),
    formattedPerf5Y: formatTrailing(price, weekly?.perf5YStartPrice),
    formattedPerf10Y: formatTrailing(price, weekly?.perf10YStartPrice),

    // Green/red predicates matching StockData.swift exactly
    isYTDGreen: ytdChangePercent !== null && ytdChangePercent >= 0,
    isHighGreen: highestCloseChangePercent !== null && highestCloseChangePercent >= -5.0,
    isLowGreen: lowestCloseChangePercent !== null && lowestCloseChangePercent > 5.0,
    isEMA5DGreen: ema5dChangePercent !== null && ema5dChangePercent >= 0,
    isEMA5WGreen: ema5wChangePercent !== null && ema5wChangePercent >= 0,
    isSMA200Green: sma200ChangePercent !== null && sma200ChangePercent >= 0,
    isSMA200WGreen: sma200wChangePercent !== null && sma200wChangePercent >= 0,
    isSMA20WGreen: sma20wChangePercent !== null && sma20wChangePercent >= 0,
    isEMA5DRed: ema5dChangePercent !== null && ema5dChangePercent < 0,
    isEMA5WRed: ema5wChangePercent !== null && ema5wChangePercent < 0,
    isSMA200Red: sma200ChangePercent !== null && sma200ChangePercent < 0,
    isSMA200WRed: sma200wChangePercent !== null && sma200wChangePercent < 0,
    isSMA20WRed: sma20wChangePercent !== null && sma20wChangePercent < 0,
  };
}

export function priceChangeTone(value) {
  if (value === null || value === undefined) return 'neutral';
  if (Math.abs(value) < TRADING_HOURS.nearZeroThreshold) return 'neutral';
  return value > 0 ? 'green' : 'red';
}

// --- Market Stats & Stat Trends ---

export function chatGPTReleaseDate() {
  return easternWallDate(2022, 11, 30, 0, 0);
}

export function mostRecentInaugurationDate(now = new Date()) {
  const { year } = getEasternParts(now);
  let inaugYear = year - (((year - 1) % 4 + 4) % 4);
  const candidate = easternWallDate(inaugYear, 1, 20, 0, 0);
  if (candidate > now) inaugYear -= 4;
  return easternWallDate(inaugYear, 1, 20, 0, 0);
}

export function quarterReferenceDate(now = new Date()) {
  const { year, month } = getEasternParts(now);
  const qStartMonth = Math.floor((month - 1) / 3) * 3 + 1;
  const prevDayUtc = new Date(Date.UTC(year, qStartMonth - 1, 0));
  return easternWallDate(prevDayUtc.getUTCFullYear(), prevDayUtc.getUTCMonth() + 1, prevDayUtc.getUTCDate(), 0, 0);
}

const STAT_DATE_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export function marketStatSinceDefinitions(now = new Date()) {
  return [
    {
      id: 'spx-chatgpt',
      label: 'SPX·ChatGPT',
      category: 'since',
      symbol: '^GSPC',
      referenceDate: chatGPTReleaseDate(),
      help: 'S&P 500 since the ChatGPT public release',
    },
    {
      id: 'spx-inauguration',
      label: 'SPX·Inaug',
      category: 'since',
      symbol: '^GSPC',
      referenceDate: mostRecentInaugurationDate(now),
      help: 'S&P 500 since the most recent presidential inauguration',
    },
    {
      id: 'spx-quarter',
      label: 'SPX·Quarter',
      category: 'since',
      symbol: '^GSPC',
      referenceDate: quarterReferenceDate(now),
      help: "S&P 500 quarter-to-date, since the prior quarter's close",
    },
  ];
}

export function closeOnOrBefore(date, closes, timestamps) {
  if (!closes || !timestamps || closes.length !== timestamps.length || closes.length === 0) return null;
  const boundary = Math.floor(date.getTime() / 1000) + SECONDS_PER_DAY - 1;
  for (let i = timestamps.length - 1; i >= 0; i -= 1) {
    if (timestamps[i] <= boundary) return closes[i];
  }
  return null;
}

function shareOf(symbols, resolve, test) {
  let total = 0;
  let passed = 0;
  for (const s of symbols) {
    const val = resolve(s);
    if (val === null || val === undefined) continue;
    total += 1;
    if (test(val)) passed += 1;
  }
  return total === 0 ? null : (passed / total) * 100;
}

function pair(price, ref) {
  if (price > 0 && ref > 0) return { price, ref };
  return null;
}

export function formatMarketStatValue(value, style) {
  if (value === null || value === undefined || Number.isNaN(value)) return '--';
  if (style === 'signedChange') {
    const clean = value + 0;
    return `${clean >= 0 ? '+' : ''}${clean.toFixed(1)}%`;
  }
  if (style === 'breadth' || style === 'inverseBreadth') {
    return `${Math.round(value)}%`;
  }
  return value.toFixed(1);
}

export function marketStatColorValue(value, style) {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  if (style === 'signedChange') return value;
  if (style === 'breadth') return value - 50;
  if (style === 'inverseBreadth') return 50 - value;
  return null;
}

export function computeMarketStats({
  quotes = {},
  metricsBySymbol = {},
  statReferences = {},
  caps = {},
  now = new Date(),
}) {
  const prices = {};
  const changePercents = {};
  for (const [sym, q] of Object.entries(quotes)) {
    if (!q || q.price <= 0) continue;
    prices[sym] = q.price;
    changePercents[sym] = q.changePercent;
  }

  const ytdStarts = { ...YTD_START_PRICE_OVERRIDES };
  const daily5EMA = {};
  const weekly5EMA = {};
  const sma200Map = {};
  const highsMap = {};
  const closingHighsMap = {};

  for (const [sym, m] of Object.entries(metricsBySymbol)) {
    if (m?.daily?.ytdStartPrice && !(sym in YTD_START_PRICE_OVERRIDES)) {
      ytdStarts[sym] = m.daily.ytdStartPrice;
    }
    if (m?.daily?.dailyEMA) daily5EMA[sym] = m.daily.dailyEMA;
    if (m?.weekly?.weekEMA) weekly5EMA[sym] = m.weekly.weekEMA;
    if (m?.daily?.sma200) sma200Map[sym] = m.daily.sma200;
    if (m?.daily?.highestClose) highsMap[sym] = m.daily.highestClose;
    const ch = m?.daily?.closingHigh252 ?? m?.daily?.highestClose;
    if (ch) closingHighsMap[sym] = ch;
  }

  const ytdPct = (sym) => percentVs(prices[sym], ytdStarts[sym]);
  const spread = (a, b) => {
    const x = ytdPct(a);
    const y = ytdPct(b);
    return x !== null && y !== null ? x - y : null;
  };
  const equalWeightYTD = (syms) => {
    const vals = syms.map(ytdPct);
    if (vals.length === 0 || vals.some((v) => v === null)) return null;
    return vals.reduce((acc, v) => acc + v, 0) / vals.length;
  };
  const medianYTD = (syms) => {
    const vals = syms.map(ytdPct).filter((v) => v !== null).sort((a, b) => a - b);
    if (vals.length === 0) return null;
    const mid = Math.floor(vals.length / 2);
    return vals.length % 2 === 0 ? (vals[mid - 1] + vals[mid]) / 2 : vals[mid];
  };

  const sinceStats = marketStatSinceDefinitions(now).map((def) => {
    const refClose = statReferences?.[def.id]?.close ?? statReferences?.[def.id] ?? null;
    const pct = (refClose > 0 && prices[def.symbol] > 0)
      ? ((prices[def.symbol] - refClose) / refClose) * 100
      : null;
    return {
      id: def.id,
      label: def.label,
      category: 'since',
      percent: pct,
      style: 'signedChange',
      help: `${def.help} (${STAT_DATE_FMT.format(def.referenceDate)}).`,
      symbol: def.symbol,
    };
  });

  const spxYtd = ytdPct('^GSPC');
  const trackedStockSymbols = ALL_SOURCE_SYMBOLS.filter((s) => (quotes[s]?.marketCap ?? caps[s]) > 0);

  return [
    ...sinceStats,
    {
      id: 'ndx-spx-ytd',
      label: 'NDX-SPX',
      category: 'spread',
      percent: spread('^IXIC', '^GSPC'),
      style: 'signedChange',
      help: 'Nasdaq Composite YTD minus S&P 500 YTD — tech/growth leadership (positive = Nasdaq ahead).',
      symbol: null,
    },
    {
      id: 'ndx-spx-blend-ytd',
      label: '50/50 NDX+SPX',
      category: 'spread',
      percent: equalWeightYTD(['^IXIC', '^GSPC']),
      style: 'signedChange',
      help: 'Year-to-date return of a portfolio split 50/50 between the Nasdaq Composite and the S&P 500 at the start of the year.',
      symbol: null,
    },
    {
      id: 'median-100b-ytd',
      label: '$100B Med YTD',
      category: 'spread',
      percent: medianYTD(MEGA_CAP_EQUITIES),
      style: 'signedChange',
      help: 'Median year-to-date return of the $100B+ universe — the typical stock, vs the cap-weighted index.',
      symbol: null,
    },
    {
      id: 'xly-xlp-ytd',
      label: 'XLY-XLP',
      category: 'spread',
      percent: spread('XLY', 'XLP'),
      style: 'signedChange',
      help: 'Consumer Discretionary (XLY) YTD minus Staples (XLP) YTD — cyclical vs defensive (positive = risk-on).',
      symbol: null,
    },
    {
      id: 'rsp-spx-ytd',
      label: 'RSP-SPX',
      category: 'spread',
      percent: spread('RSP', '^GSPC'),
      style: 'signedChange',
      help: 'Equal-weight S&P (RSP) YTD minus cap-weight S&P YTD — market breadth/concentration (negative = mega-caps leading).',
      symbol: null,
    },
    {
      id: 'vix',
      label: 'VIX',
      category: 'risk',
      percent: prices['^VIX'] ?? null,
      style: 'level',
      help: 'CBOE Volatility Index — expected 30-day S&P 500 volatility (higher = more fear).',
      symbol: '^VIX',
    },
    {
      id: 'breadth-100b-5d',
      label: '$100B >5D',
      category: 'breadth',
      percent: shareOf(MEGA_CAP_EQUITIES, (s) => pair(prices[s], daily5EMA[s]), (p) => p.price >= p.ref),
      style: 'breadth',
      help: 'Share of $100B+ stocks above their daily 5-EMA (very short-term breadth).',
      symbol: null,
    },
    {
      id: 'breadth-100b-5w',
      label: '$100B >5W',
      category: 'breadth',
      percent: shareOf(MEGA_CAP_EQUITIES, (s) => pair(prices[s], weekly5EMA[s]), (p) => p.price >= p.ref),
      style: 'breadth',
      help: 'Share of $100B+ stocks trading above their weekly 5-EMA (short-term breadth).',
      symbol: null,
    },
    {
      id: 'breadth-100b-200d',
      label: '$100B >200D',
      category: 'breadth',
      percent: shareOf(MEGA_CAP_EQUITIES, (s) => pair(prices[s], sma200Map[s]), (p) => p.price >= p.ref),
      style: 'breadth',
      help: 'Share of $100B+ stocks trading above their 200-day moving average (long-term breadth).',
      symbol: null,
    },
    {
      id: 'breadth-100b-nearhigh',
      label: '$100B ~High',
      category: 'breadth',
      percent: shareOf(MEGA_CAP_EQUITIES, (s) => pair(prices[s], highsMap[s]), (p) => p.price >= p.ref * 0.95),
      style: 'breadth',
      help: 'Share of $100B+ stocks within 5% of their 52-week closing high.',
      symbol: null,
    },
    {
      id: 'breadth-100b-posytd',
      label: '$100B +YTD',
      category: 'breadth',
      percent: shareOf(MEGA_CAP_EQUITIES, (s) => pair(prices[s], ytdStarts[s]), (p) => p.price > p.ref),
      style: 'breadth',
      help: 'Share of $100B+ stocks positive year-to-date.',
      symbol: null,
    },
    {
      id: 'breadth-100b-vs-spx-ytd',
      label: '$100B >SPX YTD',
      category: 'breadth',
      percent: spxYtd === null ? null : shareOf(MEGA_CAP_EQUITIES, (s) => ytdPct(s), (v) => v >= spxYtd),
      style: 'breadth',
      help: "Share of $100B+ stocks whose year-to-date return is at or above the S&P 500's.",
      symbol: null,
    },
    {
      id: 'breadth-sectors-200d',
      label: 'Sectors >200D',
      category: 'breadth',
      percent: shareOf(SECTOR_ETFS, (s) => pair(prices[s], sma200Map[s]), (p) => p.price >= p.ref),
      style: 'breadth',
      help: 'Share of the 11 Select Sector SPDR ETFs above their 200-day moving average.',
      symbol: null,
    },
    {
      id: 'breadth-sectors-ytd',
      label: 'Sectors +YTD',
      category: 'breadth',
      percent: shareOf(SECTOR_ETFS, (s) => pair(prices[s], ytdStarts[s]), (p) => p.price > p.ref),
      style: 'breadth',
      help: 'Share of the 11 Select Sector SPDR ETFs positive year-to-date.',
      symbol: null,
    },
    {
      id: 'bear-stocks',
      label: 'Stocks Bear',
      category: 'breadth',
      percent: shareOf(trackedStockSymbols, (s) => pair(prices[s], closingHighsMap[s]), (p) => isInBear(p.price, p.ref)),
      style: 'inverseBreadth',
      help: 'Share of tracked stocks (ETFs excluded) in a bear market: closing 20% or more below their 52-week closing high.',
      symbol: null,
    },
    {
      id: 'breadth-100b-today',
      label: '$100B +Today',
      category: 'breadth',
      percent: shareOf(MEGA_CAP_EQUITIES, (s) => changePercents[s], (v) => v > 0),
      style: 'breadth',
      help: 'Share of $100B+ stocks up on the day — intraday market breadth.',
      symbol: null,
    },
    {
      id: 'breadth-sectors-today',
      label: 'Sectors +Today',
      category: 'breadth',
      percent: shareOf(SECTOR_ETFS, (s) => changePercents[s], (v) => v > 0),
      style: 'breadth',
      help: 'Share of the 11 Select Sector SPDR ETFs up on the day.',
      symbol: null,
    },
  ];
}

// --- Stat Trends ---

export const STAT_TREND_WINDOW = 10;
export const STAT_SPARKLINE_WINDOW = 30;
export const STAT_MIN_TREND_READINGS = 3;

export function statSidewaysThreshold(style) {
  if (style === 'breadth' || style === 'inverseBreadth') return 3;
  return 1;
}

export function fittedChange(values) {
  const n = values.length;
  if (n < 2) return 0;
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((a, b) => a + b, 0) / n;
  let cov = 0;
  let variance = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = i - meanX;
    cov += dx * (values[i] - meanY);
    variance += dx * dx;
  }
  return variance === 0 ? 0 : (cov / variance) * (n - 1);
}

export function statTrendDirection(values, style) {
  const win = values.slice(-STAT_TREND_WINDOW);
  if (win.length < STAT_MIN_TREND_READINGS) return null;
  const change = fittedChange(win);
  const threshold = statSidewaysThreshold(style);
  if (change >= threshold) return 'up';
  if (change <= -threshold) return 'down';
  return 'sideways';
}

export function statTrendColorValue(direction, style) {
  if (!direction || style === 'level' || direction === 'sideways') return null;
  const sign = style === 'inverseBreadth' ? -1 : 1;
  return direction === 'up' ? sign : -sign;
}

export function formatDayHeader(dayKey) {
  const parts = dayKey.split('-');
  if (parts.length !== 3) return dayKey;
  return `${parts[1]}/${parts[2]}`;
}

export function buildStatTrendsTable(stats, history = {}) {
  const days = Object.keys(history).sort();
  const rows = stats.map((stat) => {
    const loggedValues = [];
    const dayValues = {};
    for (const day of days) {
      const v = history[day]?.[stat.id] ?? null;
      dayValues[day] = v;
      if (v !== null && v !== undefined) loggedValues.push(v);
    }
    const startValue = loggedValues.length > 0 ? loggedValues[0] : null;
    const trend = statTrendDirection(loggedValues, stat.style);
    const trendColorValue = statTrendColorValue(trend, stat.style);
    const nowColorValue = marketStatColorValue(stat.percent, stat.style);

    return {
      ...stat,
      dayValues,
      startValue,
      nowValue: stat.percent,
      nowColorValue,
      trend,
      trendColorValue,
      sparkline: loggedValues.slice(-STAT_SPARKLINE_WINDOW),
    };
  });

  return { days, rows };
}

export { easternDayKey };
