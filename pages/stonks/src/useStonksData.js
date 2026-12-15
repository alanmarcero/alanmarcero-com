import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ALL_UNIVERSE_SYMBOLS } from './domain/universe';
import { MARKET_STATE, getDaySchedule } from './domain/schedule';
import { enrichQuote } from './domain/metrics';

const CUSTOM_METRICS_KEY = 'stonks-custom-metrics-v1';
const UNIVERSE_SET = new Set(ALL_UNIVERSE_SYMBOLS);

function loadStoredCustomMetrics() {
  try {
    const raw = window.localStorage.getItem(CUSTOM_METRICS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStoredCustomMetrics(data) {
  try {
    window.localStorage.setItem(CUSTOM_METRICS_KEY, JSON.stringify(data));
  } catch {
    // ignore quota / private-mode errors
  }
}

async function fetchJson(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/**
 * Loads static historical metrics/history snapshots from /stonks-data/ and live quotes
 * from /api/stonks/quotes, gracefully falling back to /stonks-data/quotes-snapshot.json
 * if the live API is momentarily unreachable.
 */
export function useStonksData(extraSymbols = []) {
  const [rawQuotes, setRawQuotes] = useState({});
  const [metricsBySymbol, setMetricsBySymbol] = useState(() => loadStoredCustomMetrics());
  const [caps, setCaps] = useState({});
  const [etfSet, setEtfSet] = useState(() => new Set());
  const [names, setNames] = useState({});
  const [statReferences, setStatReferences] = useState({});
  const [statHistory, setStatHistory] = useState({});
  const [yahooMarketState, setYahooMarketState] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const [metricsGeneratedAt, setMetricsGeneratedAt] = useState(null);
  const [nowTick, setNowTick] = useState(() => new Date());

  const customSymbols = useMemo(
    () => [...new Set(extraSymbols.map((s) => s.toUpperCase()).filter((s) => !UNIVERSE_SET.has(s)))].sort(),
    [extraSymbols],
  );
  const customKey = customSymbols.join(',');
  const mountedRef = useRef(true);

  const applyQuotePayload = useCallback((payload, liveFlag) => {
    if (!payload || !payload.quotes) return;
    setRawQuotes((prev) => ({ ...prev, ...payload.quotes }));
    if (payload.marketState) setYahooMarketState(payload.marketState);
    if (Array.isArray(payload.etfSymbols) && payload.etfSymbols.length > 0) {
      setEtfSet((prev) => {
        const next = new Set(prev);
        for (const s of payload.etfSymbols) next.add(s);
        return next;
      });
    }
    setNames((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const [sym, q] of Object.entries(payload.quotes)) {
        if (q?.name && next[sym] !== q.name) {
          next[sym] = q.name;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    setCaps((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const [sym, q] of Object.entries(payload.quotes)) {
        if (q?.marketCap > 0 && next[sym] !== q.marketCap) {
          next[sym] = q.marketCap;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    if (payload.fetchedAt) setLastUpdatedAt(new Date(payload.fetchedAt));
    setIsLive(liveFlag);
  }, []);

  const fetchLive = useCallback(async ({ signal } = {}) => {
    setIsRefreshing(true);
    try {
      const qs = customKey ? `?extra=${encodeURIComponent(customKey)}` : '';
      const payload = await fetchJson(`/api/stonks/quotes${qs}`, signal);
      if (!mountedRef.current) return false;
      applyQuotePayload(payload, true);
      setError(null);
      return true;
    } catch (err) {
      if (err?.name === 'AbortError' || !mountedRef.current) return false;
      setError('Live quotes paused — showing latest snapshot');
      return false;
    } finally {
      if (mountedRef.current) setIsRefreshing(false);
    }
  }, [applyQuotePayload, customKey]);

  // Initial load: metrics + stat history + snapshot baseline + live quotes in parallel
  useEffect(() => {
    mountedRef.current = true;
    const controller = new AbortController();

    async function bootstrap() {
      const [metricsRes, historyRes, snapshotRes] = await Promise.allSettled([
        fetchJson('/stonks-data/metrics.json', controller.signal),
        fetchJson('/stonks-data/stat-history.json', controller.signal),
        fetchJson('/stonks-data/quotes-snapshot.json', controller.signal),
      ]);

      if (!mountedRef.current) return;

      if (metricsRes.status === 'fulfilled' && metricsRes.value) {
        const m = metricsRes.value;
        // Fresh S3 universe metrics override any older localStorage custom entries for the same symbol
        setMetricsBySymbol((prev) => ({ ...prev, ...(m.metrics || {}) }));
        if (m.caps) setCaps((prev) => ({ ...m.caps, ...prev }));
        if (Array.isArray(m.etfSymbols)) {
          setEtfSet((prev) => {
            const next = new Set(prev);
            for (const s of m.etfSymbols) next.add(s);
            return next;
          });
        }
        if (m.names) setNames((prev) => ({ ...m.names, ...prev }));
        if (m.statReferences) setStatReferences(m.statReferences);
        if (m.generatedAt) setMetricsGeneratedAt(new Date(m.generatedAt));
      }

      if (historyRes.status === 'fulfilled' && historyRes.value?.days) {
        setStatHistory(historyRes.value.days);
      }

      let hadSnapshot = false;
      if (snapshotRes.status === 'fulfilled' && snapshotRes.value?.quotes) {
        hadSnapshot = true;
        applyQuotePayload(snapshotRes.value, false);
      }

      setIsLoading(false);

      const liveOk = await fetchLive({ signal: controller.signal });
      if (!liveOk && !hadSnapshot && mountedRef.current) {
        setError('Unable to reach market data right now. Tap refresh to retry.');
      }
    }

    bootstrap();

    return () => {
      mountedRef.current = false;
      controller.abort();
    };
  }, [applyQuotePayload, fetchLive]);

  // Periodic polling + clock tick for countdown & D-Since-High
  useEffect(() => {
    const tickId = window.setInterval(() => {
      setNowTick(new Date());
    }, 30_000);

    const pollId = window.setInterval(() => {
      if (document.hidden) return;
      const state = getDaySchedule(new Date()).state;
      // Poll every 60s during open/extended sessions; skip every other cycle when closed
      if (state === MARKET_STATE.CLOSED && Math.floor(Date.now() / 60_000) % 3 !== 0) return;
      fetchLive();
    }, 60_000);

    const onVisibility = () => {
      if (!document.hidden) {
        setNowTick(new Date());
        fetchLive();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(tickId);
      window.clearInterval(pollId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fetchLive]);

  const lookupSymbol = useCallback(async (symbolInput) => {
    const sym = (symbolInput || '').trim().toUpperCase();
    if (!sym) return { ok: false, error: 'Enter a symbol' };
    try {
      const payload = await fetchJson(`/api/stonks/lookup?symbol=${encodeURIComponent(sym)}`);
      if (!payload?.quote) return { ok: false, error: `${sym} isn't a valid symbol` };
      setRawQuotes((prev) => ({ ...prev, [payload.symbol]: payload.quote }));
      if (payload.quote.name) {
        setNames((prev) => ({ ...prev, [payload.symbol]: payload.quote.name }));
      }
      if (payload.quote.marketCap > 0) {
        setCaps((prev) => ({ ...prev, [payload.symbol]: payload.quote.marketCap }));
      }
      if (payload.quote.quoteType === 'ETF') {
        setEtfSet((prev) => new Set([...prev, payload.symbol]));
      }
      if (payload.metrics) {
        setMetricsBySymbol((prev) => {
          const next = { ...prev, [payload.symbol]: payload.metrics };
          const stored = loadStoredCustomMetrics();
          stored[payload.symbol] = payload.metrics;
          saveStoredCustomMetrics(stored);
          return next;
        });
      }
      return { ok: true, symbol: payload.symbol };
    } catch {
      return { ok: false, error: `${sym} isn't a valid symbol` };
    }
  }, []);

  // Build enriched quotes dictionary once per data/clock change
  const quotes = useMemo(() => {
    const enriched = {};
    for (const [sym, raw] of Object.entries(rawQuotes)) {
      const q = enrichQuote(raw, metricsBySymbol[sym], {
        cap: caps[sym],
        isEtf: etfSet.has(sym),
        name: names[sym],
        now: nowTick,
      });
      if (q) enriched[sym] = q;
    }
    return enriched;
  }, [rawQuotes, metricsBySymbol, caps, etfSet, names, nowTick]);

  return {
    quotes,
    metricsBySymbol,
    caps,
    names,
    statReferences,
    statHistory,
    yahooMarketState,
    now: nowTick,
    isLoading,
    isRefreshing,
    isLive,
    error,
    lastUpdatedAt,
    metricsGeneratedAt,
    refreshNow: fetchLive,
    lookupSymbol,
  };
}
