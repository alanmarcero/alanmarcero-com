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
    BND: {
      daily: {
        highestClose: 80,
        highestCloseDate: Math.floor(Date.UTC(2026, 9, 1, 20, 0) / 1000),
        lowestClose: 68,
        dailyEMA: 72,
        sma200: 74,
        perf2_5YStartPrice: 67,
        sma200StreakDays: -12,
        ytdStartPrice: 78,
        closingHigh252: 80,
      },
      weekly: {
        weekEMA: 72.5,
        week200SMA: 70,
        week20SMA: 73.5,
        perf2WStartPrice: 72.5,
        perf1MStartPrice: 73,
        perf3MStartPrice: 74,
        perf6MStartPrice: 75,
        perf1YStartPrice: 74.5,
        perf5YStartPrice: 66,
        perf10YStartPrice: 64,
        ema5wStreakWeeks: -5,
        ema5mStreakMonths: -2,
        ema5qStreakQuarters: -1,
        sma20wStreakWeeks: -6,
      },
    },
  },
  caps: {},
  etfSymbols: ['SPY', 'QQQ', 'BND'],
  names: {
    SPY: 'SPDR S&P 500 ETF Trust',
    QQQ: 'Invesco QQQ Trust',
    BND: 'Vanguard Total Bond Market ETF',
  },
  statReferences: {
    'spx-chatgpt': { close: 4080.11 },
  },
};

