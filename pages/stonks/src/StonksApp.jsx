import { useEffect, useMemo, useRef, useState } from 'react';
import './StonksApp.css';
import {
  BENCHMARK_SYMBOL,
  symbolsForSources,
} from './domain/universe';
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

  const anySheetOpen = sourcesOpen || filtersOpen || sortOpen || Boolean(columnFilterId) || Boolean(detailSymbol);
  const viewportLocked = !currentPageObj.showsTickerTable || state.viewMode === 'table';

  // Desktop keyboard shortcuts (1/2/3 page, / or Cmd+F search, R refresh, Esc clear)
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

      if (e.key === '/' && currentPageObj.showsTickerTable && searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current.focus();
      } else if (e.key === '1') {
        state.setPage('performance');
      } else if (e.key === '2') {
        state.setPage('movingAverages');
      } else if (e.key === '3') {
        state.setPage('statTrends');
      } else if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey) {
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
              onClick={() => state.setPage(p.id)}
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
              activeSourceCount={state.activeSources.length}
              activeFilterChips={activeFilterChips}
              sort={currentSort}
              viewMode={state.viewMode}
              shownCount={displayedSymbols.length}
              totalSourceCount={sourceSymbols.length}
              onOpenSources={() => setSourcesOpen(true)}
              onOpenFilters={() => setFiltersOpen(true)}
              onOpenSort={() => setSortOpen(true)}
              onToggleViewMode={() => state.setViewMode(state.viewMode === 'table' ? 'cards' : 'table')}
              onRemoveChip={state.removeActiveChip}
              onClearAllFilters={state.clearAllFilters}
              onOpenQuickAdd={(sym) => setDetailSymbol(sym)}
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
                symbols={displayedSymbols}
                quotes={data.quotes}
                benchmarkQuote={benchmarkQuote}
                metricColumns={currentPageObj.metricColumns}
                pinnedSet={state.pinnedSet}
                companyNames={data.names}
                sort={currentSort}
                isLoading={data.isLoading}
                onSelectSymbol={(sym) => setDetailSymbol(sym)}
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
        totalMatchedSymbols={sourceSymbols.length}
        onToggleSource={state.toggleSource}
        onSoloSource={state.soloSource}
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
        onOpenColumnFilter={handleOpenColumnFilterFromSheet}
        onClearAll={state.clearAllFilters}
      />

      <ColumnFilterSheet
        columnId={columnFilterId}
        filters={state.filters}
        sort={currentSort}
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
        onSortColumn={(colId) => state.selectSort(colId, state.page)}
        onClose={() => setColumnFilterId(null)}
      />

      <SortSheet
        open={sortOpen}
        onClose={() => setSortOpen(false)}
        pageLabel={currentPageObj.label}
        metricColumns={currentPageObj.metricColumns}
        sort={currentSort}
        onSelectSort={(colId) => state.selectSort(colId, state.page)}
      />

      <TickerDetailSheet
        symbol={detailSymbol}
        quote={detailSymbol ? data.quotes[detailSymbol] : null}
        benchmarkQuote={benchmarkQuote}
        companyName={detailSymbol ? data.names[detailSymbol] : null}
        isPinned={detailSymbol ? state.pinnedSet.has(detailSymbol) : false}
        membership={state.membership}
        onTogglePin={state.togglePin}
        onShowOnly={(sym) => state.setSearchText(`${sym},`)}
        onToggleList={state.toggleListMembership}
        onLookupSymbol={data.lookupSymbol}
        onClose={() => setDetailSymbol(null)}
      />
    </div>
  );
}
