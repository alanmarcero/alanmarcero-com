import {
  ALL_SOURCE_IDS,
  ALL_UNIVERSE_SYMBOLS,
  DEFAULT_SOURCE_IDS,
  SOURCE_BY_ID,
  WATCHLIST_SOURCES,
  listsContainingSymbol,
  symbolsForSources,
  toggleSymbolInList,
} from './universe';
import {
  MARKET_STATE,
  easternWallDate,
  getDaySchedule,
  getHolidaysForYear,
  nextTransitionText,
  tradingDaysBetween,
} from './schedule';
import {
  INSUFFICIENT_HISTORY_SENTINEL,
  buildDailyMetrics,
  buildStatTrendsTable,
  buildWeeklyMetrics,
  calculateEMA,
  calculateRSI,
  calculateSMA,
  computeMarketStats,
  enrichQuote,
  fittedChange,
  formatMarketCap,
  formatRSIPair,
  formatStreak,
  periodsSinceEMACrossover,
  periodsSinceSMACrossover,
  statTrendDirection,
} from './metrics';
import { ALL_COLUMNS, COLUMN_BY_ID } from './columns';
import {
  createEmptyFilters,
  createEmptyStatFilters,
  describeActiveFilters,
  filterAndSortStatRows,
  filterAndSortSymbols,
  matchesSearchTerms,
  parseSearchTerms,
  sortSymbols,
} from './filterSort';

describe('universe', () => {
  it('exposes all 30 bundled sources across ETFs, Sectors, and Themes', () => {
    expect(WATCHLIST_SOURCES).toHaveLength(30);
    expect(ALL_SOURCE_IDS).toHaveLength(30);
    expect(DEFAULT_SOURCE_IDS).toEqual(['alwaysIn', 'marketETFs']);
    expect(ALL_UNIVERSE_SYMBOLS.length).toBeGreaterThan(350);
    expect(ALL_UNIVERSE_SYMBOLS).toContain('SPY');
    expect(ALL_UNIVERSE_SYMBOLS).toContain('^GSPC');
    expect(ALL_UNIVERSE_SYMBOLS).toContain('BTC-USD');
    expect(SOURCE_BY_ID.crushedBigNames).toBeUndefined();
    expect(SOURCE_BY_ID.dow.name).toBe('Dow');
    expect(SOURCE_BY_ID.dow.symbols).toHaveLength(31);
    expect(SOURCE_BY_ID.dow.symbols).toContain('DIA');
    expect(SOURCE_BY_ID.dow.symbols).toContain('GOOGL');
    expect(SOURCE_BY_ID.dow.symbols).not.toContain('VZ');
    expect(SOURCE_BY_ID.degen.name).toBe('Degen Dow');
    expect(SOURCE_BY_ID.degen.symbols).toHaveLength(30);
    expect(SOURCE_BY_ID.degen.symbols).toContain('GME');
    expect(SOURCE_BY_ID.degen.symbols).toContain('VST');
    expect(SOURCE_BY_ID.degen.symbols).not.toContain('MEME');
  });

  it('supports adding and removing symbols via list membership overlay', () => {
    let membership = { added: {}, removed: {} };
    expect(listsContainingSymbol('SPY', membership)).toContain('alwaysIn');

    // Remove bundled symbol
    membership = toggleSymbolInList(membership, 'SPY', 'alwaysIn');
    expect(listsContainingSymbol('SPY', membership)).not.toContain('alwaysIn');

    // Add custom symbol
    membership = toggleSymbolInList(membership, 'RKLB', 'space');
    expect(listsContainingSymbol('RKLB', membership)).toContain('space');
    expect(symbolsForSources(['space'], membership)).toContain('RKLB');
  });
});

