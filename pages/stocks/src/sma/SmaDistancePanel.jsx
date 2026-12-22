import { useEffect, useMemo, useRef, useState } from 'react';
import { formatDate } from '../drawdown/format';
import { titleOf } from '../instruments';
import { formatSignedPct } from '../overlay/yearOverlay';
import SmaDistanceChart from './SmaDistanceChart';
import {
  SMA_WINDOW_YEARS,
  smaDistanceSeries,
  summarizeSmaSeries,
} from './smaDistance';

const ALL_ID = 'ALL';

function useMultiCloses(instruments) {
  const [state, setState] = useState({ status: 'idle', bySymbol: null });
  const started = useRef(false);

  useEffect(() => {
    if (!instruments.length || started.current) return;
    started.current = true;
    setState({ status: 'loading', bySymbol: null });
    Promise.all(
      instruments.map((inst) => inst.load().then(({ CLOSES }) => [inst.symbol, CLOSES])),
    )
      .then((entries) => setState({ status: 'ready', bySymbol: new Map(entries) }))
      .catch(() => setState({ status: 'error', bySymbol: null }));
  }, [instruments]);

  return state;
}

/**
 * Interactive 10-year `% distance from 200-week SMA` panel for the major index
 * funds (`SPY`, `QQQ`, `SMH`, `DIA`).
 */
function SmaDistancePanel({ instruments }) {
  const [selected, setSelected] = useState(ALL_ID);
  const { status, bySymbol } = useMultiCloses(instruments);

  const allSeries = useMemo(() => {
    if (!bySymbol) return null;
    return instruments.map((inst) => {
      const points = smaDistanceSeries(bySymbol.get(inst.symbol) || []);
      return {
        symbol: inst.symbol,
        label: inst.label,
        instrument: inst,
        points,
        summary: summarizeSmaSeries(points),
      };
    });
  }, [bySymbol, instruments]);

  if (!instruments.length) return null;

  const visibleSeries = !allSeries
    ? []
    : (selected === ALL_ID ? allSeries : allSeries.filter((s) => s.symbol === selected));

  const firstSummary = visibleSeries[0]?.summary ?? allSeries?.[0]?.summary ?? null;
  const kickerRange = firstSummary
    ? `${formatDate(firstSummary.first.date)} to ${formatDate(firstSummary.latest.date)}`
    : `trailing ${SMA_WINDOW_YEARS} years`;

  const single = visibleSeries.length === 1 ? visibleSeries[0] : null;

  return (
    <section
      className="dd-panel st-sma"
      id="sma-200w-distance"
      aria-labelledby="sma-200w-distance-heading"
    >
      <div className="dd-panel__head">
        <div>
          <h2 className="dd-panel__title" id="sma-200w-distance-heading">
            Distance from 200-week SMA
          </h2>
          <p className="dd-panel__kicker">
            {`Trailing ${SMA_WINDOW_YEARS} years · ${kickerRange} · % above or below the 200-week simple moving average`}
          </p>
        </div>

        <div className="st-overlay__legend" aria-label="200-week SMA series legend">
          {instruments.map((inst) => {
            const dimmed = selected !== ALL_ID && selected !== inst.symbol;
            return (
              <span
                key={inst.symbol}
                className={`st-overlay__legend-item${dimmed ? ' st-sma__legend-item--dim' : ''}`}
              >
                <span
                  className={`dd-tip__key st-sma__key--${inst.symbol.toLowerCase()}`}
                  aria-hidden="true"
                />
                {inst.label}
              </span>
            );
          })}
        </div>
      </div>

      <div className="dd-controls st-overlay__picker">
        <div>
          <p className="dd-controls__label">Instrument</p>
          <div className="dd-filters" role="group" aria-label="Select instrument for 200-week SMA distance">
            <button
              type="button"
              className={`dd-filter${selected === ALL_ID ? ' dd-filter--on' : ''}`}
              aria-pressed={selected === ALL_ID}
              onClick={() => setSelected(ALL_ID)}
            >
              All
            </button>
            {instruments.map((inst) => {
              const active = selected === inst.symbol;
              return (
                <button
                  key={inst.symbol}
                  type="button"
                  className={`dd-filter${active ? ' dd-filter--on' : ''}`}
                  aria-pressed={active}
                  onClick={() => setSelected(inst.symbol)}
                >
                  {inst.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {!allSeries ? (
        <div className="st-placeholder" aria-hidden={status !== 'error'}>
          {status === 'error' && (
            <p className="dd-panel__note">This series did not load. Reload the page to try again.</p>
          )}
        </div>
      ) : (
        <>
          <SmaDistanceChart seriesList={visibleSeries} />

          {single?.summary ? (
            <p className="dd-panel__note">
              {`${titleOf(single.instrument)} distance from its 200-week SMA: `}
              {`now ${formatSignedPct(single.summary.latest.pct)} (${formatDate(single.summary.latest.date)}) · `}
              {`10-year high ${formatSignedPct(single.summary.high.pct)} (${formatDate(single.summary.high.date)}) · `}
              {`10-year low ${formatSignedPct(single.summary.low.pct)} (${formatDate(single.summary.low.date)}).`}
            </p>
          ) : (
            firstSummary && (
              <p className="dd-panel__note">
                {`Distance from the 200-week SMA through ${formatDate(firstSummary.latest.date)}: `}
                {visibleSeries
                  .filter((s) => s.summary)
                  .map((s) => `${s.label} ${formatSignedPct(s.summary.latest.pct)}`)
                  .join(' · ')}
                .
              </p>
            )
          )}

          <p className="dd-hint">
            Hover or focus the chart and use &larr; &rarr; to step through the 10-year window.
          </p>
        </>
      )}
    </section>
  );
}

export default SmaDistancePanel;
