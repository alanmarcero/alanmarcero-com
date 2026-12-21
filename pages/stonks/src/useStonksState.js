import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_HIGHLIGHTED_SYMBOLS } from './domain/universe';
import { COLUMN_BY_ID, MOVING_AVERAGE_CHIP_IDS, PAGE_BY_ID } from './domain/columns';
import { createEmptyFilters, createEmptyStatFilters } from './domain/filterSort';

const UI_STATE_KEY = 'stonks-ui-state-v1';

function defaultUIState() {
  return {
    page: 'performance',
    sorts: {
      performance: { columnId: 'percent', direction: 'desc' },
      movingAverages: { columnId: 'sma20w', direction: 'desc' },
      statTrends: { columnId: null, direction: 'desc' },
    },
    filters: createEmptyFilters(),
    statFilters: createEmptyStatFilters(),
    pinsAdded: [],
    pinsRemoved: [],
    viewMode: 'table',
  };
}

function parseUrlOverrides(fallback) {
  if (typeof window === 'undefined' || !window.location?.search) return null;
  const params = new URLSearchParams(window.location.search);
  const hasAny = ['p', 'v', 'sort', 'q', 'f'].some((k) => params.has(k));
  if (!hasAny) return null;

  const patch = {};
  const p = params.get('p');
  if (p && PAGE_BY_ID[p]) patch.page = p;

  const v = params.get('v');
  if (v === 'cards' || v === 'table') patch.viewMode = v;

  const sortParam = params.get('sort');
  if (sortParam) {
    const [colId, dir] = sortParam.split(':');
    const targetPage = patch.page || fallback.page;
    const validDir = dir === 'asc' || dir === 'desc' ? dir : 'desc';
    if (targetPage === 'statTrends' && colId) {
      patch.sortOverride = { page: targetPage, sort: { columnId: colId, direction: validDir } };
    } else if (colId && COLUMN_BY_ID[colId]) {
      patch.sortOverride = { page: targetPage, sort: { columnId: colId, direction: validDir } };
    }
  }

  const f = params.get('f');
  if (f) {
    try {
      const parsed = JSON.parse(f);
      if (parsed && typeof parsed === 'object') {
        patch.filters = {
          ...createEmptyFilters(),
          pinnedOnly: Boolean(parsed.pinnedOnly),
          maStates: parsed.maStates || {},
          spyStates: parsed.spyStates || {},
          columns: parsed.columns || {},
        };
      }
    } catch {
      // ignore malformed filter param
    }
  }

  const q = params.get('q');
  if (q) patch.searchText = q;

  return patch;
}

function loadInitialSearchText() {
  if (typeof window === 'undefined' || !window.location?.search) return '';
  return new URLSearchParams(window.location.search).get('q') || '';
}

function loadUIState() {
  const fallback = defaultUIState();
  let state = fallback;
  try {
    const raw = window.localStorage.getItem(UI_STATE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      state = {
        ...fallback,
        page: PAGE_BY_ID[saved.page] ? saved.page : fallback.page,
        sorts: {
          performance: saved.sorts?.performance?.columnId && COLUMN_BY_ID[saved.sorts.performance.columnId]
            ? saved.sorts.performance
            : fallback.sorts.performance,
          movingAverages: saved.sorts?.movingAverages?.columnId && COLUMN_BY_ID[saved.sorts.movingAverages.columnId]
            ? saved.sorts.movingAverages
            : fallback.sorts.movingAverages,
          statTrends: saved.sorts?.statTrends || fallback.sorts.statTrends,
        },
        filters: {
          ...createEmptyFilters(),
          pinnedOnly: Boolean(saved.filters?.pinnedOnly),
          maStates: saved.filters?.maStates || {},
          spyStates: saved.filters?.spyStates || {},
          columns: saved.filters?.columns || {},
        },
        statFilters: {
          ...createEmptyStatFilters(),
          ...(saved.statFilters || {}),
        },
        pinsAdded: Array.isArray(saved.pinsAdded) ? saved.pinsAdded : [],
        pinsRemoved: Array.isArray(saved.pinsRemoved) ? saved.pinsRemoved : [],
        viewMode: saved.viewMode === 'cards' ? 'cards' : 'table',
      };
    }
  } catch {
    state = fallback;
  }

  const urlPatch = parseUrlOverrides(fallback);
  if (urlPatch) {
    state = {
      ...state,
      ...(urlPatch.page ? { page: urlPatch.page } : {}),
      ...(urlPatch.viewMode ? { viewMode: urlPatch.viewMode } : {}),
      ...(urlPatch.filters ? { filters: urlPatch.filters } : {}),
      ...(urlPatch.sortOverride
        ? {
          sorts: {
            ...state.sorts,
            [urlPatch.sortOverride.page]: urlPatch.sortOverride.sort,
          },
        }
        : {}),
    };
  }
  return state;
}

