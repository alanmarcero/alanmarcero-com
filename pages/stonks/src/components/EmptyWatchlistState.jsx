import { SOURCE_BY_ID } from '../domain/universe';
import { formatCurrency, formatSignedPercent, priceChangeTone } from '../domain/metrics';

/**
 * Context-aware empty state for both Table and Cards views:
 * - Zero sources active -> 1-tap Restore Defaults / Enable All 30 Lists
 * - Search matches in other unloaded/unselected lists -> instant inspect pills + 1-tap enable list
 * - External ticker search (e.g. RKLB) -> 1-tap live Yahoo lookup
 * - Narrow filters -> 1-tap clear filters & search
 */
export default function EmptyWatchlistState({
  isLoading,
  activeSourceCount,
  searchText,
  singleSearchSymbol,
  otherListMatches = [],
  suggestedSourceId = null,
  quotes,
  companyNames,
  onSelectSymbol,
  onEnableSource,
  onSelectAllSources,
  onResetDefaultSources,
  onClearAll,
}) {
  if (isLoading) {
    return (
      <div className="st-empty-box">
        <p className="st-empty-box__sub">Loading live quotes and metrics…</p>
      </div>
    );
  }

  if (activeSourceCount === 0) {
    return (
      <div className="st-empty-box">
        <p className="st-empty-box__title">No sources selected</p>
        <p className="st-empty-box__sub">Turn on at least one watchlist source to see tickers.</p>
        <div className="st-empty-actions">
          <button type="button" className="st-btn-primary" onClick={onResetDefaultSources}>
            Restore Default Lists
          </button>
          <button type="button" className="st-btn-ghost" onClick={onSelectAllSources}>
            Enable All 30 Lists
          </button>
        </div>
      </div>
    );
  }

  if (otherListMatches.length > 0) {
    const suggestedSource = suggestedSourceId ? SOURCE_BY_ID[suggestedSourceId] : null;
    return (
      <div className="st-empty-box st-empty-box--wide">
        <p className="st-empty-box__title">Not in your active lists</p>
        <p className="st-empty-box__sub">
          Found {otherListMatches.length} {otherListMatches.length === 1 ? 'match' : 'matches'} in other Stonks lists — tap to inspect:
        </p>
        <div className="st-cross-matches">
          {otherListMatches.slice(0, 8).map((item) => {
            const q = quotes[item.symbol];
            const tone = q ? priceChangeTone(q.change) : 'neutral';
            const name = companyNames?.[item.symbol] || q?.name || '';
            const listLabel = item.sourceNames.slice(0, 2).join(', ');
            return (
              <button
                key={item.symbol}
                type="button"
                className="st-cross-match"
                onClick={() => onSelectSymbol(item.symbol)}
              >
                <span className="st-cross-match__top">
                  <strong className={`st-mono st-tone--${tone}`}>{item.symbol}</strong>
                  {q && (
                    <span className="st-mono st-cross-match__price">
                      {formatCurrency(q.price)}{' '}
                      <span className={`st-tone--${tone}`}>{formatSignedPercent(q.changePercent)}</span>
                    </span>
                  )}
                </span>
                <span className="st-cross-match__meta">
                  {name ? `${name} · ` : ''}{listLabel}
                </span>
              </button>
            );
          })}
        </div>
        <div className="st-empty-actions">
          {suggestedSource && (
            <button
              type="button"
              className="st-btn-primary"
              onClick={() => onEnableSource(suggestedSource.id)}
            >
              Enable {suggestedSource.name}
            </button>
          )}
          <button type="button" className="st-btn-ghost" onClick={onSelectAllSources}>
            Include All 30 Lists
          </button>
          <button type="button" className="st-btn-ghost" onClick={onClearAll}>
            Clear search
          </button>
        </div>
      </div>
    );
  }

  if (singleSearchSymbol && searchText.trim()) {
    return (
      <div className="st-empty-box">
        <p className="st-empty-box__title">{singleSearchSymbol} isn&apos;t in your lists</p>
        <p className="st-empty-box__sub">
          Look up {singleSearchSymbol} live from Yahoo Finance to view metrics or add it to a list.
        </p>
        <div className="st-empty-actions">
          <button
            type="button"
            className="st-btn-primary"
            onClick={() => onSelectSymbol(singleSearchSymbol)}
          >
            Look up {singleSearchSymbol} live
          </button>
          <button type="button" className="st-btn-ghost" onClick={onClearAll}>
            Clear filters &amp; search
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="st-empty-box">
      <p className="st-empty-box__title">No symbols match</p>
      <p className="st-empty-box__sub">Adjust your sources, filters, or search query.</p>
      <button type="button" className="st-btn-primary" onClick={onClearAll}>
        Clear filters &amp; search
      </button>
    </div>
  );
}