const MOCK_QUOTES = {
  fetchedAt: '2026-12-14T21:30:00.000Z',
  marketState: 'CLOSED',
  isComplete: true,
  count: 6,
  etfSymbols: ['SPY', 'QQQ', 'BND'],
  quotes: {
    SPY: { symbol: 'SPY', price: 700, previousClose: 695, marketState: 'CLOSED', quoteType: 'ETF', name: 'SPDR S&P 500 ETF Trust' },
    QQQ: { symbol: 'QQQ', price: 600, previousClose: 590, marketState: 'CLOSED', quoteType: 'ETF', name: 'Invesco QQQ Trust' },
    BND: { symbol: 'BND', price: 71, previousClose: 72, marketState: 'CLOSED', quoteType: 'ETF', name: 'Vanguard Total Bond Market ETF' },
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
  window.history.replaceState({}, '', '/stonks');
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

    // High-D replaces D-Since-High
    expect(screen.getByRole('button', { name: 'High-D' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'D-Since-High' })).not.toBeInTheDocument();

    // Sources, Mkt Cap, and Fwd P/E are removed in the simplified $100B+ ETF app
    expect(screen.queryByRole('button', { name: /Sources/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mkt Cap' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Fwd P/E' })).not.toBeInTheDocument();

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

    // Only BND has negative YTD; QQQ (+20%) is filtered out of main tbody
    expect(screen.getByRole('button', { name: /Remove filter YTD: Red/ })).toBeInTheDocument();
    expect(screen.getAllByText('BND').length).toBeGreaterThan(0);
    expect(screen.queryByText('QQQ')).not.toBeInTheDocument();

    // Clear filter via active chip
    fireEvent.click(screen.getByRole('button', { name: /Remove filter YTD: Red/ }));
    expect(screen.getAllByText('QQQ').length).toBeGreaterThan(0);
  });

  it('switches to Cards view, opens Ticker Detail sheet, and switches to Moving Averages & Stat Trends', async () => {
    render(<StonksApp />);

    await waitFor(() => {
      expect(screen.getAllByText('BND').length).toBeGreaterThan(0);
    });

    // Switch to Cards view
    fireEvent.click(screen.getByRole('button', { name: /Switch to cards view/i }));
    expect(screen.getByText('Vanguard Total Bond Market ETF')).toBeInTheDocument();

    // Open detail sheet for BND
    fireEvent.click(screen.getByText('Vanguard Total Bond Market ETF'));
    const detail = screen.getByRole('dialog', { name: 'BND' });
    expect(within(detail).getByText('Moving Averages')).toBeInTheDocument();
    expect(within(detail).queryByText(/Lists \(/)).not.toBeInTheDocument();
    expect(within(detail).getByRole('link', { name: /Yahoo/i })).toHaveAttribute(
      'href',
      'https://finance.yahoo.com/quote/BND',
    );
    fireEvent.click(within(detail).getByRole('button', { name: 'Close BND' }));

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

    // Filter Stat Trends by category & verify removable active stat filter chip
    fireEvent.click(screen.getByRole('button', { name: 'Risk' }));
    const removeStatChip = screen.getByRole('button', { name: /Remove stat filter Category: Risk/ });
    expect(removeStatChip).toBeInTheDocument();
    fireEvent.click(removeStatChip);
    expect(screen.queryByRole('button', { name: /Remove stat filter Category: Risk/ })).not.toBeInTheDocument();
  });

  it('keeps frozen SPY row in thead, warns on Min > Max in High-D filter, and guards shortcuts while sheets are open', async () => {
    const { container } = render(<StonksApp />);

    await waitFor(() => {
      expect(screen.getAllByText('BND').length).toBeGreaterThan(0);
    });

    // Frozen SPY benchmark row is inside <thead>
    expect(container.querySelector('thead tr.st-benchmark-row')).toBeInTheDocument();

    // Open FiltersSheet and verify removed controls stay absent
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    const filtersDialog = screen.getByRole('dialog', { name: 'Filters' });
    expect(within(filtersDialog).queryByText('Market Cap Floor')).not.toBeInTheDocument();
    expect(within(filtersDialog).queryByText('Forward P/E')).not.toBeInTheDocument();
    expect(within(filtersDialog).queryByRole('button', { name: 'Stocks' })).not.toBeInTheDocument();

    // Global shortcut '2' must NOT switch tabs while a sheet is open
    fireEvent.keyDown(window, { key: '2' });
    expect(screen.getByRole('button', { name: /Performance/ })).toHaveAttribute('aria-current', 'page');

    fireEvent.click(within(filtersDialog).getByRole('button', { name: 'Close Filters' }));

    // Open High-D ColumnFilterSheet and test inverted Min > Max range alert + Swap + Clear
    const highDFilterBtn = screen.getByRole('button', { name: 'Filter High-D' });
    fireEvent.click(highDFilterBtn);

    const highDDialog = screen.getByRole('dialog', { name: 'Filter: High-D' });
    const minInput = within(highDDialog).getByLabelText(/Min/);
    const maxInput = within(highDDialog).getByLabelText(/Max/);
    fireEvent.change(minInput, { target: { value: '20' } });
    fireEvent.change(maxInput, { target: { value: '5' } });
    expect(within(highDDialog).getByRole('alert')).toHaveTextContent(/greater than Max/i);

    fireEvent.click(within(highDDialog).getByRole('button', { name: 'Swap' }));
    expect(within(highDDialog).queryByRole('alert')).not.toBeInTheDocument();
    expect(minInput).toHaveValue(5);
    expect(maxInput).toHaveValue(20);

    fireEvent.click(within(highDDialog).getByRole('button', { name: 'Clear' }));
    expect(within(highDDialog).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('supports empty search state, 1-tap Quick Screens, Detail Sheet stepper + 52W range + metric jump, Cards 1-tap pin, and clickable marquee', async () => {
    render(<StonksApp />);

    await waitFor(() => {
      expect(screen.getAllByText('BND').length).toBeGreaterThan(0);
    });

    // Searching a non-$100B+ symbol shows the flat ETF empty state
    const search = screen.getByRole('searchbox', { name: /Search ETFs/i });
    fireEvent.change(search, { target: { value: 'NVDA' } });
    expect(screen.getByText('No ETFs match')).toBeInTheDocument();
    fireEvent.keyDown(search, { key: 'Escape' });
    expect(search).toHaveValue('');

    // Detail Sheet stepper, 52W range bar, and clickable metric jump to ColumnFilterSheet
    fireEvent.click(screen.getByRole('button', { name: /Inspect BND,/ }));
    const detail = screen.getByRole('dialog', { name: 'BND' });
    expect(within(detail).getByLabelText(/52-week range position/i)).toBeInTheDocument();
    expect(within(detail).getByRole('button', { name: /Next ticker/ })).toBeInTheDocument();
    fireEvent.click(within(detail).getByRole('button', { name: /YTD/ }));
    expect(screen.getByRole('dialog', { name: 'Filter: YTD' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Done/ }));

    // 1-tap Quick Screen in FiltersSheet
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    const fDialog = screen.getByRole('dialog', { name: 'Filters' });
    fireEvent.click(within(fDialog).getByRole('button', { name: 'Leaders' }));
    fireEvent.click(within(fDialog).getByRole('button', { name: /Show \d+ results/ }));
    expect(screen.getByRole('button', { name: /Remove filter YTD ≥ SPY/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));

    // Cards view 1-tap Pin button
    fireEvent.click(screen.getByRole('button', { name: /Switch to cards view/i }));
    const pinBtn = screen.getByRole('button', { name: 'Pin BND' });
    fireEvent.click(pinBtn);
    expect(screen.getByRole('button', { name: 'Unpin BND' })).toBeInTheDocument();

    // Clickable marquee item opens Detail Sheet
    fireEvent.click(screen.getByRole('button', { name: 'Inspect BTC' }));
    expect(screen.getByRole('dialog', { name: 'BTC-USD' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close BTC-USD' }));
  });

  it('hydrates view state cleanly from shareable URL query parameters', async () => {
    window.history.replaceState({}, '', '/stonks?p=movingAverages&v=cards');
    render(<StonksApp />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Moving Averages/ })).toHaveAttribute('aria-current', 'page');
    });
    expect(screen.getByRole('button', { name: /Switch to table view/i })).toBeInTheDocument();
  });
});
