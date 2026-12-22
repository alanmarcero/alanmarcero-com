/* ==========================================================================
   smaDistance.js — 10-year percentage distance from the 200-week SMA.
   No DOM, no React: every export takes plain values and returns plain values.
   ========================================================================== */

import { polyline, xAt } from '../drawdown/chartGeometry';
import { downsampleCoords } from '../drawdown/drawdownGeometry';
import { percentDomain, percentY } from '../overlay/yearOverlay';

const DAY_MS = 24 * 60 * 60 * 1000;

export const SMA_WEEKS = 200;
export const SMA_WINDOW_YEARS = 10;
export const SMA_SYMBOLS = ['SPY', 'QQQ', 'SMH', 'DIA'];

/** Sunday-anchored UTC week key (`YYYY-MM-DD`) for an ISO session date. */
export function weekStartKey(isoDate) {
  const ms = Date.parse(`${isoDate}T00:00:00Z`);
  const dayOfWeek = new Date(ms).getUTCDay();
  return new Date(ms - dayOfWeek * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Compute each daily session's fractional distance `(close / sma - 1)` from
 * its live `periodWeeks`-week simple moving average (the `periodWeeks - 1`
 * prior completed weekly closes plus the session close), then slice to the
 * trailing `years` window.
 */
export function smaDistanceSeries(
  closes,
  { periodWeeks = SMA_WEEKS, years = SMA_WINDOW_YEARS } = {},
) {
  if (!closes.length || periodWeeks < 1) return [];
  const needPrior = periodWeeks - 1;

  const { points } = closes.reduce(
    (state, [date, close]) => {
      if (!(close > 0)) return state;
      const wk = weekStartKey(date);
      const rolled = state.currentWeek !== null && wk !== state.currentWeek;
      const priorWeeks = rolled
        ? [...state.priorWeeks, state.currentClose]
        : state.priorWeeks;
      const priorSum = rolled
        ? priorWeeks.slice(Math.max(0, priorWeeks.length - needPrior)).reduce((sum, v) => sum + v, 0)
        : state.priorSum;

      if (priorWeeks.length >= needPrior) {
        const sma = (priorSum + close) / periodWeeks;
        state.points.push({ date, pct: close / sma - 1 });
      }

      return {
        priorWeeks,
        priorSum,
        currentWeek: wk,
        currentClose: close,
        points: state.points,
      };
    },
    {
      priorWeeks: [],
      priorSum: 0,
      currentWeek: null,
      currentClose: 0,
      points: [],
    },
  );

  if (!years || !points.length) return points;
  const lastDate = points[points.length - 1].date;
  const cutoff = `${Number(lastDate.slice(0, 4)) - years}${lastDate.slice(4)}`;
  return points.filter((p) => p.date >= cutoff);
}

/** Summary endpoints and extrema for a `{ date, pct }` series. */
export function summarizeSmaSeries(points) {
  if (!points.length) return null;
  return points.reduce(
    (acc, point) => ({
      first: acc.first,
      latest: point,
      high: point.pct > acc.high.pct ? point : acc.high,
      low: point.pct < acc.low.pct ? point : acc.low,
    }),
    {
      first: points[0],
      latest: points[0],
      high: points[0],
      low: points[0],
    },
  );
}

/**
 * Vertically separate right-edge end labels by at least `minGap` user units
 * while preserving top-to-bottom trace order and clamping within `box`.
 */
export function spreadEndLabels(items, box, minGap = 15) {
  if (!items.length) return [];
  const sorted = [...items].sort((a, b) => a.y - b.y);

  const pushedDown = sorted.reduce((acc, item, idx) => {
    const floorY = idx === 0 ? box.top : acc[idx - 1].labelY + minGap;
    acc.push({ ...item, labelY: Math.max(item.y, floorY) });
    return acc;
  }, []);

  return pushedDown.reduceRight((acc, item, idx) => {
    const ceilY = idx === pushedDown.length - 1 ? box.bottom : acc[0].labelY - minGap;
    acc.unshift({ ...item, labelY: Math.max(box.top, Math.min(item.labelY, ceilY)) });
    return acc;
  }, []);
}

/**
 * Compute unified x-axis dates, y-axis `%` domain (always including `0%`),
 * downsampled SVG polylines, non-overlapping end labels, and cursor lookup.
 */
export function smaDistancePlot(
  seriesList,
  box,
  { tickCount = 5, labelGap = 15 } = {},
) {
  const dates = [...new Set(seriesList.flatMap((s) => s.points.map((p) => p.date)))].sort();
  const dateIndex = new Map(dates.map((d, i) => [d, i]));
  const allPcts = seriesList.flatMap((s) => s.points.map((p) => p.pct));
  const domain = percentDomain(allPcts, tickCount);
  const yOf = (pct) => percentY(pct, domain, box);
  const maxBuckets = Math.max(200, Math.round(box.width * 1.2));

  const series = seriesList.map((entry) => {
    const byIndex = new Map();
    const coords = entry.points.map((p) => {
      const index = dateIndex.get(p.date);
      const coord = {
        date: p.date,
        pct: p.pct,
        index,
        x: xAt(index, dates.length, box),
        y: yOf(p.pct),
      };
      byIndex.set(index, coord);
      return coord;
    });
    const traceCoords = downsampleCoords(coords, maxBuckets);
    return {
      symbol: entry.symbol,
      label: entry.label,
      coords,
      byIndex,
      line: polyline(traceCoords),
      latest: coords[coords.length - 1] || null,
    };
  });

  const endLabels = spreadEndLabels(
    series
      .filter((s) => s.latest)
      .map((s) => ({
        symbol: s.symbol,
        label: s.label,
        pct: s.latest.pct,
        x: s.latest.x,
        y: s.latest.y,
      })),
    box,
    labelGap,
  );

  const lookup = dates.map((date, index) => ({
    date,
    index,
    x: xAt(index, dates.length, box),
    values: series
      .map((s) => {
        const hit = s.byIndex.get(index);
        if (!hit) return null;
        return {
          symbol: s.symbol,
          label: s.label,
          pct: hit.pct,
          y: hit.y,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.pct - a.pct),
  }));

  return {
    dates,
    domain,
    ticks: domain.ticks,
    yOf,
    series,
    endLabels,
    lookup,
  };
}
