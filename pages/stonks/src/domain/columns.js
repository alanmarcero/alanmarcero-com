/**
 * Single source of truth for every table column in Stonks:
 * Leading (4) + Performance (12) + Moving Averages (11) = 27 sortable & filterable columns.
 */

import {
  formatForwardPE,
  formatMarketCap,
  formatRSIPair,
  formatSignedPercent,
  formatStreak,
  priceChangeTone,
  streakDisplayNumber,
} from './metrics.js';

function percentTone(value, isGreen) {
  if (value === null || value === undefined) return 'neutral';
  return isGreen ? 'green' : 'red';
}

function streakTone(rawStreak) {
  if (rawStreak === null || rawStreak === undefined || rawStreak === 0) return 'neutral';
  return rawStreak > 0 ? 'green' : 'red';
}

function rsiTone(dailyRSI) {
  if (dailyRSI === null || dailyRSI === undefined || !Number.isFinite(dailyRSI)) return 'neutral';
  if (dailyRSI <= 30) return 'green';
  if (dailyRSI >= 70) return 'red';
  return 'neutral';
}

function makePercentColumn({
  id,
  label,
  page,
  valueKey,
  formattedKey,
  isGreenKey,
  supportsVsSpy = false,
  quickModes,
}) {
  return {
    id,
    label,
    page,
    type: 'percent',
    unit: '%',
    defaultDirection: 'desc',
    supportsVsSpy,
    quickModes: quickModes || [
      { id: 'green', label: 'Green (≥ 0%)', tone: 'green' },
      { id: 'red', label: 'Red (< 0%)', tone: 'red' },
      ...(supportsVsSpy
        ? [
          { id: 'aboveSpy', label: '≥ SPY', tone: 'green' },
          { id: 'belowSpy', label: '< SPY', tone: 'red' },
        ]
        : []),
    ],
    getValue: (q) => (q ? q[valueKey] : null),
    getSortKey: (q) => (q ? q[valueKey] : null),
    format: (q) => {
      if (!q) return '';
      if (formattedKey && q[formattedKey] !== undefined) return q[formattedKey] ?? '';
      const v = q[valueKey];
      return v !== null && v !== undefined ? formatSignedPercent(v) : '';
    },
    getTone: (q) => {
      if (!q) return 'neutral';
      const v = q[valueKey];
      if (v === null || v === undefined) return 'neutral';
      const green = isGreenKey ? q[isGreenKey] : v >= 0;
      return percentTone(v, green);
    },
  };
}

function makeStreakColumn({ id, label, page, valueKey, unitLabel }) {
  return {
    id,
    label,
    page,
    type: 'streak',
    unit: unitLabel,
    defaultDirection: 'desc',
    quickModes: [
      { id: 'above', label: 'Above (+)', tone: 'green' },
      { id: 'below', label: 'Below (−)', tone: 'red' },
      { id: 'fresh', label: 'Fresh cross (0)', tone: 'accent' },
    ],
    // Filter uses user-facing signed count (+0/-0 -> 0, +12 -> 12, -5 -> -5).
    getValue: (q) => (q ? streakDisplayNumber(q[valueKey]) : null),
    // Raw streak (+1 = +0, -1 = -0) preserves +0 > -0 ordering cleanly when sorting.
    getSortKey: (q) => (q ? q[valueKey] : null),
    getRawStreak: (q) => (q ? q[valueKey] : null),
    format: (q) => (q ? (formatStreak(q[valueKey]) ?? '') : ''),
    getTone: (q) => (q ? streakTone(q[valueKey]) : 'neutral'),
  };
}

