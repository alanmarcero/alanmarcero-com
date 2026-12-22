import { plotBox } from '../drawdown/chartGeometry';
import {
  SMA_SYMBOLS,
  smaDistancePlot,
  smaDistanceSeries,
  spreadEndLabels,
  summarizeSmaSeries,
  weekStartKey,
} from './smaDistance';

describe('SMA_SYMBOLS', () => {
  it('lists strictly the four major index funds requested', () => {
    expect(SMA_SYMBOLS).toEqual(['SPY', 'QQQ', 'SMH', 'DIA']);
  });
});

describe('weekStartKey', () => {
  it('groups sessions in the same Sunday-anchored calendar week together', () => {
    expect(weekStartKey('2020-03-16')).toBe('2020-03-15');
    expect(weekStartKey('2020-03-20')).toBe('2020-03-15');
    expect(weekStartKey('2020-03-23')).toBe('2020-03-22');
    expect(weekStartKey('2026-12-21')).toBe('2026-12-20');
  });
});

describe('smaDistanceSeries', () => {
  it('computes % distance from the live N-week SMA using completed prior weeks plus current close', () => {
    const closes = [
      ['2024-01-02', 90],
      ['2024-01-05', 100],
      ['2024-01-08', 195],
      ['2024-01-12', 200],
      ['2024-01-16', 150],
      ['2024-01-19', 300],
    ];

    const series = smaDistanceSeries(closes, { periodWeeks: 3, years: null });
    expect(series).toHaveLength(2);
    // Week 3 Tue: prior completed weeks = [100, 200], current = 150 -> SMA = 150 -> 0%
    expect(series[0].date).toBe('2024-01-16');
    expect(series[0].pct).toBeCloseTo(0);
    // Week 3 Fri: prior completed weeks = [100, 200], current = 300 -> SMA = 200 -> +50%
    expect(series[1].date).toBe('2024-01-19');
    expect(series[1].pct).toBeCloseTo(0.5);
    expect(Object.keys(series[0])).toEqual(['date', 'pct']);
  });

  it('warms up on earlier history before slicing to the trailing 10-year window', () => {
    const closes = [
      ['2015-12-18', 100],
      ['2015-12-24', 100],
      ['2016-12-20', 100],
      ['2016-12-21', 120],
      ['2026-12-21', 180],
    ];

    const series = smaDistanceSeries(closes, { periodWeeks: 3, years: 10 });
    expect(series.map((p) => p.date)).toEqual(['2016-12-21', '2026-12-21']);
    // On 2016-12-21 (same week as 2016-12-20), prior completed weeks are [100, 100]
    // so SMA = (100 + 100 + 120) / 3 = 106.6667 -> 120 / 106.6667 - 1 = +12.5%
    expect(series[0].pct).toBeCloseTo(0.125);
  });

  it('returns an empty array when fewer than periodWeeks exist', () => {
    expect(smaDistanceSeries([['2026-12-21', 100]], { periodWeeks: 3 })).toEqual([]);
    expect(smaDistanceSeries([], { periodWeeks: 3 })).toEqual([]);
  });
});

describe('summarizeSmaSeries', () => {
  it('identifies first, latest, high, and low percentage distance points', () => {
    const points = [
      { date: '2016-12-21', pct: 0.1 },
      { date: '2020-03-23', pct: -0.15 },
      { date: '2021-11-05', pct: 0.45 },
      { date: '2026-12-21', pct: 0.25 },
    ];
    expect(summarizeSmaSeries(points)).toEqual({
      first: { date: '2016-12-21', pct: 0.1 },
      latest: { date: '2026-12-21', pct: 0.25 },
      high: { date: '2021-11-05', pct: 0.45 },
      low: { date: '2020-03-23', pct: -0.15 },
    });
    expect(summarizeSmaSeries([])).toBeNull();
  });
});

describe('spreadEndLabels and smaDistancePlot', () => {
  const box = plotBox(1000, 320, {
    top: 18, right: 104, bottom: 40, left: 66,
  });

  it('separates colliding end labels by minGap while keeping them inside the plot box', () => {
    const labels = spreadEndLabels([
      { symbol: 'SMH', y: 150 },
      { symbol: 'QQQ', y: 188 },
      { symbol: 'SPY', y: 193 },
      { symbol: 'DIA', y: 199 },
    ], box, 16);

    expect(labels.map((l) => l.symbol)).toEqual(['SMH', 'QQQ', 'SPY', 'DIA']);
    expect(labels[1].labelY - labels[0].labelY).toBeGreaterThanOrEqual(16);
    expect(labels[2].labelY - labels[1].labelY).toBeGreaterThanOrEqual(16);
    expect(labels[3].labelY - labels[2].labelY).toBeGreaterThanOrEqual(16);
    expect(labels[0].labelY).toBeGreaterThanOrEqual(box.top);
    expect(labels[3].labelY).toBeLessThanOrEqual(box.bottom);
  });

  it('builds aligned multi-series coordinates, zero-inclusive ticks, and cursor lookup', () => {
    const plot = smaDistancePlot([
      {
        symbol: 'SPY',
        label: 'SPY',
        points: [
          { date: '2016-12-21', pct: 0.12 },
          { date: '2020-03-23', pct: -0.15 },
          { date: '2026-12-21', pct: 0.25 },
        ],
      },
      {
        symbol: 'QQQ',
        label: 'QQQ',
        points: [
          { date: '2016-12-21', pct: 0.18 },
          { date: '2020-03-23', pct: 0.02 },
          { date: '2026-12-21', pct: 0.31 },
        ],
      },
    ], box);

    expect(plot.dates).toEqual(['2016-12-21', '2020-03-23', '2026-12-21']);
    expect(plot.ticks).toContain(0);
    expect(plot.series).toHaveLength(2);
    expect(plot.lookup[1].values.map((v) => v.symbol)).toEqual(['QQQ', 'SPY']);
    expect(plot.lookup[1].values[1].pct).toBeCloseTo(-0.15);
  });
});
