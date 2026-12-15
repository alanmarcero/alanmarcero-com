import BottomSheet from './BottomSheet';
import { LEADING_COLUMNS } from '../domain/columns';

export default function SortSheet({
  open,
  onClose,
  pageLabel,
  metricColumns,
  sort,
  onSelectSort,
}) {
  const sections = [
    { label: 'General', columns: LEADING_COLUMNS },
    { label: pageLabel, columns: metricColumns },
  ];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Sort By"
      subtitle="Tap a column to sort; tap the active column again to flip direction"
    >
      {sections.map((section) => (
        <div key={section.label} className="st-group-section">
          <div className="st-group-section__head">
            <h3>{section.label}</h3>
          </div>
          <div className="st-sort-grid">
            {section.columns.map((col) => {
              const active = sort?.columnId === col.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  className={`st-sort-item${active ? ' st-sort-item--on' : ''}`}
                  aria-pressed={active}
                  onClick={() => {
                    onSelectSort(col.id);
                    onClose();
                  }}
                >
                  <span>{col.label}</span>
                  {active && (
                    <span className={`st-sort-arrow st-sort-arrow--${sort.direction}`}>
                      {sort.direction === 'asc' ? '▲ Asc' : '▼ Desc'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </BottomSheet>
  );
}
