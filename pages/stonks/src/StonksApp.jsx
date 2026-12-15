import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './StonksApp.css';
import {
  ALL_UNIVERSE_SYMBOLS,
  BENCHMARK_SYMBOL,
  SOURCE_BY_ID,
  listsContainingSymbol,
  symbolsForSources,
} from './domain/universe';
import { APP_PAGES, PAGE_BY_ID } from './domain/columns';
import { computeMarketStats } from './domain/metrics';
import {
  describeActiveFilters,
  filterAndSortSymbols,
  matchesSearchTerms,
  parseSearchTerms,
} from './domain/filterSort';
import { useStonksData } from './useStonksData';
import { useStonksState } from './useStonksState';
import HeaderBar from './components/HeaderBar';
import Toolbar from './components/Toolbar';
import TickerTable from './components/TickerTable';
import TickerCards from './components/TickerCards';
import SourcesSheet from './components/SourcesSheet';
import FiltersSheet from './components/FiltersSheet';
import ColumnFilterSheet from './components/ColumnFilterSheet';
import SortSheet from './components/SortSheet';
import TickerDetailSheet from './components/TickerDetailSheet';
import StatTrendsView from './components/StatTrendsView';

export default function StonksApp() {
  const state = useStonksState();
  const data = useStonksData(state.customAddedSymbols);

  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [columnFilterId, setColumnFilterId] = useState(null);
  const [detailSymbol, setDetailSymbol] = useState(null);
  const searchInputRef = useRef(null);
  const tableScrollRef = useRef(null);
  const statScrollRef = useRef(null);

  const currentPageObj = PAGE_BY_ID[state.page] || APP_PAGES[0];
  const currentSort = state.sorts[state.page] || currentPageObj.defaultSort;

  const sourceSymbols = useMemo(
    () => symbolsForSources(state.activeSources, state.membership),
    [state.activeSources, state.membership],
  );

  const benchmarkQuote = data.quotes[BENCHMARK_SYMBOL] || null;

  const displayedSymbols = useMemo(() => {
    if (!currentPageObj.showsTickerTable) return [];
    return filterAndSortSymbols({
      symbols: sourceSymbols,
      quotes: data.quotes,
      reference: benchmarkQuote,
      filters: state.filters,
      searchText: state.searchText,
      companyNames: data.names,
      pinnedSet: state.pinnedSet,
      sort: currentSort,
    });
  }, [
    currentPageObj.showsTickerTable,
    sourceSymbols,
    data.quotes,
    benchmarkQuote,
    state.filters,
    state.searchText,
    data.names,
    state.pinnedSet,
    currentSort,
  ]);

  const parsedSearchTerms = useMemo(() => parseSearchTerms(state.searchText), [state.searchText]);
  const singleSearchSymbol = parsedSearchTerms.length === 1 ? parsedSearchTerms[0].text : '';

  // Cross-list fallback when a search yields 0 results in active sources (e.g. typing NVDA with default lists)
  const crossListFallback = useMemo(() => {
    if (!currentPageObj.showsTickerTable || displayedSymbols.length > 0 || parsedSearchTerms.length === 0) {
      return { matches: [], suggestedSourceId: null };
    }
    const activeSymSet = new Set(sourceSymbols);
    const activeSourceSet = new Set(state.activeSources);
    const allKnown = [...new Set([...ALL_UNIVERSE_SYMBOLS, ...state.customAddedSymbols])];
    const matches = [];
    const sourceHits = new Map();

    for (const sym of allKnown) {
      if (activeSymSet.has(sym) || sym.startsWith('^')) continue;
      const name = data.names[sym] ?? data.quotes[sym]?.name;
      if (!matchesSearchTerms(sym, name, parsedSearchTerms)) continue;
      const srcIds = listsContainingSymbol(sym, state.membership);
      const sourceNames = srcIds.map((id) => SOURCE_BY_ID[id]?.name).filter(Boolean);
      matches.push({ symbol: sym, sourceIds: srcIds, sourceNames });
      for (const id of srcIds) {
        if (!activeSourceSet.has(id)) {
          sourceHits.set(id, (sourceHits.get(id) || 0) + 1);
        }
      }
    }

    let suggestedSourceId = null;
    let bestHits = 0;
    for (const [id, hits] of sourceHits.entries()) {
      if (hits > bestHits) {
        bestHits = hits;
        suggestedSourceId = id;
      }
    }
    return { matches, suggestedSourceId };
  }, [
    currentPageObj.showsTickerTable,
    displayedSymbols.length,
    parsedSearchTerms,
    sourceSymbols,
    state.activeSources,
    state.customAddedSymbols,
    state.membership,
    data.names,
    data.quotes,
  ]);

  const activeFilterChips = useMemo(
    () => describeActiveFilters(state.filters),
    [state.filters],
  );

  const marketStats = useMemo(
    () => computeMarketStats({
      quotes: data.quotes,
      metricsBySymbol: data.metricsBySymbol,
      statReferences: data.statReferences,
      caps: data.caps,
      now: data.now,
    }),
    [data.quotes, data.metricsBySymbol, data.statReferences, data.caps, data.now],
  );

  const scrollColumnIntoView = useCallback((colId) => {
    if (!colId || colId === 'ticker') return;
    window.requestAnimationFrame(() => {
      const scroller = tableScrollRef.current;
      if (!scroller) return;
      const th = scroller.querySelector(`th[data-col-id="${colId}"]`);
      if (!th) return;
      const symTh = scroller.querySelector('th.st-th--symbol');
      const stickyW = symTh ? symTh.offsetWidth : 102;
      const colLeft = th.offsetLeft;
      const colRight = colLeft + th.offsetWidth;
      const viewLeft = scroller.scrollLeft + stickyW;
      const viewRight = scroller.scrollLeft + scroller.clientWidth;
      if (colLeft < viewLeft || colRight > viewRight) {
        const targetLeft = Math.max(0, colLeft - stickyW - 8);
        if (typeof scroller.scrollTo === 'function') {
          scroller.scrollTo({ left: targetLeft, behavior: 'smooth' });
        } else {
          scroller.scrollLeft = targetLeft;
        }
      }
    });
  }, []);

  const handleTabClick = (pageId) => {
    if (pageId === state.page) {
      const scroller = pageId === 'statTrends' ? statScrollRef.current : tableScrollRef.current;
      if (scroller) {
        if (typeof scroller.scrollTo === 'function') scroller.scrollTo({ top: 0, behavior: 'smooth' });
        else scroller.scrollTop = 0;
      } else if (typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    state.setPage(pageId);
  };

  const handleSearchSubmit = (symCandidate) => {
    if (displayedSymbols.length === 1) {
      setDetailSymbol(displayedSymbols[0]);
    } else if (crossListFallback.matches.length === 1) {
      setDetailSymbol(crossListFallback.matches[0].symbol);
    } else if (symCandidate) {
      setDetailSymbol(symCandidate);
    }
  };

  const anySheetOpen = sourcesOpen || filtersOpen || sortOpen || Boolean(columnFilterId) || Boolean(detailSymbol);
  const viewportLocked = !currentPageObj.showsTickerTable || state.viewMode === 'table';

  // Desktop keyboard shortcuts (1/2/3 views, / search, S/F/O/V controls, R refresh)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (anySheetOpen) return;

      const tag = e.target?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        if (currentPageObj.showsTickerTable && searchInputRef.current) {
          e.preventDefault();
          searchInputRef.current.focus();
          searchInputRef.current.select();
        }
        return;
      }

      if (inInput) {
        if (e.key === 'Escape') {
          e.target.blur();
        }
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key.toLowerCase();
      if (e.key === '/' && currentPageObj.showsTickerTable && searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current.focus();
      } else if (e.key === '1') {
        state.setPage('performance');
      } else if (e.key === '2') {
        state.setPage('movingAverages');
      } else if (e.key === '3') {
        state.setPage('statTrends');
      } else if (k === 's' && currentPageObj.showsTickerTable) {
        e.preventDefault();
        setSourcesOpen(true);
      } else if (k === 'f' && currentPageObj.showsTickerTable) {
        e.preventDefault();
        setFiltersOpen(true);
      } else if (k === 'o' && currentPageObj.showsTickerTable) {
        e.preventDefault();
        setSortOpen(true);
      } else if (k === 'v' && currentPageObj.showsTickerTable) {
        e.preventDefault();
        state.setViewMode(state.viewMode === 'table' ? 'cards' : 'table');
      } else if (k === 'r') {
        data.refreshNow();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anySheetOpen, currentPageObj.showsTickerTable, data, state]);

  const handleOpenColumnFilterFromSheet = (colId) => {
    setFiltersOpen(false);
    setColumnFilterId(colId);
  };

  const handleFilterMetricFromDetail = (colId) => {
    setDetailSymbol(null);
    setColumnFilterId(colId);
  };

  const emptyStateProps = {
    activeSourceCount: state.activeSources.length,
    searchText: state.searchText,
    singleSearchSymbol,
    otherListMatches: crossListFallback.matches,
    suggestedSourceId: crossListFallback.suggestedSourceId,
    onEnableSource: state.enableSource,
    onSelectAllSources: state.selectAllSources,
    onResetDefaultSources: state.resetDefaultSources,
  };

  return (
    <div className={`st-app${viewportLocked ? ' st-app--viewport-lock' : ''}`}>
      <a href="#stonks-main" className="st-skip-link">
        Skip to ticker data
      </a>

      <HeaderBar
        quotes={data.quotes}
        yahooMarketState={data.yahooMarketState}
        now={data.now}
        isLive={data.isLive}
        isRefreshing={data.isRefreshing}
        lastUpdatedAt={data.lastUpdatedAt}
        metricsGeneratedAt={data.metricsGeneratedAt}
        error={data.error}
        onRefresh={() => data.refreshNow()}
        onResetView={state.resetView}
        onSelectSymbol={(sym) => setDetailSymbol(sym)}
        onBuildShareUrl={state.buildShareUrl}
      />

      <nav className="st-tabs" aria-label="Stonks views">
        {APP_PAGES.map((p) => {
          const active = p.id === state.page;
          return (
            <button
              key={p.id}
              type="button"
              className={`st-tab${active ? ' st-tab--active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => handleTabClick(p.id)}
            >
              <span className="st-tab__full">{p.label}</span>
              <span className="st-tab__short">{p.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <main id="stonks-main" className="st-main">
        {currentPageObj.showsTickerTable ? (
          <>
            <Toolbar
              searchText={state.searchText}
              onSearchChange={state.setSearchText}
              searchInputRef={searchInputRef}
              activeSources={state.activeSources}
              activeSourceCount={state.activeSources.length}
              activeFilterChips={activeFilterChips}
              sort={currentSort}
              viewMode={state.viewMode}
              shownCount={displayedSymbols.length}
              totalSourceCount={sourceSymbols.length}
              knownQuotes={data.quotes}
              onOpenSources={() => setSourcesOpen(true)}
              onOpenFilters={() => setFiltersOpen(true)}
              onOpenSort={() => setSortOpen(true)}
              onToggleViewMode={() => state.setViewMode(state.viewMode === 'table' ? 'cards' : 'table')}
              onRemoveChip={state.removeActiveChip}
              onClearAllFilters={state.clearAllFilters}
              onOpenQuickAdd={(sym) => setDetailSymbol(sym)}
              onSearchSubmit={handleSearchSubmit}
            />

            {state.viewMode === 'table' ? (
              <TickerTable
                pageLabel={currentPageObj.label}
                columns={currentPageObj.columns}
                symbols={displayedSymbols}
                quotes={data.quotes}
                benchmarkQuote={benchmarkQuote}
                pinnedSet={state.pinnedSet}
                companyNames={data.names}
                sort={currentSort}
                filters={state.filters}
                isLoading={data.isLoading}
                scrollRef={tableScrollRef}
                emptyStateProps={emptyStateProps}
                onSort={(colId) => state.selectSort(colId, state.page)}
                onOpenColumnFilter={(colId) => setColumnFilterId(colId)}
                onSelectSymbol={(sym) => setDetailSymbol(sym)}
                onClearAll={() => {
                  state.clearAllFilters();
                  state.setSearchText('');
                }}
              />
            ) : (
              <TickerCards
                pageId={state.page}
                symbols={displayedSymbols}
                quotes={data.quotes}
                benchmarkQuote={benchmarkQuote}
                metricColumns={currentPageObj.metricColumns}
                pinnedSet={state.pinnedSet}
                companyNames={data.names}
                sort={currentSort}
                isLoading={data.isLoading}
                emptyStateProps={emptyStateProps}
                onSelectSymbol={(sym) => setDetailSymbol(sym)}
                onTogglePin={state.togglePin}
                onOpenColumnFilter={(colId) => setColumnFilterId(colId)}
                onClearAll={() => {
                  state.clearAllFilters();
                  state.setSearchText('');
                }}
              />
            )}
          </>
        ) : (
          <StatTrendsView
            marketStats={marketStats}
            statHistory={data.statHistory}
            statFilters={state.statFilters}
            statSort={state.sorts.statTrends}
            scrollRef={statScrollRef}
            onSetStatFilter={state.setStatFilter}
            onClearStatFilters={state.clearStatFilters}
            onSortStat={(colId) => state.selectSort(colId, 'statTrends')}
            onClearStatSort={state.clearStatSort}
          />
        )}
      </main>

      <footer className="st-footer">
        <span className="st-footer__left">
          Yahoo Finance · {Object.keys(data.quotes).length} quotes loaded
        </span>
        <div className="st-footer__right">
          <button type="button" className="st-footer__btn" onClick={state.resetView}>
            Reset View
          </button>
          <a href="/" className="st-footer__link">alanmarcero.com</a>
        </div>
      </footer>

      <SourcesSheet
        open={sourcesOpen}
        onClose={() => setSourcesOpen(false)}
        activeSources={state.activeSources}
        preSoloCount={state.preSoloCount}
        totalMatchedSymbols={sourceSymbols.length}
        onToggleSource={state.toggleSource}
        onSoloSource={state.soloSource}
        onRestorePreSolo={state.restorePreSoloSources}
        onToggleGroup={state.toggleSourceGroup}
        onSelectAll={state.selectAllSources}
        onClearAll={state.clearAllSources}
        onResetDefault={state.resetDefaultSources}
      />

      <FiltersSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={state.filters}
        activeChipCount={activeFilterChips.length}
        shownCount={displayedSymbols.length}
        onToggleType={state.toggleTypeFilter}
        onSetCapFloor={state.setCapFloor}
        onSetPeBand={state.setPeBand}
        onTogglePinnedOnly={state.togglePinnedOnly}
        onCycleMa={(id) => state.cycleTriState('maStates', id)}
        onSetAllMa={state.setAllMovingAverageFilters}
        onCycleSpy={(id) => state.cycleTriState('spyStates', id)}
        onApplyQuickScreen={state.applyQuickScreen}
        onOpenColumnFilter={handleOpenColumnFilterFromSheet}
        onClearAll={state.clearAllFilters}
      />

      <ColumnFilterSheet
        columnId={columnFilterId}
        filters={state.filters}
        sort={currentSort}
        sourceSymbols={sourceSymbols}
        quotes={data.quotes}
        matchedCount={displayedSymbols.length}
        totalCount={sourceSymbols.length}
        onChangeRule={state.setColumnFilter}
        onClearColumnAll={state.clearColumnAll}
        onToggleType={state.toggleTypeFilter}
        onTogglePinnedOnly={state.togglePinnedOnly}
        onSetCapFloor={state.setCapFloor}
        onSetPeBand={state.setPeBand}
        onSetMaState={state.setMaState}
        onSetSpyState={state.setSpyState}
        onSortColumn={(colId) => {
          state.selectSort(colId, state.page);
          scrollColumnIntoView(colId);
        }}
        onClose={() => setColumnFilterId(null)}
      />

      <SortSheet
        open={sortOpen}
        onClose={() => setSortOpen(false)}
        pageLabel={currentPageObj.label}
        metricColumns={currentPageObj.metricColumns}
        sort={currentSort}
        onSelectSort={(colId) => {
          state.selectSort(colId, state.page);
          scrollColumnIntoView(colId);
        }}
      />

      <TickerDetailSheet
        symbol={detailSymbol}
        orderedSymbols={displayedSymbols}
        quote={detailSymbol ? data.quotes[detailSymbol] : null}
        benchmarkQuote={benchmarkQuote}
        companyName={detailSymbol ? data.names[detailSymbol] : null}
        isPinned={detailSymbol ? state.pinnedSet.has(detailSymbol) : false}
        membership={state.membership}
        onTogglePin={state.togglePin}
        onShowOnly={(sym) => state.setSearchText(`${sym},`)}
        onToggleList={state.toggleListMembership}
        onLookupSymbol={data.lookupSymbol}
        onSelectSymbol={(sym) => setDetailSymbol(sym)}
        onFilterMetric={handleFilterMetricFromDetail}
        onClose={() => setDetailSymbol(null)}
      />
    </div>
  );
}