describe('schedule', () => {
  it('identifies NYSE sessions, weekends, and holidays accurately', () => {
    // Wednesday 10:30 AM ET -> Open
    expect(getDaySchedule(easternWallDate(2026, 5, 13, 10, 30)).state).toBe(MARKET_STATE.OPEN);
    // Wednesday 7:00 AM ET -> Pre-Market
    expect(getDaySchedule(easternWallDate(2026, 5, 13, 7, 0)).state).toBe(MARKET_STATE.PRE_MARKET);
    // Wednesday 5:30 PM ET -> After-Hours
    expect(getDaySchedule(easternWallDate(2026, 5, 13, 17, 30)).state).toBe(MARKET_STATE.AFTER_HOURS);
    // Saturday -> Closed
    expect(getDaySchedule(easternWallDate(2026, 5, 16, 12, 0)).closedAllDay).toBe(true);
    // Good Friday 2026 is April 3
    const holidays2026 = getHolidaysForYear(2026);
    expect(holidays2026.some((h) => h.name === 'Good Friday' && h.key === '2026-04-03')).toBe(true);
    expect(getDaySchedule(easternWallDate(2026, 4, 3, 12, 0)).closedAllDay).toBe(true);
    // Next transition text is produced
    expect(nextTransitionText(easternWallDate(2026, 5, 13, 10, 30))).toMatch(/^closes in /);
  });

  it('counts trading days skipping weekends and full holidays', () => {
    // Mon May 11 to Fri May 15 = 4 trading days after Monday
    const start = easternWallDate(2026, 5, 11, 16, 0);
    const end = easternWallDate(2026, 5, 15, 16, 0);
    expect(tradingDaysBetween(start, end)).toBe(4);
    // Same day -> 0
    expect(tradingDaysBetween(start, start)).toBe(0);
  });
});

describe('metrics math', () => {
  it('calculates EMA, SMA, and signed crossover streaks matching macOS Stonks', () => {
    const rising = [10, 11, 12, 13, 14, 15, 16];
    expect(calculateEMA(rising, 5)).toBeCloseTo(14, 4);
    expect(calculateSMA(rising, 5)).toBeCloseTo(14, 4);
    expect(periodsSinceEMACrossover(rising, 5)).toBe(3);
    expect(formatStreak(1)).toBe('+0');
    expect(formatStreak(-1)).toBe('-0');
    expect(formatStreak(5)).toBe('+4');
    expect(formatStreak(-5)).toBe('-4');

    const crossDown = [10, 10, 10, 10, 10, 15, 16, 5];
    expect(periodsSinceSMACrossover(crossDown, 5)).toBe(-1);
    expect(formatStreak(-1)).toBe('-0');

    expect(calculateRSI([100, 101, 102], 14)).toBeNull();
    expect(calculateRSI(Array.from({ length: 20 }, (_, i) => 100 + i), 14)).toBe(100);
    expect(calculateRSI(Array.from({ length: 20 }, (_, i) => 120 - i), 14)).toBe(0);
    expect(calculateRSI(Array.from({ length: 20 }, () => 100), 14)).toBe(50);
    const textbook = [
      44.34, 44.09, 44.15, 43.61, 44.33, 44.83, 45.10, 45.42, 45.84, 46.08,
      45.89, 46.03, 45.61, 46.28, 46.28, 46.00, 46.03,
    ];
    expect(calculateRSI(textbook, 14)).toBeCloseTo(66.48, 2);
    expect(formatRSIPair(28.44, 61.26)).toBe('28.4/61.3');
    expect(formatRSIPair(72.0, null)).toBe('72.0/--');
    expect(formatRSIPair(null, 45.5)).toBe('--/45.5');
    expect(formatRSIPair(null, null)).toBeNull();
  });

  it('builds daily/weekly metrics and enriches quotes with YTD overrides and live high clamp', () => {
    const now = easternWallDate(2026, 6, 15, 16, 0);
    const baseTs = Math.floor(easternWallDate(2025, 12, 20, 16, 0).getTime() / 1000);
    const closes = [];
    const timestamps = [];
    for (let i = 0; i < 210; i += 1) {
      timestamps.push(baseTs + i * 86400);
      closes.push(100 + i * 0.5);
    }
    const daily = buildDailyMetrics(closes, timestamps, now);
    expect(daily.highestClose).toBe(closes[closes.length - 1]);
    expect(daily.dailyRSI).toBe(100);
    expect(daily.sma200).toBeGreaterThan(100);
    expect(daily.perf2_5YStartPrice).toBe(INSUFFICIENT_HISTORY_SENTINEL);

    const wkTs = [];
    const wkCloses = [];
    for (let i = 0; i < 30; i += 1) {
      wkTs.push(baseTs - (30 - i) * 7 * 86400);
      wkCloses.push(90 + i);
    }
    const weekly = buildWeeklyMetrics(wkCloses, wkTs, now);
    expect(weekly.weekEMA).toBeGreaterThan(110);
    expect(weekly.weeklyRSI).toBe(100);
    expect(weekly.week20SMA).toBeGreaterThan(100);

    // YTD override for SPCX ($135)
    const q = enrichQuote(
      { symbol: 'SPCX', price: 270, previousClose: 260, marketState: 'REGULAR', marketCap: 500e9, forwardPE: 25 },
      { daily, weekly },
      { now },
    );
    expect(q.ytdChangePercent).toBeCloseTo(100, 4);
    expect(q.highestCloseChangePercent).toBe(0); // price > highestClose clamps to 0%
    expect(q.daysSinceHigh).toBe(0);
    expect(formatMarketCap(3.8e12)).toBe('$3.8T');
    expect(formatMarketCap(131e9)).toBe('$131B');
  });

  it('computes Market Stats and Stat Trends fitted slope direction', () => {
    expect(fittedChange([10, 12, 14, 16, 18])).toBeCloseTo(8, 5);
    expect(statTrendDirection([10, 12, 14, 16], 'signedChange')).toBe('up');
    expect(statTrendDirection([16, 14, 12, 10], 'signedChange')).toBe('down');
    expect(statTrendDirection([50, 50.5, 49.8, 50.2], 'breadth')).toBe('sideways');

    const quotes = {
      '^GSPC': { symbol: '^GSPC', price: 6000, changePercent: 1.0 },
      '^IXIC': { symbol: '^IXIC', price: 20000, changePercent: 1.5 },
      '^VIX': { symbol: '^VIX', price: 14.2, changePercent: -2.0 },
      XLY: { symbol: 'XLY', price: 220, changePercent: 1.2 },
      XLP: { symbol: 'XLP', price: 80, changePercent: -0.3 },
      RSP: { symbol: 'RSP', price: 180, changePercent: 0.5 },
    };
    const metricsBySymbol = {
      '^GSPC': { daily: { ytdStartPrice: 5000 } },
      '^IXIC': { daily: { ytdStartPrice: 16000 } },
      XLY: { daily: { ytdStartPrice: 200 } },
      XLP: { daily: { ytdStartPrice: 80 } },
      RSP: { daily: { ytdStartPrice: 170 } },
    };
    const stats = computeMarketStats({
      quotes,
      metricsBySymbol,
      statReferences: { 'spx-chatgpt': { close: 4000 } },
      now: easternWallDate(2026, 6, 15, 16, 0),
    });
    expect(stats).toHaveLength(20);
    expect(stats.find((s) => s.id === 'spx-chatgpt').percent).toBeCloseTo(50, 4);
    expect(stats.find((s) => s.id === 'ndx-spx-ytd').percent).toBeCloseTo(5, 4); // 25% - 20%
    expect(stats.find((s) => s.id === 'vix').percent).toBeCloseTo(14.2, 4);

    const table = buildStatTrendsTable(stats, {
      '2026-06-10': { 'spx-chatgpt': 44 },
      '2026-06-11': { 'spx-chatgpt': 46 },
      '2026-06-12': { 'spx-chatgpt': 49 },
    });
    const chatRow = table.rows.find((r) => r.id === 'spx-chatgpt');
    expect(chatRow.trend).toBe('up');
    expect(chatRow.startValue).toBe(44);
    expect(chatRow.nowValue).toBeCloseTo(50, 4);
  });
});

