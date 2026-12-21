/**
 * Canonical Stonks symbol universe: a flat watchlist of ETFs with $100B+ AUM
 * (verified via live Yahoo Finance `netAssets` on 2026-12-21), plus hidden
 * background symbols kept for the marquee and Stat Trends calculations.
 */

export const YTD_START_PRICE_OVERRIDES = {
  SPCX: 135.0,
  ANT: 83.0,
};

export const TOP_100B_ETFS = [
  'VTI', 'VOO', 'IVV', 'SPY', 'VXUS',
  'QQQ', 'BND', 'VUG', 'VEA', 'VTV',
  'VO', 'IEFA', 'SPYM', 'VB', 'VWO',
  'VGT', 'IEMG', 'AGG', 'VIG', 'BNDX',
  'SCHD', 'SGOV', 'IJH', 'GLD', 'IWF',
  'XLK', 'QQQM', 'RSP', 'IJR', 'VT',
];

export const WATCHLIST_SYMBOLS = TOP_100B_ETFS;

// Retained strictly for Stat Trends breadth/spread calculations (not shown in the watchlist).
export const SECTOR_ETFS = [
  'XLK', 'XLF', 'XLE', 'XLV', 'XLI',
  'XLC', 'XLY', 'XLU', 'XLP', 'XLRE',
  'XLB',
];

// Retained strictly for Stat Trends $100B+ breadth, median YTD, and Stocks Bear metrics.
export const MEGA_CAP_EQUITIES = [
  'AAPL', 'ABBV', 'ABNB', 'ABT', 'ACN', 'ADI', 'ADP', 'AMAT', 'AMD', 'AMGN', 'AMZN', 'ANET', 'ANT',
  'APH', 'APP', 'ARM', 'ASML', 'AVGO', 'AXP', 'AZN', 'BA', 'BABA', 'BAC', 'BBVA', 'BHP', 'BKNG',
  'BLK', 'BMO', 'BMY', 'BNS', 'BNY', 'BP', 'BRK-B', 'BTI', 'BUD', 'C', 'CAT', 'CB', 'CM', 'CME',
  'COF', 'COP', 'COST', 'CRM', 'CRWD', 'CSCO', 'CVS', 'CVX', 'DE', 'DELL', 'DHR', 'DIS', 'DUK',
  'ENB', 'EQIX', 'EQNR', 'ETN', 'GE', 'GEV', 'GILD', 'GMBXF', 'GOOG', 'GOOGL', 'GS', 'GSK', 'HCA',
  'HD', 'HDB', 'HSBC', 'IBM', 'IBN', 'INTC', 'ISRG', 'JNJ', 'JPM', 'KLAC', 'KO', 'LIN', 'LLY',
  'LMT', 'LOW', 'LRCX', 'MA', 'MAR', 'MCD', 'MCK', 'MDT', 'META', 'MFG', 'MO', 'MPC', 'MRK',
  'MRVL', 'MS', 'MSFT', 'MU', 'MUFG', 'NEE', 'NEM', 'NET', 'NFLX', 'NVDA', 'NVO', 'NVS', 'ORCL',
  'PANW', 'PBR', 'PDD', 'PEP', 'PFE', 'PG', 'PGR', 'PH', 'PLD', 'PLTR', 'PM', 'PSX', 'QCOM',
  'REGN', 'RIO', 'RTX', 'RY', 'SAN', 'SAP', 'SBUX', 'SCCO', 'SCHW', 'SHEL', 'SHOP', 'SKHY',
  'SMFG', 'SNDK', 'SNY', 'SO', 'SONY', 'SPCX', 'SPGI', 'SPOT', 'STX', 'SYK', 'T', 'TD', 'TJX',
  'TM', 'TMO', 'TMUS', 'TSLA', 'TSM', 'TTE', 'TXN', 'UBER', 'UBS', 'UL', 'UNH', 'UNP', 'V', 'VLO',
  'VRTX', 'VZ', 'WDC', 'WELL', 'WFC', 'WMB', 'WMT', 'XOM',
];

export const BENCHMARK_SYMBOL = 'SPY';
export const DEFAULT_HIGHLIGHTED_SYMBOLS = ['SPY', 'XLK'];

export const DEFAULT_INDEX_SYMBOLS = [
  { symbol: '^GSPC', displayName: 'SPX' },
  { symbol: '^DJI', displayName: 'DJI' },
  { symbol: '^IXIC', displayName: 'NDX' },
  { symbol: '^VIX', displayName: 'VIX' },
  { symbol: '^RUT', displayName: 'RUT' },
  { symbol: 'GLD', displayName: 'GLD' },
  { symbol: 'BTC-USD', displayName: 'BTC' },
];

export const DEFAULT_ALWAYS_OPEN_MARKETS = [
  { symbol: 'BTC-USD', displayName: 'BTC' },
  { symbol: 'ETH-USD', displayName: 'ETH' },
  { symbol: 'SOL-USD', displayName: 'SOL' },
  { symbol: 'DOGE-USD', displayName: 'DOGE' },
  { symbol: 'XRP-USD', displayName: 'XRP' },
];

/**
 * Complete deduplicated fetch universe for the data pipeline and live API:
 * watchlist ETFs + Stat Trends background symbols + marquee indices/crypto.
 */
export const ALL_UNIVERSE_SYMBOLS = [...new Set([
  ...TOP_100B_ETFS,
  ...SECTOR_ETFS,
  ...MEGA_CAP_EQUITIES,
  ...DEFAULT_INDEX_SYMBOLS.map((item) => item.symbol),
  ...DEFAULT_ALWAYS_OPEN_MARKETS.map((item) => item.symbol),
])].sort();
