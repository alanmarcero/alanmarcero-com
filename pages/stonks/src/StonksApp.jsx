import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './StonksApp.css';
import { BENCHMARK_SYMBOL, WATCHLIST_SYMBOLS } from './domain/universe';
import { APP_PAGES, PAGE_BY_ID } from './domain/columns';
import { computeMarketStats } from './domain/metrics';
import {
  describeActiveFilters,
  filterAndSortSymbols,
} from './domain/filterSort';
import { useStonksData } from './useStonksData';
import { useStonksState } from './useStonksState';
import HeaderBar from './components/HeaderBar';
import Toolbar from './components/Toolbar';
import TickerTable from './components/TickerTable';
import TickerCards from './components/TickerCards';
import FiltersSheet from './components/FiltersSheet';
import ColumnFilterSheet from './components/ColumnFilterSheet';
import SortSheet from './components/SortSheet';
import TickerDetailSheet from './components/TickerDetailSheet';
import StatTrendsView from './components/StatTrendsView';

export default function StonksApp() {
  const state = useStonksState();
  const data = useStonksData();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [columnFilterId, setColumnFilterId] = useState(null);
  const [detailSymbol, setDetailSymbol] = useState(null);
  const searchInputRef = useRef(null);
  const tableScrollRef = useRef(null);
  const statScrollRef = useRef(null);

  const currentPageObj = PAGE_BY_ID[state.page] || APP_PAGES[0];
  const currentSort = state.sorts[state.page] || currentPageObj.defaultSort;

  const benchmarkQuote = data.quotes[BENCHMARK_SYMBOL] || null;

  const displayedSymbols = useMemo(() => {
    if (!currentPageObj.showsTickerTable) return [];
    return filterAndSortSymbols({
      symbols: WATCHLIST_SYMBOLS,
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
    data.quotes,
    benchmarkQuote,
    state.filters,
    state.searchText,
    data.names,
    state.pinnedSet,
    currentSort,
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

  const handleSearchSubmit = () => {
    if (displayedSymbols.length === 1) {
      setDetailSymbol(displayedSymbols[0]);
    }
  };

  const anySheetOpen = filtersOpen || sortOpen || Boolean(columnFilterId) || Boolean(detailSymbol);
  const viewportLocked = !currentPageObj.showsTickerTable || state.viewMode === 'table';

  // Desktop keyboard shortcuts (1/2/3 views, / search, F/O/V controls, R refresh)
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
              activeFilterChips={activeFilterChips}
              sort={currentSort}
              viewMode={state.viewMode}
              shownCount={displayedSymbols.length}
              totalCount={WATCHLIST_SYMBOLS.length}
              onOpenFilters={() => setFiltersOpen(true)}
              onOpenSort={() => setSortOpen(true)}
              onToggleViewMode={() => state.setViewMode(state.viewMode === 'table' ? 'cards' : 'table')}
              onRemoveChip={state.removeActiveChip}
              onClearAllFilters={state.clearAllFilters}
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
          Yahoo · {Object.keys(data.quotes).length} quotes
        </span>
        <div className="st-footer__right">
          <button type="button" className="st-footer__btn" onClick={state.resetView}>
            Reset View
          </button>
          <a href="/" className="st-footer__link">alanmarcero.com</a>
        </div>
      </footer>

      <FiltersSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={state.filters}
        activeChipCount={activeFilterChips.length}
        shownCount={displayedSymbols.length}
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
        sourceSymbols={WATCHLIST_SYMBOLS}
        quotes={data.quotes}
        matchedCount={displayedSymbols.length}
        totalCount={WATCHLIST_SYMBOLS.length}
        onChangeRule={state.setColumnFilter}
        onClearColumnAll={state.clearColumnAll}
        onTogglePinnedOnly={state.togglePinnedOnly}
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
        onTogglePin={state.togglePin}
        onShowOnly={(sym) => state.setSearchText(`${sym},`)}
        onSelectSymbol={(sym) => setDetailSymbol(sym)}
        onFilterMetric={handleFilterMetricFromDetail}
        onClose={() => setDetailSymbol(null)}
      />
    </div>
  );
}
