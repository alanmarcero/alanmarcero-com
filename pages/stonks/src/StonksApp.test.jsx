/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import StonksApp from './StonksApp';

const MOCK_METRICS = {
  generatedAt: '2026-12-14T21:25:00.000Z',
  metrics: {
    SPY: {
      daily: {
        highestClose: 705,
        highestCloseDate: Math.floor(Date.UTC(2026, 11, 11, 21, 0) / 1000),
        lowestClose: 520,
        dailyEMA: 690,
        sma200: 640,
        perf2_5YStartPrice: 510,
        sma200StreakDays: 145,
        ytdStartPrice: 600,
        closingHigh252: 705,
      },
      weekly: {
        weekEMA: 685,
        week200SMA: 520,
        week20SMA: 665,
        perf2WStartPrice: 680,
        perf1MStartPrice: 670,
        perf3MStartPrice: 650,
        perf6MStartPrice: 620,
        perf1YStartPrice: 590,
        perf5YStartPrice: 440,
        perf10YStartPrice: 225,
        ema5wStreakWeeks: 10,
        ema5mStreakMonths: 8,
        ema5qStreakQuarters: 7,
        sma20wStreakWeeks: 18,
      },
    },
    QQQ: {
      daily: {
        highestClose: 600,
        highestCloseDate: Math.floor(Date.UTC(2026, 11, 14, 21, 0) / 1000),
        lowestClose: 410,
        dailyEMA: 590,
        sma200: 540,
        perf2_5YStartPrice: 400,
        sma200StreakDays: 180,
        ytdStartPrice: 500,
        closingHigh252: 600,
      },
      weekly: {
        weekEMA: 585,
        week200SMA: 430,
        week20SMA: 560,
        perf2WStartPrice: 575,
        perf1MStartPrice: 560,
        perf3MStartPrice: 540,
        perf6MStartPrice: 510,
        perf1YStartPrice: 480,
        perf5YStartPrice: 350,
        perf10YStartPrice: 120,
        ema5wStreakWeeks: 12,
        ema5mStreakMonths: 11,
        ema5qStreakQuarters: 9,
        sma20wStreakWeeks: 22,
      },
    },
    'BRK-B': {
      daily: {
        highestClose: 520,
        highestCloseDate: Math.floor(Date.UTC(2026, 9, 1, 20, 0) / 1000),
        lowestClose: 390,
        dailyEMA: 410,
        sma200: 440,
        perf2_5YStartPrice: 380,
        sma200StreakDays: -12,
        ytdStartPrice: 450,
        closingHigh252: 520,
      },
      weekly: {
        weekEMA: 415,
        week200SMA: 390,
        week20SMA: 435,
        perf2WStartPrice: 415,
        perf1MStartPrice: 425,
        perf3MStartPrice: 440,
        perf6MStartPrice: 460,
        perf1YStartPrice: 445,
        perf5YStartPrice: 280,
        perf10YStartPrice: 160,
        ema5wStreakWeeks: -5,
        ema5mStreakMonths: -2,
        ema5qStreakQuarters: -1,
        sma20wStreakWeeks: -6,
      },
    },
  },
  caps: { 'BRK-B': 950e9 },
  etfSymbols: ['SPY', 'QQQ'],
  names: {
    SPY: 'SPDR S&P 500 ETF Trust',
    QQQ: 'Invesco QQQ Trust',
    'BRK-B': 'Berkshire Hathaway Inc.',
  },
  statReferences: {
    'spx-chatgpt': { close: 4080.11 },
  },
};

const MOCK_QUOTES = {
  fetchedAt: '2026-12-14T21:30:00.000Z',
  marketState: 'CLOSED',
  isComplete: true,
  count: 4,
  etfSymbols: ['SPY', 'QQQ'],
  quotes: {
    SPY: { symbol: 'SPY', price: 700, previousClose: 695, marketState: 'CLOSED', quoteType: 'ETF', name: 'SPDR S&P 500 ETF Trust' },
    QQQ: { symbol: 'QQQ', price: 600, previousClose: 590, marketState: 'CLOSED', quoteType: 'ETF', name: 'Invesco QQQ Trust' },
    'BRK-B': { symbol: 'BRK-B', price: 400, previousClose: 408, marketState: 'CLOSED', quoteType: 'EQUITY', marketCap: 950e9, forwardPE: 18.4, name: 'Berkshire Hathaway Inc.' },
    '^GSPC': { symbol: '^GSPC', price: 6980, previousClose: 6940, marketState: 'CLOSED', quoteType: 'INDEX', name: 'S&P 500' },
    '^VIX': { symbol: '^VIX', price: 14.5, previousClose: 15.1, marketState: 'CLOSED', quoteType: 'INDEX', name: 'CBOE Volatility Index' },
    'BTC-USD': { symbol: 'BTC-USD', price: 95000, previousClose: 93000, marketState: 'REGULAR', quoteType: 'CRYPTOCURRENCY', name: 'Bitcoin USD' },
  },
};

