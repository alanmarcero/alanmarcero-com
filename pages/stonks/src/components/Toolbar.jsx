import { COLUMN_BY_ID } from '../domain/columns';
import { SOURCE_BY_ID } from '../domain/universe';
import { parseSearchTerms } from '../domain/filterSort';

export default function Toolbar({
  searchText,
  onSearchChange,
  searchInputRef,
  activeSources = [],
  activeSourceCount,
  activeFilterChips,
  sort,
  viewMode,
  shownCount,
  totalSourceCount,
  knownQuotes,
  onOpenSources,
  onOpenFilters,
  onOpenSort,
  onToggleViewMode,
  onRemoveChip,
  onClearAllFilters,
  onOpenQuickAdd,
  onSearchSubmit,
}) {
  const sortCol = COLUMN_BY_ID[sort?.columnId] || COLUMN_BY_ID.percent;
  const parsedTerms = parseSearchTerms(searchText);
  const singleSearchSymbol = parsedTerms.length === 1 ? parsedTerms[0].text : '';
  const isKnownSymbol = Boolean(singleSearchSymbol && knownQuotes?.[singleSearchSymbol]);

  const soloSourceName = activeSources.length === 1 ? SOURCE_BY_ID[activeSources[0]]?.name : null;
  const activeSourceTitles = activeSources
    .map((id) => SOURCE_BY_ID[id]?.name)
    .filter(Boolean)
    .join(', ');

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSearchSubmit?.(singleSearchSymbol);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (searchText) {
        onSearchChange('');
      } else {
        e.currentTarget.blur();
      }
    }
  };

  return (
    <section className="st-toolbar" aria-label="Watchlist controls">
      <div className="st-search-row">
        <div className="st-search-box">
          <span className="st-search-box__icon" aria-hidden="true">⌕</span>
          <input
            ref={searchInputRef}
            type="search"
            className="st-search-box__input"
            value={searchText}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search symbol or name (t, = exact)"
            aria-label="Search symbols or company names"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          {searchText && (
            <button
              type="button"
              className="st-search-box__clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        {singleSearchSymbol && (
          <button
            type="button"
            className="st-pill-btn st-pill-btn--accent"
            onClick={() => onOpenQuickAdd(singleSearchSymbol)}
            title={isKnownSymbol
              ? `Inspect ${singleSearchSymbol} details and lists`
              : `Look up ${singleSearchSymbol} live and add to a list`}
          >
            {isKnownSymbol ? `${singleSearchSymbol} ↗` : `+ ${singleSearchSymbol}`}
          </button>
        )}
      </div>

      <div className="st-actions-row">
        <button
          type="button"
          className={`st-pill-btn${activeSourceCount > 0 ? ' st-pill-btn--lit' : ''}`}
          onClick={onOpenSources}
          aria-label={soloSourceName
            ? `Sources: ${soloSourceName} (1 active)`
            : `Sources (${activeSourceCount} active)`}
          title={activeSourceTitles ? `Active sources: ${activeSourceTitles}` : 'Choose watchlist sources (S)'}
        >
          <span className="st-pill-btn__source-label">{soloSourceName || 'Sources'}</span>
          <span className="st-badge">{activeSourceCount}</span>
        </button>

        <button
          type="button"
          className={`st-pill-btn${activeFilterChips.length > 0 ? ' st-pill-btn--active' : ''}`}
          onClick={onOpenFilters}
          title="Filter watchlist (F)"
        >
          <span>Filters</span>
          {activeFilterChips.length > 0 && (
            <span className="st-badge st-badge--on">{activeFilterChips.length}</span>
          )}
        </button>

        <button
          type="button"
          className="st-pill-btn st-pill-btn--sort"
          onClick={onOpenSort}
          aria-label={`Sorted by ${sortCol.label} ${sort?.direction === 'asc' ? 'ascending' : 'descending'}. Open sort options`}
          title="Sort columns (O)"
        >
          <span className="st-pill-btn__sort-label">{sortCol.label}</span>
          <span
            className={`st-sort-arrow st-sort-arrow--${sort?.direction === 'asc' ? 'asc' : 'desc'}`}
            aria-hidden="true"
          >
            {sort?.direction === 'asc' ? '▲' : '▼'}
          </span>
        </button>

        <button
          type="button"
          className="st-pill-btn st-pill-btn--view"
          onClick={onToggleViewMode}
          aria-label={`Switch to ${viewMode === 'table' ? 'cards' : 'table'} view`}
          title={`Switch to ${viewMode === 'table' ? 'mobile cards' : 'data table'} view (V)`}
        >
          {viewMode === 'table' ? 'Cards' : 'Table'}
        </button>

        <span className="st-count-pill" aria-live="polite">
          {shownCount}
          <span className="st-count-pill__sub">/{totalSourceCount}</span>
        </span>
      </div>

      {activeFilterChips.length > 0 && (
        <div className="st-active-filters" role="region" aria-label="Active filters">
          {activeFilterChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className={`st-active-chip st-active-chip--${chip.tone}`}
              onClick={() => onRemoveChip(chip)}
              aria-label={`Remove filter ${chip.label}`}
            >
              <span>{chip.label}</span>
              <span aria-hidden="true">✕</span>
            </button>
          ))}
          <button
            type="button"
            className="st-active-chip st-active-chip--clear"
            onClick={onClearAllFilters}
          >
            Clear all
          </button>
        </div>
      )}
    </section>
  );
}
