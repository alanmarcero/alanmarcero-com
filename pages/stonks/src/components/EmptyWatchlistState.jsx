/**
 * Empty state for Table and Cards views when loading or when filters/search match no $100B+ ETFs.
 */
export default function EmptyWatchlistState({ isLoading, onClearAll }) {
  if (isLoading) {
    return (
      <div className="st-empty-box">
        <p className="st-empty-box__sub">Loading live quotes and metrics…</p>
      </div>
    );
  }

  return (
    <div className="st-empty-box">
      <p className="st-empty-box__title">No ETFs match</p>
      <p className="st-empty-box__sub">Adjust your filters or search query.</p>
      <button type="button" className="st-btn-primary" onClick={onClearAll}>
        Clear filters &amp; search
      </button>
    </div>
  );
}
