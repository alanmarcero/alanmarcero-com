import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ALL_SOURCE_IDS,
  DEFAULT_HIGHLIGHTED_SYMBOLS,
  DEFAULT_SOURCE_IDS,
  SOURCE_BY_ID,
  toggleSymbolInList,
} from './domain/universe';
import { COLUMN_BY_ID, MOVING_AVERAGE_CHIP_IDS, PAGE_BY_ID } from './domain/columns';
import { createEmptyFilters, createEmptyStatFilters } from './domain/filterSort';

const UI_STATE_KEY = 'stonks-ui-state-v1';
const MEMBERSHIP_KEY = 'stonks-list-membership-v1';

function defaultUIState() {
  return {
    page: 'performance',
    activeSources: [...DEFAULT_SOURCE_IDS],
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
  const hasAny = ['p', 'v', 's', 'sort', 'q', 'f'].some((k) => params.has(k));
  if (!hasAny) return null;

  const patch = {};
  const p = params.get('p');
  if (p && PAGE_BY_ID[p]) patch.page = p;

  const v = params.get('v');
  if (v === 'cards' || v === 'table') patch.viewMode = v;

  const s = params.get('s');
  if (s !== null) {
    if (s === 'ALL') {
      patch.activeSources = [...ALL_SOURCE_IDS];
    } else if (s === '') {
      patch.activeSources = [];
    } else {
      const ids = s.split(',').filter((id) => Boolean(SOURCE_BY_ID[id]));
      if (ids.length > 0) patch.activeSources = [...new Set(ids)];
    }
  }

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
          ...parsed,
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
      const validSources = Array.isArray(saved.activeSources)
        ? saved.activeSources.filter((id) => Boolean(SOURCE_BY_ID[id]))
        : fallback.activeSources;
      state = {
        ...fallback,
        page: PAGE_BY_ID[saved.page] ? saved.page : fallback.page,
        activeSources: validSources,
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
          ...(saved.filters || {}),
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
      ...(urlPatch.activeSources ? { activeSources: urlPatch.activeSources } : {}),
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

function loadMembership() {
  try {
    const raw = window.localStorage.getItem(MEMBERSHIP_KEY);
    if (!raw) return { added: {}, removed: {} };
    const parsed = JSON.parse(raw);
    return {
      added: parsed?.added || {},
      removed: parsed?.removed || {},
    };
  } catch {
    return { added: {}, removed: {} };
  }
}

export function useStonksState() {
  const [ui, setUi] = useState(loadUIState);
  const [membership, setMembership] = useState(loadMembership);
  const [searchText, setSearchText] = useState(loadInitialSearchText);
  const [preSoloSources, setPreSoloSources] = useState(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(UI_STATE_KEY, JSON.stringify(ui));
    } catch {
      // ignore storage failure
    }
  }, [ui]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MEMBERSHIP_KEY, JSON.stringify(membership));
    } catch {
      // ignore storage failure
    }
  }, [membership]);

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

  // Sources
  const toggleSource = useCallback((sourceId) => {
    setPreSoloSources(null);
    setUi((prev) => {
      const exists = prev.activeSources.includes(sourceId);
      return {
        ...prev,
        activeSources: exists
          ? prev.activeSources.filter((id) => id !== sourceId)
          : [...prev.activeSources, sourceId],
      };
    });
  }, []);

  const soloSource = useCallback((sourceId) => {
    setUi((prev) => {
      if (prev.activeSources.length === 1 && prev.activeSources[0] === sourceId && preSoloSources) {
        const restored = preSoloSources;
        setPreSoloSources(null);
        return { ...prev, activeSources: restored };
      }
      setPreSoloSources(prev.activeSources);
      return { ...prev, activeSources: [sourceId] };
    });
  }, [preSoloSources]);

  const enableSource = useCallback((sourceId) => {
    if (!SOURCE_BY_ID[sourceId]) return;
    setPreSoloSources(null);
    setUi((prev) => (
      prev.activeSources.includes(sourceId)
        ? prev
        : { ...prev, activeSources: [...prev.activeSources, sourceId] }
    ));
  }, []);

  const restorePreSoloSources = useCallback(() => {
    if (!preSoloSources) return;
    const restored = preSoloSources;
    setPreSoloSources(null);
    setUi((prev) => ({ ...prev, activeSources: restored }));
  }, [preSoloSources]);

  const toggleSourceGroup = useCallback((groupIds) => {
    setPreSoloSources(null);
    setUi((prev) => {
      const current = new Set(prev.activeSources);
      const allOn = groupIds.every((id) => current.has(id));
      if (allOn) {
        for (const id of groupIds) current.delete(id);
      } else {
        for (const id of groupIds) current.add(id);
      }
      return { ...prev, activeSources: [...current] };
    });
  }, []);

  const selectAllSources = useCallback(() => {
    setPreSoloSources(null);
    setUi((prev) => ({ ...prev, activeSources: [...ALL_SOURCE_IDS] }));
  }, []);

  const clearAllSources = useCallback(() => {
    setPreSoloSources(null);
    setUi((prev) => ({ ...prev, activeSources: [] }));
  }, []);

  const resetDefaultSources = useCallback(() => {
    setPreSoloSources(null);
    setUi((prev) => ({ ...prev, activeSources: [...DEFAULT_SOURCE_IDS] }));
  }, []);

  // Preset Filters
  const toggleTypeFilter = useCallback((type) => {
    setUi((prev) => {
      const types = prev.filters.types || [];
      const next = types.includes(type) ? types.filter((t) => t !== type) : [...types, type];
      return { ...prev, filters: { ...prev.filters, types: next } };
    });
  }, []);

  const setCapFloor = useCallback((billions) => {
    setUi((prev) => ({
      ...prev,
      filters: {
        ...prev.filters,
        capFloor: prev.filters.capFloor === billions ? null : billions,
      },
    }));
  }, []);

  const setPeBand = useCallback((band) => {
    setUi((prev) => ({
      ...prev,
      filters: {
        ...prev.filters,
        peBand: prev.filters.peBand === band ? null : band,
      },
    }));
  }, []);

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

  // Per-column filters (works for ALL 26 columns)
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
        nextFilters.types = [];
      } else if (columnId === 'marketCap') {
        nextFilters.capFloor = null;
      } else if (columnId === 'forwardPE') {
        nextFilters.peBand = null;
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
    } else if (chip.kind === 'type') {
      toggleTypeFilter(chip.value);
    } else if (chip.kind === 'capFloor') {
      setUi((prev) => ({ ...prev, filters: { ...prev.filters, capFloor: null } }));
    } else if (chip.kind === 'peBand') {
      setUi((prev) => ({ ...prev, filters: { ...prev.filters, peBand: null } }));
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
  }, [clearColumnFilter, togglePinnedOnly, toggleTypeFilter]);

  const clearAllFilters = useCallback(() => {
    setUi((prev) => ({ ...prev, filters: createEmptyFilters() }));
  }, []);

  const applyQuickScreen = useCallback((screenId) => {
    const empty = createEmptyFilters();
    let next = empty;
    if (screenId === 'pinned') {
      next = { ...empty, pinnedOnly: true };
    } else if (screenId === 'largeCapLeaders') {
      next = { ...empty, capFloor: 100, spyStates: { ytd: 'green' }, maStates: { sma200: 'green' } };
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

  // List membership overlay
  const toggleListMembership = useCallback((symbol, sourceId) => {
    setMembership((prev) => toggleSymbolInList(prev, symbol, sourceId));
  }, []);

  const resetView = useCallback(() => {
    setPreSoloSources(null);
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

    const isDefaultSources = ui.activeSources.length === DEFAULT_SOURCE_IDS.length
      && DEFAULT_SOURCE_IDS.every((id) => ui.activeSources.includes(id));
    if (!isDefaultSources) {
      if (ui.activeSources.length === ALL_SOURCE_IDS.length) {
        params.set('s', 'ALL');
      } else {
        params.set('s', ui.activeSources.join(','));
      }
    }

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
    if (ui.filters.types?.length) compactFilters.types = ui.filters.types;
    if (ui.filters.capFloor) compactFilters.capFloor = ui.filters.capFloor;
    if (ui.filters.peBand) compactFilters.peBand = ui.filters.peBand;
    if (Object.keys(ui.filters.maStates || {}).length) compactFilters.maStates = ui.filters.maStates;
    if (Object.keys(ui.filters.spyStates || {}).length) compactFilters.spyStates = ui.filters.spyStates;
    if (Object.keys(ui.filters.columns || {}).length) compactFilters.columns = ui.filters.columns;
    if (Object.keys(compactFilters).length) params.set('f', JSON.stringify(compactFilters));

    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  }, [ui, searchText]);

  const customAddedSymbols = useMemo(() => Object.keys(membership.added || {}), [membership.added]);

  return {
    page: ui.page,
    activeSources: ui.activeSources,
    preSoloCount: preSoloSources ? preSoloSources.length : 0,
    sorts: ui.sorts,
    filters: ui.filters,
    statFilters: ui.statFilters,
    viewMode: ui.viewMode,
    pinnedSymbols,
    pinnedSet,
    membership,
    customAddedSymbols,
    searchText,
    setSearchText,
    setPage,
    setViewMode,
    selectSort,
    clearStatSort,
    toggleSource,
    enableSource,
    soloSource,
    restorePreSoloSources,
    toggleSourceGroup,
    selectAllSources,
    clearAllSources,
    resetDefaultSources,
    toggleTypeFilter,
    setCapFloor,
    setPeBand,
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
    toggleListMembership,
    resetView,
    buildShareUrl,
  };
}
