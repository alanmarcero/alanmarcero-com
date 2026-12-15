/**
 * Search parsing, preset filters, universal per-column filtering for ALL 27 ticker columns,
 * stable null-last sorting for ALL columns, and Stat Trends sorting & filtering.
 */

import { COLUMN_BY_ID, MOVING_AVERAGE_CHIP_IDS, VS_SPY_CHIP_IDS } from './columns.js';
import { formatMarketStatValue, marketStatColorValue } from './metrics.js';

const COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const MIN_NAME_TERM_LENGTH = 3;

// --- Search Query (comma = exact symbol, whitespace = loose substring + company name >= 3 chars) ---

export function parseSearchTerms(raw) {
  const terms = [];
  let current = '';

  const flush = (isExact) => {
    if (!current) return;
    terms.push({ text: current.toUpperCase(), isExact });
    current = '';
  };

  for (const ch of raw || '') {
    if (ch === ',') {
      if (current) {
        flush(true);
      } else if (terms.length > 0) {
        terms[terms.length - 1] = { ...terms[terms.length - 1], isExact: true };
      }
      continue;
    }
    if (/\s/.test(ch)) {
      flush(false);
      continue;
    }
    current += ch;
  }
  flush(false);
  return terms;
}

export function matchesSearchTerms(symbol, name, terms) {
  if (!terms || terms.length === 0) return true;
  const symUpper = (symbol || '').toUpperCase();
  const nameUpper = name ? name.toUpperCase() : null;
  return terms.some((term) => {
    if (term.isExact ? symUpper === term.text : symUpper.includes(term.text)) return true;
    if (!term.isExact && term.text.length >= MIN_NAME_TERM_LENGTH && nameUpper) {
      return nameUpper.includes(term.text);
    }
    return false;
  });
}

// --- Filter State Shape ---

export function createEmptyFilters() {
  return {
    types: [],         // ['etf'] | ['asset'] | ['etf', 'asset']
    capFloor: null,    // 100 | 250 | 500 (billions)
    peBand: null,      // '10to20' | '10to30' | '10plus'
    maStates: {},      // { sma200: 'green'|'red', ... }
    spyStates: {},     // { ytd: 'green'|'red', ... }
    pinnedOnly: false,
    columns: {},       // { [columnId]: { mode?: string, min?: string|number, max?: string|number, query?: string } }
  };
}