export const LEADING_COLUMNS = [
  {
    id: 'ticker',
    label: 'Symbol',
    page: 'leading',
    type: 'text',
    unit: '',
    defaultDirection: 'asc',
    quickModes: [
      { id: 'pinned', label: 'Pinned ★', tone: 'accent' },
      { id: 'etf', label: 'ETFs only', tone: 'accent' },
      { id: 'asset', label: 'Stocks only', tone: 'accent' },
    ],
    getValue: (q, sym) => sym || q?.symbol || '',
    getSortKey: (q, sym) => sym || q?.symbol || '',
    format: (q, sym) => sym || q?.symbol || '',
    getTone: (q) => (q ? priceChangeTone(q.change) : 'neutral'),
  },
  {
    id: 'percent',
    label: 'Chg %',
    page: 'leading',
    type: 'percent',
    unit: '%',
    defaultDirection: 'desc',
    supportsVsSpy: true,
    quickModes: [
      { id: 'green', label: 'Up (> 0%)', tone: 'green' },
      { id: 'red', label: 'Down (< 0%)', tone: 'red' },
      { id: 'aboveSpy', label: '≥ SPY', tone: 'green' },
      { id: 'belowSpy', label: '< SPY', tone: 'red' },
    ],
    getValue: (q) => (q ? q.changePercent : null),
    getSortKey: (q) => (q ? q.changePercent : null),
    format: (q) => (q ? (formatSignedPercent(q.changePercent) ?? '') : ''),
    getTone: (q) => (q ? priceChangeTone(q.change) : 'neutral'),
  },
  {
    id: 'marketCap',
    label: 'Mkt Cap',
    page: 'leading',
    type: 'cap',
    unit: '$B',
    defaultDirection: 'desc',
    quickModes: [
      { id: 'cap100', label: '$100B+', tone: 'accent' },
      { id: 'cap250', label: '$250B+', tone: 'accent' },
      { id: 'cap500', label: '$500B+', tone: 'accent' },
      { id: 'cap1000', label: '$1T+', tone: 'accent' },
      { id: 'noCap', label: 'ETFs (No Cap)', tone: 'neutral' },
    ],
    // In billions for intuitive min/max inputs ("100" = $100B)
    getValue: (q) => (q && q.marketCap !== null ? q.marketCap / 1e9 : null),
    getSortKey: (q) => (q ? q.marketCap : null),
    format: (q) => (q ? formatMarketCap(q.marketCap) : ''),
    getTone: (q) => (q ? priceChangeTone(q.change) : 'neutral'),
  },
  {
    id: 'forwardPE',
    label: 'Fwd P/E',
    page: 'leading',
    type: 'ratio',
    unit: 'x',
    defaultDirection: 'desc',
    quickModes: [
      { id: 'pe10to20', label: '10–20', tone: 'accent' },
      { id: 'pe10to30', label: '10–30', tone: 'accent' },
      { id: 'pe10plus', label: '10+', tone: 'accent' },
      { id: 'peUnder15', label: '< 15', tone: 'green' },
      { id: 'hasValue', label: 'Has P/E', tone: 'neutral' },
    ],
    getValue: (q) => (q ? q.forwardPE : null),
    getSortKey: (q) => (q ? q.forwardPE : null),
    format: (q) => (q ? formatForwardPE(q.forwardPE) : ''),
    getTone: (q) => (q ? priceChangeTone(q.change) : 'neutral'),
  },
];

export const PERFORMANCE_COLUMNS = [
  makePercentColumn({ id: 'ytd', label: 'YTD', page: 'performance', valueKey: 'ytdChangePercent', isGreenKey: 'isYTDGreen', supportsVsSpy: true }),
  makePercentColumn({
    id: 'low',
    label: '52W Low',
    page: 'performance',
    valueKey: 'lowestCloseChangePercent',
    isGreenKey: 'isLowGreen',
    quickModes: [
      { id: 'green', label: '> +5% off low', tone: 'green' },
      { id: 'red', label: '≤ +5% (near low)', tone: 'red' },
    ],
  }),
  makePercentColumn({
    id: 'high',
    label: '52W High',
    page: 'performance',
    valueKey: 'highestCloseChangePercent',
    isGreenKey: 'isHighGreen',
    quickModes: [
      { id: 'green', label: 'Near High (≥ -5%)', tone: 'green' },
      { id: 'red', label: 'Off High (< -5%)', tone: 'red' },
      { id: 'bear', label: 'Bear (≤ -20%)', tone: 'red' },
    ],
  }),
  {
    id: 'highDays',
    label: 'D-Since-High',
    page: 'performance',
    type: 'days',
    unit: 'days',
    defaultDirection: 'desc',
    quickModes: [
      { id: 'atHigh', label: 'At High (0d)', tone: 'green' },
      { id: 'within5', label: '≤ 5 days', tone: 'green' },
      { id: 'within20', label: '≤ 20 days', tone: 'accent' },
      { id: 'over20', label: '> 20 days', tone: 'red' },
    ],
    getValue: (q) => (q ? q.daysSinceHigh : null),
    getSortKey: (q) => (q ? q.daysSinceHigh : null),
    format: (q) => (q && q.daysSinceHigh !== null ? String(q.daysSinceHigh) : ''),
    getTone: (q) => (q && q.daysSinceHigh === 0 ? 'green' : 'neutral'),
  },
  makePercentColumn({ id: 'perf2W', label: '2W', page: 'performance', valueKey: 'perf2WChangePercent', formattedKey: 'formattedPerf2W', supportsVsSpy: true }),
  makePercentColumn({ id: 'perf1M', label: '1M', page: 'performance', valueKey: 'perf1MChangePercent', formattedKey: 'formattedPerf1M', supportsVsSpy: true }),
  makePercentColumn({ id: 'perf3M', label: '3M', page: 'performance', valueKey: 'perf3MChangePercent', formattedKey: 'formattedPerf3M', supportsVsSpy: true }),
  makePercentColumn({ id: 'perf6M', label: '6M', page: 'performance', valueKey: 'perf6MChangePercent', formattedKey: 'formattedPerf6M', supportsVsSpy: true }),
  makePercentColumn({ id: 'perf1Y', label: '1Y', page: 'performance', valueKey: 'perf1YChangePercent', formattedKey: 'formattedPerf1Y', supportsVsSpy: true }),
  makePercentColumn({ id: 'perf2_5Y', label: '2.5Y', page: 'performance', valueKey: 'perf2_5YChangePercent', formattedKey: 'formattedPerf2_5Y', supportsVsSpy: true }),
  makePercentColumn({ id: 'perf5Y', label: '5Y', page: 'performance', valueKey: 'perf5YChangePercent', formattedKey: 'formattedPerf5Y', supportsVsSpy: true }),
  makePercentColumn({ id: 'perf10Y', label: '10Y', page: 'performance', valueKey: 'perf10YChangePercent', formattedKey: 'formattedPerf10Y', supportsVsSpy: true }),
];

