/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen } from '@testing-library/react';
import SmaDistanceChart from './SmaDistanceChart';

const SAMPLE_SERIES = [
  {
    symbol: 'SPY',
    label: 'SPY',
    points: [
      { date: '2016-12-21', pct: 0.12 },
      { date: '2020-03-23', pct: -0.155 },
      { date: '2026-12-21', pct: 0.249 },
    ],
  },
  {
    symbol: 'QQQ',
    label: 'QQQ',
    points: [
      { date: '2016-12-21', pct: 0.18 },
      { date: '2020-03-23', pct: 0.021 },
      { date: '2026-12-21', pct: 0.313 },
    ],
  },
  {
    symbol: 'SMH',
    label: 'SMH',
    points: [
      { date: '2016-12-21', pct: 0.34 },
      { date: '2020-03-23', pct: 0.045 },
      { date: '2026-12-21', pct: 0.578 },
    ],
  },
  {
    symbol: 'DIA',
    label: 'DIA',
    points: [
      { date: '2016-12-21', pct: 0.15 },
      { date: '2020-03-23', pct: -0.212 },
      { date: '2026-12-21', pct: 0.166 },
    ],
  },
];

describe('SmaDistanceChart', () => {
  it('draws all four major index fund % distance traces without dollar values', () => {
    const { container } = render(<SmaDistanceChart seriesList={SAMPLE_SERIES} />);

    expect(
      screen.getByRole('img', {
        name: /SPY, QQQ, SMH, DIA percentage distance from the 200-week SMA/i,
      }),
    ).toBeInTheDocument();

    expect(container.querySelector('.st-sma__line--spy')).not.toBeNull();
    expect(container.querySelector('.st-sma__line--qqq')).not.toBeNull();
    expect(container.querySelector('.st-sma__line--smh')).not.toBeNull();
    expect(container.querySelector('.st-sma__line--dia')).not.toBeNull();

    expect(container.querySelector('.st-sma__endlabel--smh')).toHaveTextContent('SMH +57.8%');
    expect(container.querySelector('.st-sma__endlabel--spy')).toHaveTextContent('SPY +24.9%');
    expect(container.textContent).not.toContain('$');
  });

  it('shows only percentage distances in the tooltip on keyboard and pointer cursor moves', () => {
    const { container } = render(<SmaDistanceChart seriesList={SAMPLE_SERIES} />);
    const svg = container.querySelector('svg[role="img"]');

    fireEvent.keyDown(svg, { key: 'ArrowLeft' });
    const tip = container.querySelector('.dd-tip');
    expect(container.querySelector('.dd-tip__week')).toHaveTextContent('Mar 23, 2020');
    expect(tip).toHaveTextContent('−15.5%');
    expect(tip).toHaveTextContent('SPY');
    expect(tip).toHaveTextContent('−21.2%');
    expect(tip).toHaveTextContent('DIA');
    expect(tip.textContent).not.toContain('$');

    fireEvent.keyDown(svg, { key: 'ArrowRight' });
    expect(container.querySelector('.dd-tip__week')).toHaveTextContent('Dec 21, 2026');

    svg.getBoundingClientRect = () => ({ left: 0, width: 1000 });
    fireEvent(svg, new MouseEvent('pointermove', { bubbles: true, clientX: 66 }));
    expect(container.querySelector('.dd-tip__week')).toHaveTextContent('Dec 21, 2016');
  });
});