function parseBound(raw) {
  if (raw === '' || raw === null || raw === undefined) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

export function isColumnFilterActive(rule) {
  if (!rule) return false;
  if (rule.mode) return true;
  if (rule.query && rule.query.trim()) return true;
  if (parseBound(rule.min) !== null) return true;
  if (parseBound(rule.max) !== null) return true;
  return false;
}

function matchesColumnQuickMode(col, mode, quote, { reference, symbol, pinnedSet }) {
  if (!mode) return true;

  if (col.id === 'ticker') {
    if (mode === 'pinned') return pinnedSet?.has(symbol) ?? false;
    if (mode === 'etf') return quote ? quote.isETF : false;
    if (mode === 'asset') return quote ? quote.isAsset : false;
    return true;
  }

  if (!quote) return false;

  if (mode === 'noCap') return quote.marketCap === null;
  if (mode === 'hasValue') return col.getValue(quote, symbol) !== null;

  if (mode === 'aboveSpy' || mode === 'belowSpy') {
    if (!reference) return false;
    const val = col.getValue(quote, symbol);
    const refVal = col.getValue(reference, reference.symbol);
    if (val === null || refVal === null) return false;
    return mode === 'aboveSpy' ? val >= refVal : val < refVal;
  }

  if (col.type === 'cap') {
    const capB = col.getValue(quote, symbol);
    if (capB === null) return false;
    if (mode === 'cap100') return capB >= 100;
    if (mode === 'cap250') return capB >= 250;
    if (mode === 'cap500') return capB >= 500;
    if (mode === 'cap1000') return capB >= 1000;
  }

  if (col.type === 'ratio') {
    const pe = col.getValue(quote, symbol);
    if (pe === null) return false;
    if (mode === 'pe10to20') return pe >= 10 && pe <= 20;
    if (mode === 'pe10to30') return pe >= 10 && pe <= 30;
    if (mode === 'pe10plus') return pe >= 10;
    if (mode === 'peUnder15') return pe < 15;
  }

  if (col.type === 'days') {
    const d = col.getValue(quote, symbol);
    if (d === null) return false;
    if (mode === 'atHigh') return d === 0;
    if (mode === 'within5') return d <= 5;
    if (mode === 'within20') return d <= 20;
    if (mode === 'over20') return d > 20;
  }

  if (col.type === 'streak') {
    const raw = col.getRawStreak(quote);
    if (raw === null || raw === undefined) return false;
    if (mode === 'above') return raw > 0;
    if (mode === 'below') return raw < 0;
    if (mode === 'fresh') return Math.abs(raw) === 1;
  }

  if (col.type === 'rsi') {
    const rsi = col.getValue(quote, symbol);
    if (rsi === null || rsi === undefined) return false;
    if (mode === 'oversold') return rsi <= 30;
    if (mode === 'overbought') return rsi >= 70;
    if (mode === 'bullish') return rsi >= 50;
    if (mode === 'bearish') return rsi < 50;
  }

  if (col.type === 'percent') {
    const val = col.getValue(quote, symbol);
    if (val === null) return false;
    if (mode === 'bear') return val <= -20;
    if (mode === 'green') {
      if (col.id === 'high') return quote.isHighGreen;
      if (col.id === 'low') return quote.isLowGreen;
      if (col.id === 'percent') return val > 0;
      return val >= 0;
    }
    if (mode === 'red') {
      if (col.id === 'high') return !quote.isHighGreen;
      if (col.id === 'low') return !quote.isLowGreen;
      return val < 0;
    }
  }

  return true;
}

export function matchesColumnRule(col, rule, quote, ctx) {
  if (!isColumnFilterActive(rule)) return true;

  if (col.type === 'text') {
    if (rule.query && rule.query.trim()) {
      const terms = parseSearchTerms(rule.query);
      if (!matchesSearchTerms(ctx.symbol, ctx.companyName ?? quote?.name, terms)) return false;
    }
    if (rule.mode && !matchesColumnQuickMode(col, rule.mode, quote, ctx)) return false;
    return true;
  }

  if (rule.mode && !matchesColumnQuickMode(col, rule.mode, quote, ctx)) return false;

  const minVal = parseBound(rule.min);
  const maxVal = parseBound(rule.max);
  if (minVal !== null || maxVal !== null) {
    if (!quote) return false;
    const val = col.getValue(quote, ctx.symbol);
    if (val === null || val === undefined) return false;
    if (minVal !== null && val < minVal) return false;
    if (maxVal !== null && val > maxVal) return false;
  }

  return true;
}

/**
 * Evaluate all preset + per-column filters against a symbol & its quote.
 */
export function matchesAllFilters({
  symbol,
  quote,
  reference,
  filters,
  pinnedSet,
  companyName,
}) {
  if (!filters) return true;

  if (filters.pinnedOnly && !pinnedSet?.has(symbol)) return false;

  const hasPresetNonText = (filters.types && filters.types.length > 0)
    || filters.capFloor !== null && filters.capFloor !== undefined
    || Boolean(filters.peBand)
    || Object.values(filters.maStates || {}).some(Boolean)
    || Object.values(filters.spyStates || {}).some(Boolean);

  if (hasPresetNonText && !quote) return false;

  // Type filter (OR across selected types, matching macOS TickerFilter)
  if (filters.types && filters.types.length > 0) {
    const ok = (filters.types.includes('etf') && quote.isETF)
      || (filters.types.includes('asset') && quote.isAsset);
    if (!ok) return false;
  }

  // Cap floor ($B)
  if (filters.capFloor) {
    if (quote.marketCap === null || quote.marketCap < filters.capFloor * 1e9) return false;
  }

  // Forward P/E band
  if (filters.peBand) {
    const pe = quote.forwardPE;
    if (pe === null || pe === undefined) return false;
    if (filters.peBand === '10to20' && (pe < 10 || pe > 20)) return false;
    if (filters.peBand === '10to30' && (pe < 10 || pe > 30)) return false;
    if (filters.peBand === '10plus' && pe < 10) return false;
  }

  // Moving average tri-state chips
  for (const id of MOVING_AVERAGE_CHIP_IDS) {
    const state = filters.maStates?.[id];
    if (!state) continue;
    const col = COLUMN_BY_ID[id];
    const val = col.getValue(quote);
    if (val === null || val === undefined) return false;
    if (state === 'green' && val < 0) return false;
    if (state === 'red' && val >= 0) return false;
  }

  // vs SPY tri-state chips
  for (const id of VS_SPY_CHIP_IDS) {
    const state = filters.spyStates?.[id];
    if (!state) continue;
    if (!reference) return false;
    const col = COLUMN_BY_ID[id];
    const val = col.getValue(quote);
    const refVal = col.getValue(reference);
    if (val === null || val === undefined || refVal === null || refVal === undefined) return false;
    if (state === 'green' && val < refVal) return false;
    if (state === 'red' && val >= refVal) return false;
  }

  // Universal per-column filters (all 27 columns)
  const colFilters = filters.columns || {};
  for (const [colId, rule] of Object.entries(colFilters)) {
    if (!isColumnFilterActive(rule)) continue;
    const col = COLUMN_BY_ID[colId];
    if (!col) continue;
    if (!matchesColumnRule(col, rule, quote, { reference, symbol, pinnedSet, companyName })) {
      return false;
    }
  }

  return true;
}

/**
 * List human-readable removable filter badges for the Active Filters strip.
 */
export function describeActiveFilters(filters) {
  if (!filters) return [];
  const chips = [];

  if (filters.pinnedOnly) {
    chips.push({ id: 'pinnedOnly', label: 'Pinned ★', tone: 'accent', kind: 'pinnedOnly' });
  }
  for (const t of filters.types || []) {
    chips.push({ id: `type-${t}`, label: t === 'etf' ? 'ETFs' : 'Stocks', tone: 'accent', kind: 'type', value: t });
  }
  if (filters.capFloor) {
    chips.push({ id: `cap-${filters.capFloor}`, label: `Cap $${filters.capFloor}B+`, tone: 'accent', kind: 'capFloor' });
  }
  if (filters.peBand) {
    const labelMap = { '10to20': 'P/E 10–20', '10to30': 'P/E 10–30', '10plus': 'P/E 10+' };
    chips.push({ id: `pe-${filters.peBand}`, label: labelMap[filters.peBand] || filters.peBand, tone: 'accent', kind: 'peBand' });
  }
  for (const id of MOVING_AVERAGE_CHIP_IDS) {
    const state = filters.maStates?.[id];
    if (!state) continue;
    const col = COLUMN_BY_ID[id];
    chips.push({
      id: `ma-${id}`,
      label: `${state === 'green' ? 'Green' : 'Red'} ${col.label}`,
      tone: state,
      kind: 'ma',
      columnId: id,
    });
  }
  for (const id of VS_SPY_CHIP_IDS) {
    const state = filters.spyStates?.[id];
    if (!state) continue;
    const col = COLUMN_BY_ID[id];
    chips.push({
      id: `spy-${id}`,
      label: `${col.label} ${state === 'green' ? '≥' : '<'} SPY`,
      tone: state,
      kind: 'spy',
      columnId: id,
    });
  }

  for (const [colId, rule] of Object.entries(filters.columns || {})) {
    if (!isColumnFilterActive(rule)) continue;
    const col = COLUMN_BY_ID[colId];
    if (!col) continue;
    const parts = [];
    let tone = 'accent';

    if (rule.query && rule.query.trim()) {
      parts.push(`"${rule.query.trim()}"`);
    }
    if (rule.mode) {
      const m = col.quickModes?.find((q) => q.id === rule.mode);
      parts.push(m ? m.label : rule.mode);
      if (m?.tone === 'green' || m?.tone === 'red') tone = m.tone;
    }
    const minVal = parseBound(rule.min);
    const maxVal = parseBound(rule.max);
    const u = col.unit ? (col.unit === '%' ? '%' : ` ${col.unit}`) : '';
    if (minVal !== null && maxVal !== null) {
      parts.push(`${minVal} to ${maxVal}${u}`);
    } else if (minVal !== null) {
      parts.push(`≥ ${minVal}${u}`);
    } else if (maxVal !== null) {
      parts.push(`≤ ${maxVal}${u}`);
    }

    chips.push({
      id: `col-${colId}`,
      label: `${col.label}: ${parts.join(' · ')}`,
      tone,
      kind: 'column',
      columnId: colId,
    });
  }

  return chips;
}

// --- Sorting (nulls / missing always last in BOTH directions, alphabetical tie-breaker) ---

export function sortSymbols(symbols, quotes, { columnId = 'percent', direction = 'desc' } = {}) {
  const col = COLUMN_BY_ID[columnId] || COLUMN_BY_ID.percent;

  if (col.id === 'ticker') {
    return [...symbols].sort((a, b) => (
      direction === 'asc' ? COLLATOR.compare(a, b) : COLLATOR.compare(b, a)
    ));
  }

  const decorated = symbols.map((symbol) => ({
    symbol,
    key: col.getSortKey(quotes[symbol], symbol),
  }));

  decorated.sort((a, b) => {
    const aMissing = a.key === null || a.key === undefined || Number.isNaN(a.key);
    const bMissing = b.key === null || b.key === undefined || Number.isNaN(b.key);
    if (aMissing && bMissing) return COLLATOR.compare(a.symbol, b.symbol);
    if (aMissing) return 1;
    if (bMissing) return -1;
    if (a.key !== b.key) {
      return direction === 'asc' ? a.key - b.key : b.key - a.key;
    }
    return COLLATOR.compare(a.symbol, b.symbol);
  });

  return decorated.map((d) => d.symbol);
}

export function filterAndSortSymbols({
  symbols,
  quotes,
  reference,
  filters,
  searchText,
  companyNames = {},
  pinnedSet,
  sort,
}) {
  const terms = parseSearchTerms(searchText);
  const filtered = symbols.filter((symbol) => {
    const quote = quotes[symbol] || null;
    if (!matchesSearchTerms(symbol, companyNames[symbol] ?? quote?.name, terms)) return false;
    return matchesAllFilters({
      symbol,
      quote,
      reference,
      filters,
      pinnedSet,
      companyName: companyNames[symbol],
    });
  });
  return sortSymbols(filtered, quotes, sort);
}

// --- Stat Trends Sorting & Filtering ---

const TREND_RANK = { up: 3, sideways: 2, down: 1 };

export function createEmptyStatFilters() {
  return {
    query: '',
    category: 'all', // 'all' | 'since' | 'spread' | 'breadth' | 'risk'
    trend: 'all',    // 'all' | 'up' | 'down' | 'sideways'
    tone: 'all',     // 'all' | 'green' | 'red' | 'neutral'
    nowMin: '',
    nowMax: '',
    startMin: '',
    startMax: '',
    dayColumn: '',   // optional specific YYYY-MM-DD column filter
    dayMin: '',
    dayMax: '',
  };
}

export function filterAndSortStatRows(rows, filters, sort) {
  const f = filters || createEmptyStatFilters();
  const q = (f.query || '').trim().toLowerCase();
  const nowMin = parseBound(f.nowMin);
  const nowMax = parseBound(f.nowMax);
  const startMin = parseBound(f.startMin);
  const startMax = parseBound(f.startMax);
  const dayMin = parseBound(f.dayMin);
  const dayMax = parseBound(f.dayMax);

  const filtered = rows.filter((row) => {
    if (q && !row.label.toLowerCase().includes(q) && !(row.help || '').toLowerCase().includes(q)) {
      return false;
    }
    if (f.category && f.category !== 'all' && row.category !== f.category) return false;
    if (f.trend && f.trend !== 'all' && row.trend !== f.trend) return false;
    if (f.tone && f.tone !== 'all') {
      const cv = row.nowColorValue;
      const rowTone = cv === null ? 'neutral' : (cv >= 0 ? 'green' : 'red');
      if (rowTone !== f.tone) return false;
    }
    if (nowMin !== null && (row.nowValue === null || row.nowValue < nowMin)) return false;
    if (nowMax !== null && (row.nowValue === null || row.nowValue > nowMax)) return false;
    if (startMin !== null && (row.startValue === null || row.startValue < startMin)) return false;
    if (startMax !== null && (row.startValue === null || row.startValue > startMax)) return false;
    if (f.dayColumn && (dayMin !== null || dayMax !== null)) {
      const dv = row.dayValues?.[f.dayColumn] ?? null;
      if (dv === null) return false;
      if (dayMin !== null && dv < dayMin) return false;
      if (dayMax !== null && dv > dayMax) return false;
    }
    return true;
  });

  if (!sort || !sort.columnId) return filtered;

  const { columnId, direction = 'desc' } = sort;
  const getKey = (row) => {
    if (columnId === 'stat') return row.label;
    if (columnId === 'trend') return row.trend ? TREND_RANK[row.trend] : null;
    if (columnId === 'start') return row.startValue;
    if (columnId === 'now') return row.nowValue;
    if (columnId.startsWith('day:')) return row.dayValues?.[columnId.slice(4)] ?? null;
    return null;
  };

  return [...filtered].sort((a, b) => {
    if (columnId === 'stat') {
      return direction === 'asc'
        ? COLLATOR.compare(a.label, b.label)
        : COLLATOR.compare(b.label, a.label);
    }
    const ka = getKey(a);
    const kb = getKey(b);
    const aMissing = ka === null || ka === undefined;
    const bMissing = kb === null || kb === undefined;
    if (aMissing && bMissing) return COLLATOR.compare(a.label, b.label);
    if (aMissing) return 1;
    if (bMissing) return -1;
    if (ka !== kb) return direction === 'asc' ? ka - kb : kb - ka;
    return COLLATOR.compare(a.label, b.label);
  });
}

export { formatMarketStatValue, marketStatColorValue };