const MOCK_HISTORY = {
  days: {
    '2026-12-10': { 'spx-chatgpt': 68.5, vix: 15.8 },
    '2026-12-11': { 'spx-chatgpt': 69.8, vix: 15.1 },
    '2026-12-14': { 'spx-chatgpt': 71.1, vix: 14.5 },
  },
};

beforeEach(() => {
  window.localStorage.clear();
  global.fetch = jest.fn(async (url) => {
    const s = String(url);
    if (s.includes('/stonks-data/metrics.json')) return { ok: true, json: async () => MOCK_METRICS };
    if (s.includes('/stonks-data/stat-history.json')) return { ok: true, json: async () => MOCK_HISTORY };
    if (s.includes('/stonks-data/quotes-snapshot.json')) return { ok: true, json: async () => MOCK_QUOTES };
    if (s.includes('/api/stonks/quotes')) return { ok: true, json: async () => MOCK_QUOTES };
    return { ok: false, status: 404, json: async () => ({}) };
  });
});

describe('StonksApp', () => {
  it('renders live ticker table with frozen SPY row, sorts headers, and filters via column filter sheet', async () => {
    render(<StonksApp />);

    await waitFor(() => {
      expect(screen.getAllByText('QQQ').length).toBeGreaterThan(0);
    });

    // Click YTD header to sort by YTD
    const ytdSortBtn = screen.getByRole('button', { name: 'YTD' });
    fireEvent.click(ytdSortBtn);
    expect(ytdSortBtn.closest('th')).toHaveAttribute('aria-sort', 'descending');

    // Click again to flip ascending
    fireEvent.click(ytdSortBtn);
    expect(ytdSortBtn.closest('th')).toHaveAttribute('aria-sort', 'ascending');

    // Open per-column filter sheet on YTD column
    const ytdFilterBtn = screen.getByRole('button', { name: 'Filter YTD' });
    fireEvent.click(ytdFilterBtn);

    const dialog = screen.getByRole('dialog', { name: 'Filter: YTD' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Red (< 0%)' }));
    fireEvent.click(within(dialog).getByRole('button', { name: /Done/ }));

    // Only BRK-B has negative YTD (-11.11%); QQQ (+20%) is filtered out of main tbody
    expect(screen.getByRole('button', { name: /Remove filter YTD: Red/ })).toBeInTheDocument();
    expect(screen.getAllByText('BRK-B').length).toBeGreaterThan(0);
    expect(screen.queryByText('QQQ')).not.toBeInTheDocument();

    // Clear filter via active chip
    fireEvent.click(screen.getByRole('button', { name: /Remove filter YTD: Red/ }));
    expect(screen.getAllByText('QQQ').length).toBeGreaterThan(0);
  });

  it('switches to Cards view, opens Ticker Detail sheet, and switches to Moving Averages & Stat Trends', async () => {
    render(<StonksApp />);

    await waitFor(() => {
      expect(screen.getAllByText('BRK-B').length).toBeGreaterThan(0);
    });

    // Switch to Cards view
    fireEvent.click(screen.getByRole('button', { name: /Switch to cards view/i }));
    expect(screen.getByText('Berkshire Hathaway Inc.')).toBeInTheDocument();

    // Open detail sheet for BRK-B
    fireEvent.click(screen.getByText('Berkshire Hathaway Inc.'));
    const detail = screen.getByRole('dialog', { name: 'BRK-B' });
    expect(within(detail).getByText('Moving Averages')).toBeInTheDocument();
    expect(within(detail).getByRole('link', { name: /Yahoo/i })).toHaveAttribute(
      'href',
      'https://finance.yahoo.com/quote/BRK-B',
    );
    fireEvent.click(within(detail).getByRole('button', { name: 'Close BRK-B' }));

    // Switch back to Table view, then to Moving Averages tab
    fireEvent.click(screen.getByRole('button', { name: /Switch to table view/i }));
    fireEvent.click(screen.getByRole('button', { name: /Moving Averages/i }));
    expect(screen.getByRole('button', { name: 'Filter S-200D-Days' })).toBeInTheDocument();

    // Switch to Stat Trends tab & sort by Now
    fireEvent.click(screen.getByRole('button', { name: /Stat Trends/i }));
    expect(screen.getByText('SPX·ChatGPT')).toBeInTheDocument();
    const nowBtn = screen.getByRole('button', { name: /Now/ });
    fireEvent.click(nowBtn);
    expect(nowBtn.closest('th')).toHaveAttribute('aria-sort', 'descending');

    // Expand stat explanation
    fireEvent.click(screen.getByRole('button', { name: 'SPX·ChatGPT' }));
    expect(screen.getByText(/ChatGPT public release/)).toBeInTheDocument();
  });
});
