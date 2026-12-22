import { useCallback, useMemo } from 'react';
import { indexAtX, plotBox, yearTicks } from '../drawdown/chartGeometry';
import { thinYears } from '../drawdown/drawdownGeometry';
import { formatDate } from '../drawdown/format';
import useChartCursor from '../drawdown/hooks/useChartCursor';
import useChartView from '../drawdown/hooks/useChartView';
import {
  ChartSvg, ChartTip, ValueGrid, YearTicks,
} from '../drawdown/components/ChartParts';
import { formatAxisPct, formatSignedPct } from '../overlay/yearOverlay';
import { smaDistancePlot } from './smaDistance';

const WIDE_MULTI = {
  w: 1000,
  h: 320,
  margin: {
    top: 18, right: 112, bottom: 40, left: 66,
  },
  tick: 13,
  label: 13,
  yearGap: 44,
  yearOffset: 24,
};

const WIDE_SINGLE = {
  ...WIDE_MULTI,
  margin: {
    ...WIDE_MULTI.margin, right: 74,
  },
};

const COMPACT = {
  w: 520,
  h: 320,
  margin: {
    top: 16, right: 86, bottom: 38, left: 76,
  },
  tick: 19,
  label: 17,
  yearGap: 50,
  yearOffset: 28,
};

const MIN_YEAR_SESSIONS = 120;

/**
 * 10-year percentage distance from the 200-week simple moving average.
 * Plots only `%` distance above or below the `0%` 200W SMA baseline.
 */
function SmaDistanceChart({ seriesList }) {
  const isMulti = seriesList.length > 1;
  const { compact, view } = useChartView(isMulti ? WIDE_MULTI : WIDE_SINGLE, COMPACT);

  const geometry = useMemo(() => {
    const box = plotBox(view.w, view.h, view.margin);
    const plot = smaDistancePlot(seriesList, box, {
      tickCount: 5,
      labelGap: view.label + 3,
    });
    const minSessions = plot.dates.length > 400 ? MIN_YEAR_SESSIONS : 20;
    const years = thinYears(
      yearTicks(plot.dates)
        .filter((t, i, all) => !all[i + 1] || all[i + 1].index - t.index >= minSessions),
      plot.dates.length,
      box,
      view.yearGap,
    );
    return { box, plot, years };
  }, [seriesList, view]);

  const { box, plot, years } = geometry;

  const indexAtViewX = useCallback(
    (vx) => indexAtX(vx, plot.dates.length, box),
    [box, plot.dates.length],
  );
  const cursor = useChartCursor({
    count: plot.dates.length,
    viewWidth: view.w,
    indexAtViewX,
  });

  if (!plot.dates.length) return null;

  const yZero = plot.yOf(0);
  const hover = cursor.index === null ? null : plot.lookup[cursor.index];
  const firstDate = plot.dates[0];
  const lastDate = plot.dates[plot.dates.length - 1];
  const latestSummary = plot.series
    .filter((s) => s.latest)
    .map((s) => `${s.label} ${formatSignedPct(s.latest.pct)}`)
    .join(', ');

  const ariaLabel = `${seriesList.map((s) => s.label).join(', ')} percentage distance from the 200-week SMA, `
    + `${formatDate(firstDate)} to ${formatDate(lastDate)}. Latest: ${latestSummary}.`;

  const showSymbolInEndLabel = isMulti && !compact;
  const paintedSeries = [...plot.series].reverse();

  return (
    <div className="dd-chart">
      <ChartSvg cursor={cursor} view={view} labelSize={view.label} label={ariaLabel}>
        <ValueGrid ticks={plot.ticks} box={box} yOf={plot.yOf} format={formatAxisPct} />
        <YearTicks
          years={years}
          count={plot.dates.length}
          box={box}
          offset={view.yearOffset}
          compact={compact}
          grid
        />

        {/* 0% baseline: the 200-week simple moving average itself */}
        <line
          className="dd-chart__axis st-sma__zero"
          x1={box.left}
          x2={box.right}
          y1={yZero}
          y2={yZero}
        />

        {paintedSeries.map((s) => {
          const slug = s.symbol.toLowerCase();
          return (
            <polyline
              key={s.symbol}
              className={`dd-chart__line st-sma__line--${slug}`}
              points={s.line}
            />
          );
        })}

        {paintedSeries.map((s) => {
          if (!s.latest) return null;
          const slug = s.symbol.toLowerCase();
          return (
            <circle
              key={s.symbol}
              className={`dd-chart__dot st-sma__dot--${slug}`}
              cx={s.latest.x}
              cy={s.latest.y}
              r={4.5}
            />
          );
        })}

        {plot.endLabels.map((item) => {
          const slug = item.symbol.toLowerCase();
          const text = showSymbolInEndLabel
            ? `${item.label} ${formatSignedPct(item.pct)}`
            : formatSignedPct(item.pct);
          return (
            <text
              key={item.symbol}
              className={`dd-chart__endlabel st-sma__endlabel--${slug}`}
              x={item.x + 8}
              y={item.labelY}
              textAnchor="start"
              dominantBaseline="middle"
            >
              {text}
            </text>
          );
        })}

        {hover && (
          <g className="dd-chart__cursor">
            <line x1={hover.x} x2={hover.x} y1={box.top} y2={box.bottom} />
            {[...hover.values].reverse().map((v) => (
              <circle
                key={v.symbol}
                className={`st-sma__cursor-dot--${v.symbol.toLowerCase()}`}
                cx={hover.x}
                cy={v.y}
                r={4.5}
              />
            ))}
          </g>
        )}
      </ChartSvg>

      {hover && (
        <ChartTip x={hover.x} viewWidth={view.w}>
          <p className="dd-tip__week">{formatDate(hover.date)}</p>
          {hover.values.map((v) => (
            <p key={v.symbol} className="dd-tip__row">
              <span
                className={`dd-tip__key st-sma__key--${v.symbol.toLowerCase()}`}
                aria-hidden="true"
              />
              <strong>{formatSignedPct(v.pct)}</strong>
              <span className="dd-tip__label">{v.label}</span>
            </p>
          ))}
        </ChartTip>
      )}
    </div>
  );
}

export default SmaDistanceChart;