describe('sorting & filtering across all 27 columns and Stat Trends', () => {
  const quotes = {
    SPY: {
      symbol: 'SPY', name: 'SPDR S&P 500', price: 500, previousClose: 495, change: 5, changePercent: 1.01,
      marketCap: null, forwardPE: null, isETF: true, isAsset: false,
      ytdChangePercent: 10, lowestCloseChangePercent: 25, highestCloseChangePercent: -1, daysSinceHigh: 2,
      perf2WChangePercent: 2, perf1MChangePercent: 4, perf3MChangePercent: 6, perf6MChangePercent: 8,
      perf1YChangePercent: 15, perf2_5YChangePercent: 40, perf5YChangePercent: 80, perf10YChangePercent: 180,
      sma200ChangePercent: 8, sma200StreakDays: 101, sma20wChangePercent: 5, sma200wChangePercent: 30,
      sma20wStreakWeeks: 15, ema5dChangePercent: 1, ema5wChangePercent: 2, ema5wStreakWeeks: 6,
      ema5mStreakMonths: 9, ema5qStreakQuarters: 7, dailyRSI: 55.2, weeklyRSI: 60.4,
      isYTDGreen: true, isLowGreen: true, isHighGreen: true, isSMA200Green: true, isSMA20WGreen: true,
      isSMA200WGreen: true, isEMA5DGreen: true, isEMA5WGreen: true,
    },
    NVDA: {
      symbol: 'NVDA', name: 'NVIDIA Corporation', price: 140, previousClose: 135, change: 5, changePercent: 3.7,
      marketCap: 3400e9, forwardPE: 28, isETF: false, isAsset: true,
      ytdChangePercent: 35, lowestCloseChangePercent: 80, highestCloseChangePercent: 0, daysSinceHigh: 0,
      perf2WChangePercent: 6, perf1MChangePercent: 12, perf3MChangePercent: 20, perf6MChangePercent: 30,
      perf1YChangePercent: 65, perf2_5YChangePercent: 210, perf5YChangePercent: 900, perf10YChangePercent: 4500,
      sma200ChangePercent: 20, sma200StreakDays: 201, sma20wChangePercent: 15, sma200wChangePercent: 120,
      sma20wStreakWeeks: 30, ema5dChangePercent: 3, ema5wChangePercent: 5, ema5wStreakWeeks: 10,
      ema5mStreakMonths: 14, ema5qStreakQuarters: 12, dailyRSI: 74.8, weeklyRSI: 42.1,
      isYTDGreen: true, isLowGreen: true, isHighGreen: true, isSMA200Green: true, isSMA20WGreen: true,
      isSMA200WGreen: true, isEMA5DGreen: true, isEMA5WGreen: true,
    },
    T: {
      symbol: 'T', name: 'AT&T Inc.', price: 22, previousClose: 22.5, change: -0.5, changePercent: -2.22,
      marketCap: 160e9, forwardPE: 11.5, isETF: false, isAsset: true,
      ytdChangePercent: -5, lowestCloseChangePercent: 3, highestCloseChangePercent: -24, daysSinceHigh: 95,
      perf2WChangePercent: -3, perf1MChangePercent: -4, perf3MChangePercent: -6, perf6MChangePercent: -10,
      perf1YChangePercent: -12, perf2_5YChangePercent: -8, perf5YChangePercent: -15, perf10YChangePercent: null,
      sma200ChangePercent: -6, sma200StreakDays: -40, sma20wChangePercent: -4, sma200wChangePercent: -10,
      sma20wStreakWeeks: -8, ema5dChangePercent: -1.5, ema5wChangePercent: -2.5, ema5wStreakWeeks: -1,
      ema5mStreakMonths: -3, ema5qStreakQuarters: -2, dailyRSI: 26.4, weeklyRSI: 78.9,
      isYTDGreen: false, isLowGreen: false, isHighGreen: false, isSMA200Green: false, isSMA20WGreen: false,
      isSMA200WGreen: false, isEMA5DGreen: false, isEMA5WGreen: false,
    },
  };

  it('parses search terms with comma exact matching and 3+ char name matching', () => {
    const exactT = parseSearchTerms('t,');
    expect(matchesSearchTerms('T', 'AT&T Inc.', exactT)).toBe(true);
    expect(matchesSearchTerms('TSLA', 'Tesla', exactT)).toBe(false);

    const byName = parseSearchTerms('nvidia');
    expect(matchesSearchTerms('NVDA', 'NVIDIA Corporation', byName)).toBe(true);
    expect(matchesSearchTerms('SPY', 'SPDR S&P 500', byName)).toBe(false);
  });

  it('sorts every single column in both directions with nulls always last', () => {
    expect(ALL_COLUMNS).toHaveLength(27);
    for (const col of ALL_COLUMNS) {
      const desc = sortSymbols(['SPY', 'NVDA', 'T'], quotes, { columnId: col.id, direction: 'desc' });
      const asc = sortSymbols(['SPY', 'NVDA', 'T'], quotes, { columnId: col.id, direction: 'asc' });
      expect(desc).toHaveLength(3);
      expect(asc).toHaveLength(3);
      if (col.id === 'dailyRSI') {
        // Sorts by Daily RSI even though Weekly RSI runs opposite (T has weekly 78.9 > NVDA 42.1)
        expect(desc).toEqual(['NVDA', 'SPY', 'T']);
        expect(asc).toEqual(['T', 'SPY', 'NVDA']);
      }
      if (col.id === 'perf10Y') {
        // T has null 10Y so T MUST be last in BOTH desc and asc
        expect(desc[2]).toBe('T');
        expect(asc[2]).toBe('T');
        expect(desc[0]).toBe('NVDA');
        expect(asc[0]).toBe('SPY');
      }
      if (col.id === 'marketCap') {
        // SPY is ETF (null cap) so SPY MUST be last in BOTH desc and asc
        expect(desc[2]).toBe('SPY');
        expect(asc[2]).toBe('SPY');
      }
    }
  });

  it('supports per-column filtering on every single one of the 27 columns', () => {
    const base = {
      symbols: ['SPY', 'NVDA', 'T'],
      quotes,
      reference: quotes.SPY,
      searchText: '',
      pinnedSet: new Set(['SPY']),
      sort: { columnId: 'percent', direction: 'desc' },
    };

    // Test every column has either quickModes or range filtering working cleanly
    for (const col of ALL_COLUMNS) {
      const filters = createEmptyFilters();
      if (col.type === 'text') {
        filters.columns[col.id] = { query: 'NVDA,' };
        const res = filterAndSortSymbols({ ...base, filters });
        expect(res).toEqual(['NVDA']);
      } else if (col.type === 'streak') {
        filters.columns[col.id] = { mode: 'below' };
        const res = filterAndSortSymbols({ ...base, filters });
        expect(res).toEqual(['T']);
      } else if (col.type === 'days') {
        filters.columns[col.id] = { mode: 'atHigh' };
        const res = filterAndSortSymbols({ ...base, filters });
        expect(res).toEqual(['NVDA']);
      } else if (col.type === 'cap') {
        filters.columns[col.id] = { min: '1000' }; // $1T+
        const res = filterAndSortSymbols({ ...base, filters });
        expect(res).toEqual(['NVDA']);
      } else if (col.type === 'ratio') {
        filters.columns[col.id] = { min: '10', max: '20' };
        const res = filterAndSortSymbols({ ...base, filters });
        expect(res).toEqual(['T']);
      } else if (col.type === 'rsi') {
        filters.columns[col.id] = { mode: 'oversold' };
        const res = filterAndSortSymbols({ ...base, filters });
        expect(res).toEqual(['T']);
      } else {
        // Percent columns: min > 0 picks bullish positive rows
        filters.columns[col.id] = { min: '15' };
        const res = filterAndSortSymbols({ ...base, filters });
        expect(res).not.toContain('T');
      }
      expect(describeActiveFilters(filters).some((c) => c.columnId === col.id)).toBe(true);
    }

    // Fresh crossover streak test (T has ema5wStreakWeeks = -1 -> display -0)
    const freshFilter = createEmptyFilters();
    freshFilter.columns.ema5wWeeks = { mode: 'fresh' };
    expect(filterAndSortSymbols({ ...base, filters: freshFilter })).toEqual(['T']);

    // Bear market quick filter on 52W High column
    const bearFilter = createEmptyFilters();
    bearFilter.columns.high = { mode: 'bear' };
    expect(filterAndSortSymbols({ ...base, filters: bearFilter })).toEqual(['T']);

    // Verify COLUMN_BY_ID covers all 27 columns
    expect(Object.keys(COLUMN_BY_ID)).toHaveLength(27);
  });

  it('sorts and filters Stat Trends rows by stat, trend, category, and day values', () => {
    const rows = [
      { id: 'a', label: 'VIX', category: 'risk', trend: 'down', nowValue: 14, nowColorValue: null, startValue: 18, dayValues: { '2026-06-10': 18 } },
      { id: 'b', label: 'SPX·Quarter', category: 'since', trend: 'up', nowValue: 6.5, nowColorValue: 6.5, startValue: 1.0, dayValues: { '2026-06-10': 2.0 } },
      { id: 'c', label: '$100B >200D', category: 'breadth', trend: 'sideways', nowValue: 72, nowColorValue: 22, startValue: 65, dayValues: { '2026-06-10': 68 } },
    ];

    const byNow = filterAndSortStatRows(rows, createEmptyStatFilters(), { columnId: 'now', direction: 'desc' });
    expect(byNow.map((r) => r.id)).toEqual(['c', 'a', 'b']);

    const byDay = filterAndSortStatRows(rows, createEmptyStatFilters(), { columnId: 'day:2026-06-10', direction: 'asc' });
    expect(byDay.map((r) => r.id)).toEqual(['b', 'a', 'c']);

    const onlyUp = filterAndSortStatRows(rows, { ...createEmptyStatFilters(), trend: 'up' }, null);
    expect(onlyUp.map((r) => r.id)).toEqual(['b']);

    const rangeDay = filterAndSortStatRows(rows, { ...createEmptyStatFilters(), dayColumn: '2026-06-10', dayMin: '10', dayMax: '20' }, null);
    expect(rangeDay.map((r) => r.id)).toEqual(['a']);
  });
});