export const MOVING_AVERAGE_COLUMNS = [
  makePercentColumn({ id: 'sma200', label: 'S-200D', page: 'movingAverages', valueKey: 'sma200ChangePercent', isGreenKey: 'isSMA200Green' }),
  makeStreakColumn({ id: 'sma200Days', label: 'S-200D-Days', page: 'movingAverages', valueKey: 'sma200StreakDays', unitLabel: 'days' }),
  makePercentColumn({ id: 'sma20w', label: 'S-20W', page: 'movingAverages', valueKey: 'sma20wChangePercent', isGreenKey: 'isSMA20WGreen' }),
  makePercentColumn({ id: 'sma200w', label: 'S-200W', page: 'movingAverages', valueKey: 'sma200wChangePercent', isGreenKey: 'isSMA200WGreen' }),
  makeStreakColumn({ id: 'sma20wWeeks', label: 'S-20W-Weeks', page: 'movingAverages', valueKey: 'sma20wStreakWeeks', unitLabel: 'wks' }),
  makePercentColumn({ id: 'ema5d', label: 'E-5D', page: 'movingAverages', valueKey: 'ema5dChangePercent', isGreenKey: 'isEMA5DGreen' }),
  makePercentColumn({ id: 'ema5w', label: 'E-5W', page: 'movingAverages', valueKey: 'ema5wChangePercent', isGreenKey: 'isEMA5WGreen' }),
  makeStreakColumn({ id: 'ema5wWeeks', label: 'E-5W-Weeks', page: 'movingAverages', valueKey: 'ema5wStreakWeeks', unitLabel: 'wks' }),
  makeStreakColumn({ id: 'ema5mMonths', label: 'E-5M-Months', page: 'movingAverages', valueKey: 'ema5mStreakMonths', unitLabel: 'mos' }),
  makeStreakColumn({ id: 'ema5qQuarters', label: 'E-5Q-Quarters', page: 'movingAverages', valueKey: 'ema5qStreakQuarters', unitLabel: 'qtrs' }),
  {
    id: 'dailyRSI',
    label: 'D-RSI/W-RSI',
    page: 'movingAverages',
    type: 'rsi',
    unit: '',
    defaultDirection: 'desc',
    quickModes: [
      { id: 'oversold', label: 'Oversold (≤ 30)', tone: 'green' },
      { id: 'overbought', label: 'Overbought (≥ 70)', tone: 'red' },
      { id: 'bullish', label: 'Bullish (≥ 50)', tone: 'green' },
      { id: 'bearish', label: 'Bearish (< 50)', tone: 'red' },
    ],
    getValue: (q) => (q ? q.dailyRSI : null),
    getSortKey: (q) => (q ? q.dailyRSI : null),
    format: (q) => (q ? (formatRSIPair(q.dailyRSI, q.weeklyRSI) ?? '') : ''),
    getTone: (q) => (q ? rsiTone(q.dailyRSI) : 'neutral'),
  },
];

export const ALL_COLUMNS = [
  ...LEADING_COLUMNS,
  ...PERFORMANCE_COLUMNS,
  ...MOVING_AVERAGE_COLUMNS,
];

export const COLUMN_BY_ID = Object.fromEntries(ALL_COLUMNS.map((c) => [c.id, c]));

export const APP_PAGES = [
  {
    id: 'performance',
    label: 'Performance',
    shortLabel: 'Perf',
    showsTickerTable: true,
    metricColumns: PERFORMANCE_COLUMNS,
    columns: [...LEADING_COLUMNS, ...PERFORMANCE_COLUMNS],
    defaultSort: { columnId: 'percent', direction: 'desc' },
  },
  {
    id: 'movingAverages',
    label: 'Moving Averages',
    shortLabel: 'MAs',
    showsTickerTable: true,
    metricColumns: MOVING_AVERAGE_COLUMNS,
    columns: [...LEADING_COLUMNS, ...MOVING_AVERAGE_COLUMNS],
    defaultSort: { columnId: 'sma20w', direction: 'desc' },
  },
  {
    id: 'statTrends',
    label: 'Stat Trends',
    shortLabel: 'Stats',
    showsTickerTable: false,
    metricColumns: [],
    columns: [],
    defaultSort: null,
  },
];

export const PAGE_BY_ID = Object.fromEntries(APP_PAGES.map((p) => [p.id, p]));

export const MOVING_AVERAGE_CHIP_IDS = ['sma200', 'sma20w', 'sma200w', 'ema5d', 'ema5w'];
export const VS_SPY_CHIP_IDS = ['ytd', 'perf2W', 'perf1M', 'perf3M', 'perf6M', 'perf1Y', 'perf2_5Y', 'perf5Y', 'perf10Y'];