export function useStonksState() {
  const [ui, setUi] = useState(loadUIState);
  const [searchText, setSearchText] = useState(loadInitialSearchText);

  useEffect(() => {
    try {
      window.localStorage.setItem(UI_STATE_KEY, JSON.stringify(ui));
    } catch {
      // ignore storage failure
    }
  }, [ui]);

  const pinnedSymbols = useMemo(() => {
    const removed = new Set(ui.pinsRemoved);
    const base = DEFAULT_HIGHLIGHTED_SYMBOLS.filter((s) => !removed.has(s));
    const baseSet = new Set(base);
    const extras = ui.pinsAdded.filter((s) => !baseSet.has(s) && !removed.has(s));
    return [...base, ...extras];
  }, [ui.pinsAdded, ui.pinsRemoved]);

  const pinnedSet = useMemo(() => new Set(pinnedSymbols), [pinnedSymbols]);

  const setPage = useCallback((page) => {
    if (!PAGE_BY_ID[page]) return;
    setUi((prev) => ({ ...prev, page }));
  }, []);

  const setViewMode = useCallback((viewMode) => {
    setUi((prev) => ({ ...prev, viewMode }));
  }, []);

  const selectSort = useCallback((columnId, targetPage) => {
    setUi((prev) => {
      const p = targetPage || prev.page;
      const cur = prev.sorts[p] || { columnId: null, direction: 'desc' };
      const col = COLUMN_BY_ID[columnId];
      const defaultDir = col ? col.defaultDirection : (columnId === 'stat' ? 'asc' : 'desc');
      const nextDir = cur.columnId === columnId
        ? (cur.direction === 'asc' ? 'desc' : 'asc')
        : defaultDir;
      return {
        ...prev,
        sorts: {
          ...prev.sorts,
          [p]: { columnId, direction: nextDir },
        },
      };
    });
  }, []);

  const clearStatSort = useCallback(() => {
    setUi((prev) => ({
      ...prev,
      sorts: {
        ...prev.sorts,
        statTrends: { columnId: null, direction: 'desc' },
      },
    }));
  }, []);

  // Preset Filters
  const togglePinnedOnly = useCallback(() => {
    setUi((prev) => ({
      ...prev,
      filters: { ...prev.filters, pinnedOnly: !prev.filters.pinnedOnly },
    }));
  }, []);

  const cycleTriState = useCallback((bucket, colId) => {
    setUi((prev) => {
      const map = { ...(prev.filters[bucket] || {}) };
      const cur = map[colId];
      if (!cur) map[colId] = 'green';
      else if (cur === 'green') map[colId] = 'red';
      else delete map[colId];
      return { ...prev, filters: { ...prev.filters, [bucket]: map } };
    });
  }, []);

  const setMaState = useCallback((colId, state) => {
    setUi((prev) => {
      const maStates = { ...(prev.filters.maStates || {}) };
      if (state === 'green' || state === 'red') maStates[colId] = state;
      else delete maStates[colId];
      return { ...prev, filters: { ...prev.filters, maStates } };
    });
  }, []);

  const setSpyState = useCallback((colId, state) => {
    setUi((prev) => {
      const spyStates = { ...(prev.filters.spyStates || {}) };
      if (state === 'green' || state === 'red') spyStates[colId] = state;
      else delete spyStates[colId];
      return { ...prev, filters: { ...prev.filters, spyStates } };
    });
  }, []);

  const setAllMovingAverageFilters = useCallback((state) => {
    setUi((prev) => {
      const maStates = {};
      if (state === 'green' || state === 'red') {
        for (const id of MOVING_AVERAGE_CHIP_IDS) maStates[id] = state;
      }
      return { ...prev, filters: { ...prev.filters, maStates } };
    });
  }, []);

  // Per-column filters (works for ALL 25 columns)
  const setColumnFilter = useCallback((columnId, updater) => {
    setUi((prev) => {
      const curRule = prev.filters.columns?.[columnId] || {};
      const nextRule = typeof updater === 'function' ? updater(curRule) : updater;
      const nextCols = { ...(prev.filters.columns || {}) };
      if (!nextRule || (!nextRule.mode && !nextRule.query && nextRule.min === '' && nextRule.max === '')
        || (!nextRule.mode && !nextRule.query && nextRule.min == null && nextRule.max == null)) {
        delete nextCols[columnId];
      } else {
        nextCols[columnId] = nextRule;
      }
      return { ...prev, filters: { ...prev.filters, columns: nextCols } };
    });
  }, []);

  const clearColumnFilter = useCallback((columnId) => {
    setUi((prev) => {
      const nextCols = { ...(prev.filters.columns || {}) };
      delete nextCols[columnId];
      return { ...prev, filters: { ...prev.filters, columns: nextCols } };
    });
  }, []);

  const clearColumnAll = useCallback((columnId) => {
    setUi((prev) => {
      const nextCols = { ...(prev.filters.columns || {}) };
      delete nextCols[columnId];
      const nextFilters = { ...prev.filters, columns: nextCols };
      if (columnId === 'ticker') {
        nextFilters.pinnedOnly = false;
      }
      if (prev.filters.maStates?.[columnId]) {
        const maStates = { ...prev.filters.maStates };
        delete maStates[columnId];
        nextFilters.maStates = maStates;
      }
      if (prev.filters.spyStates?.[columnId]) {
        const spyStates = { ...prev.filters.spyStates };
        delete spyStates[columnId];
        nextFilters.spyStates = spyStates;
      }
      return { ...prev, filters: nextFilters };
    });
  }, []);

  const removeActiveChip = useCallback((chip) => {
    if (chip.kind === 'pinnedOnly') {
      togglePinnedOnly();
    } else if (chip.kind === 'ma') {
      setUi((prev) => {
        const maStates = { ...(prev.filters.maStates || {}) };
        delete maStates[chip.columnId];
        return { ...prev, filters: { ...prev.filters, maStates } };
      });
    } else if (chip.kind === 'spy') {
      setUi((prev) => {
        const spyStates = { ...(prev.filters.spyStates || {}) };
        delete spyStates[chip.columnId];
        return { ...prev, filters: { ...prev.filters, spyStates } };
      });
    } else if (chip.kind === 'column') {
      clearColumnFilter(chip.columnId);
    }
  }, [clearColumnFilter, togglePinnedOnly]);

  const clearAllFilters = useCallback(() => {
    setUi((prev) => ({ ...prev, filters: createEmptyFilters() }));
  }, []);

  const applyQuickScreen = useCallback((screenId) => {
    const empty = createEmptyFilters();
    let next = empty;
    if (screenId === 'pinned') {
      next = { ...empty, pinnedOnly: true };
    } else if (screenId === 'leaders') {
      next = { ...empty, spyStates: { ytd: 'green' }, maStates: { sma200: 'green' } };
    } else if (screenId === 'allMaGreen') {
      const maStates = {};
      for (const id of MOVING_AVERAGE_CHIP_IDS) maStates[id] = 'green';
      next = { ...empty, maStates };
    } else if (screenId === 'nearHigh') {
      next = { ...empty, columns: { high: { mode: 'green' } } };
    } else if (screenId === 'bear') {
      next = { ...empty, columns: { high: { mode: 'bear' } } };
    } else if (screenId === 'freshCross') {
      next = { ...empty, columns: { sma200Days: { mode: 'fresh' } } };
    }
    setUi((prev) => ({ ...prev, filters: next }));
  }, []);

  // Stat Trends filters
  const setStatFilter = useCallback((patch) => {
    setUi((prev) => ({
      ...prev,
      statFilters: { ...prev.statFilters, ...patch },
    }));
  }, []);

  const clearStatFilters = useCallback(() => {
    setUi((prev) => ({ ...prev, statFilters: createEmptyStatFilters() }));
  }, []);

  // Pins
  const togglePin = useCallback((symbol) => {
    const sym = symbol.toUpperCase();
    setUi((prev) => {
      const isDefault = DEFAULT_HIGHLIGHTED_SYMBOLS.includes(sym);
      const removed = new Set(prev.pinsRemoved);
      const added = new Set(prev.pinsAdded);
      const isCurrentlyPinned = (isDefault && !removed.has(sym)) || added.has(sym);

      if (isCurrentlyPinned) {
        added.delete(sym);
        if (isDefault) removed.add(sym);
      } else {
        removed.delete(sym);
        if (!isDefault) added.add(sym);
      }
      return { ...prev, pinsAdded: [...added], pinsRemoved: [...removed] };
    });
  }, []);

  const resetView = useCallback(() => {
    setSearchText('');
    setUi(defaultUIState());
  }, []);

  const buildShareUrl = useCallback(() => {
    const base = typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://alanmarcero.com/stonks';
    const params = new URLSearchParams();
    if (ui.page !== 'performance') params.set('p', ui.page);
    if (ui.viewMode !== 'table') params.set('v', ui.viewMode);

    const activeSort = ui.sorts[ui.page];
    if (activeSort?.columnId) {
      const defSort = defaultUIState().sorts[ui.page];
      if (!defSort || activeSort.columnId !== defSort.columnId || activeSort.direction !== defSort.direction) {
        params.set('sort', `${activeSort.columnId}:${activeSort.direction}`);
      }
    }

    if (searchText.trim()) params.set('q', searchText.trim());

    const compactFilters = {};
    if (ui.filters.pinnedOnly) compactFilters.pinnedOnly = true;
    if (Object.keys(ui.filters.maStates || {}).length) compactFilters.maStates = ui.filters.maStates;
    if (Object.keys(ui.filters.spyStates || {}).length) compactFilters.spyStates = ui.filters.spyStates;
    if (Object.keys(ui.filters.columns || {}).length) compactFilters.columns = ui.filters.columns;
    if (Object.keys(compactFilters).length) params.set('f', JSON.stringify(compactFilters));

    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  }, [ui, searchText]);

  return {
    page: ui.page,
    sorts: ui.sorts,
    filters: ui.filters,
    statFilters: ui.statFilters,
    viewMode: ui.viewMode,
    pinnedSymbols,
    pinnedSet,
    searchText,
    setSearchText,
    setPage,
    setViewMode,
    selectSort,
    clearStatSort,
    togglePinnedOnly,
    cycleTriState,
    setMaState,
    setSpyState,
    setAllMovingAverageFilters,
    setColumnFilter,
    clearColumnFilter,
    clearColumnAll,
    removeActiveChip,
    clearAllFilters,
    applyQuickScreen,
    setStatFilter,
    clearStatFilters,
    togglePin,
    resetView,
    buildShareUrl,
  };
}
