/**
 * Canonical Stonks symbol universe, bundled watchlist sources, and list-membership overlay.
 * Ported directly from StockTicker-macOS (WatchlistSource, TickerConfig, *Equities, *ETFs).
 */

export const YTD_START_PRICE_OVERRIDES = {
  SPCX: 135.0,
  ANT: 83.0,
};

export const SECTOR_ETFS = [
  'XLK', 'XLF', 'XLE', 'XLV', 'XLI',
  'XLC', 'XLY', 'XLU', 'XLP', 'XLRE',
  'XLB',
];

export const MARKET_ETFS = [
  'SPY', 'QQQ', 'DIA', 'XLK', 'XLV', 'XLF', 'XLY', 'XLC', 'XLI', 'XLP', 'XLE', 'XLU', 'XLRE', 'XLB',
  'XSD', 'XBI', 'IWM', 'XOP', 'SMH', 'IGV', 'MAGS', 'XMAG', 'MGK', 'IBIT', 'ETHA',
  'CQQQ', 'VTV', 'GLD', 'SLV', 'USO', 'BND',
];

export const TOP_AUM_ETFS = [
  'SPY', 'QQQ', 'VEA', 'VTV', 'BND',
  'VXUS', 'GLD', 'XLK', 'VWO', 'VO',
  'RSP', 'SPXT', 'VYM', 'VTI', 'VUG',
];

export const TOP_VOL_ETFS = [
  'SPY', 'QQQ', 'IWM', 'IBIT', 'SMH',
  'KWEB', 'IGV', 'ETHA',
];

export const VANGUARD_ETFS = [
  'VEA', 'VTV', 'BND', 'VXUS', 'VWO',
  'VO', 'VYM', 'VT', 'MGK', 'VGK',
  'VYMI', 'VSS', 'VIGI', 'VPL', 'VTI', 'VUG',
];

export const COMMODITY_ETFS = [
  'GLD', 'GNR', 'SLV', 'PPLT', 'PALL',
  'GDX', 'COPX', 'XME',
];

export const SOFTWARE_EQUITIES = [
  'IGV',
  'ORCL', 'MSFT', 'PANW', 'PLTR', 'CRWD',
  'CRM', 'APP', 'NOW', 'ADBE', 'FTNT',
  'DDOG', 'CQQQ', 'NET', 'NFLX', 'SHOP',
  'SNOW', 'UBER',
];

export const CRYPTO_ETFS = [
  'IBIT', 'ETHA', 'BSOL', 'XRP', 'DOJE',
];

export const RESTAURANT_EQUITIES = [
  'MCD', 'SBUX', 'TOST',
];

export const SPACE_EQUITIES = [
  'NASA', 'SPCX',
];

export const RANDOM_EQUITIES = [
  'CHAT', 'CQQQ', 'DRAM', 'EWY', 'EWZ',
  'IHI', 'LIT', 'OIH', 'PNC', 'RAAX',
  'SAMT', 'TAN', 'WSM',
];

export const THEMATIC_ETFS = [
  'IVES', 'GRNY', 'GRNI', 'GRNJ', 'JOET',
  'ARKK', 'ARKF', 'ARKG', 'MAGS', 'NCLD', 'XMAG',
];

export const AI_EQUITIES = [
  'AIQ', 'BOTZ', 'QTUM', 'WTAI', 'CQQQ', 'IVES', 'CHAT', 'DRAM', 'NCLD', 'EWY', 'SPCX', 'SMH', 'XSD',
  'NVDA', 'AVGO', 'AMD', 'TSM', 'ARM', 'MU', 'MRVL', 'QCOM', 'TXN', 'ADI',
  'ASML', 'AMAT', 'LRCX', 'KLAC',
  'ANET', 'DELL', 'APH', 'GLW', 'CSCO', 'STX', 'WDC', 'SNDK', 'SMCI',
  'VRT', 'ETN', 'GEV', 'PWR', 'EQIX', 'NEE',
  'MSFT', 'GOOGL', 'AMZN', 'META', 'ORCL', 'IBM', 'CRWV', 'NBIS', 'ANT',
  'PLTR', 'NOW', 'CRM', 'SNOW', 'PANW', 'CRWD', 'DDOG', 'NET', 'APP',
];

export const INTERNATIONAL_EQUITIES = [
  'SPDW', 'SPEM', 'FEZ', 'CWI',
  'AEM', 'AMX', 'AZN',
  'BABA', 'BAM', 'BBVA', 'BCS', 'BHP', 'BMO', 'BN', 'BNS', 'BP', 'BTI', 'BUD',
  'CM', 'CNI', 'CNQ', 'CP',
  'E', 'ENB', 'EQNR',
  'GMBXF', 'GSK',
  'HDB', 'HSBC',
  'ING', 'ITUB',
  'LYG',
  'MELI', 'MFG', 'MUFG',
  'NGG', 'NTES', 'NU', 'NVO', 'NVS',
  'PBR', 'PDD',
  'RACE', 'RIO', 'RY',
  'SAN', 'SAP', 'SHEL', 'SKHY', 'SMFG', 'SNY', 'SONY', 'SPOT', 'SU',
  'TD', 'TM', 'TTE',
  'UBS', 'UL',
];

export const ALWAYS_IN_EQUITIES = [
  'GLD', 'XLV', 'VEA', 'XLK', 'CQQQ', 'BRK-B',
  'IBIT', 'XLE', 'SPY', 'QQQ', 'XLI', 'SMH',
];

export const DEGEN_EQUITIES = [
  'APP', 'CVNA', 'NVDA', 'PLTR', 'TSLA',
  'MEME', 'MU', 'MRVL', 'WDC', 'SNDK',
];

export const ASIA_EQUITIES = [
  'BABA', 'PDD', 'TCEHY', 'NTES',
  'TSM',
  'SKHY',
  'TM', 'SONY', 'MUFG', 'SMFG',
  'HDB', 'IBN',
  'CQQQ', 'KWEB', 'FXI', 'ASHR', 'EWT', 'EWY', 'EWJ', 'INDA', 'EWH', 'EWS', 'AAXJ',
];

export const ARK_EQUITIES = [
  'ARKK', 'ARKW', 'ARKG', 'ARKQ', 'ARKF', 'ARKX', 'PRNT', 'IZRL', 'ARKB',
];

export const SEMI_EQUITIES = [
  'SMH', 'SOXX', 'XSD',
  'NVDA', 'TSM', 'AVGO', 'MU',
  'AMD', 'ASML', 'INTC', 'LRCX', 'AMAT', 'ARM', 'KLAC', 'TXN', 'MRVL', 'ADI', 'QCOM',
  'ASX', 'CDNS', 'SNPS', 'MPWR', 'TER', 'NXPI', 'UMC', 'ALAB', 'STM', 'CBRS', 'CRDO', 'MCHP',
  'ON', 'FSLR', 'ENTG', 'MTSI', 'SITM', 'IONQ', 'LSCC', 'SMTC', 'NVMI', 'SWKS',
];

export const CRUSHED_BIG_NAMES_EQUITIES = [
  'MCD', 'LOW', 'HD', 'PEP', 'NFLX', 'DIS', 'UBER',
  'AXP', 'TJX', 'BKNG', 'IBM', 'PG', 'WMT',
  'ADBE', 'NOW', 'UNH', 'NVO', 'ON', 'GLW', 'UPS', 'TGT',
  'T', 'TMUS', 'VZ', 'NKE', 'EL', 'CELH',
  'ABT', 'ACN', 'AEM', 'AMAT', 'APP', 'ARM', 'AVGO', 'AZN', 'BA', 'BABA',
  'BAC', 'BCS', 'BN', 'BX', 'CAT', 'CDNS', 'CEG', 'COF', 'CRM', 'DASH',
  'DHR', 'ELV', 'GEV', 'GS', 'GSK', 'HDB', 'HOOD', 'HWM', 'INTC', 'INTU',
  'ISRG', 'KKR', 'KLAC', 'LMT', 'LRCX', 'MELI', 'MRSH', 'MRVL', 'MS', 'MU',
  'NEE', 'NTES', 'ORCL', 'PDD', 'PGR', 'QCOM', 'REGN', 'SAP', 'SKHY', 'SNDK',
  'SNPS', 'SNY', 'SPCX', 'SPGI', 'SPOT', 'STX', 'SYK', 'TCEHY', 'TM', 'TSLA',
  'VRT', 'WDC',
];

export const SP_SECTOR_EQUITIES = {
  informationTechnology: [
    'XLK', 'XLC',
    'AAPL', 'ACN', 'ADBE', 'ADI', 'AMAT', 'AMD', 'ANET', 'APH', 'APP', 'AVGO', 'CRM', 'CRWD',
    'CMCSA', 'CSCO', 'DELL', 'FTNT', 'GLW', 'GOOG', 'GOOGL', 'HPE', 'IBM', 'INTC', 'INTU', 'KLAC',
    'LITE', 'LRCX', 'META', 'MSFT', 'MSI', 'MU', 'NFLX', 'NOW', 'NVDA', 'ORCL', 'PANW', 'PLTR', 'QCOM',
    'SNDK', 'STX', 'TXN', 'WDC',
  ],
  healthCare: [
    'XLV', 'XBI',
    'ABBV', 'ABT', 'AMGN', 'BMY', 'CI', 'CVS', 'DHR', 'ELV', 'GILD', 'HCA', 'ISRG', 'JNJ', 'LLY',
    'MCK', 'MDT', 'MRK', 'MRNA', 'PFE', 'REGN', 'SYK', 'TMO', 'UNH', 'VRTX',
  ],
  financials: [
    'XLF', 'KRE', 'KIE',
    'AXP', 'BAC', 'BLK', 'BNY', 'BRK-B', 'BX', 'C', 'CB', 'CME', 'COF', 'GS', 'HOOD', 'IBKR',
    'ICE', 'JPM', 'KKR', 'MA', 'MCO', 'MRSH', 'MS', 'PGR', 'SCHW', 'SPGI', 'TRV', 'USB', 'V',
    'WFC',
  ],
  consumerDiscretionary: [
    'XLY',
    'ABNB', 'AMZN', 'BKNG', 'DASH', 'HD', 'HLT', 'LOW', 'MAR', 'MCD', 'RCL', 'SBUX', 'TJX', 'TSLA',
  ],
  industrials: [
    'XLI',
    'ADP', 'BA', 'BE', 'CAT', 'CSX', 'CTAS', 'DE', 'EMR', 'ETN', 'GD', 'GE', 'GEV', 'HWM',
    'ITW', 'JCI', 'LMT', 'MMM', 'NOC', 'PH', 'PWR', 'RSG', 'RTX', 'TT', 'UBER', 'UNP', 'VRT', 'WM',
  ],
  consumerStaples: [
    'XLP',
    'CL', 'COST', 'KO', 'MDLZ', 'MNST', 'MO', 'PEP', 'PG', 'PM', 'WMT',
  ],
  energy: [
    'XLE', 'XOP',
    'COP', 'CVX', 'EOG', 'EPD', 'MPC', 'PSX', 'VLO', 'WMB', 'XOM',
  ],
  utilities: [
    'XLU',
    'CEG', 'DUK', 'NEE', 'SO',
  ],
  realEstate: [
    'XLRE',
    'AMT', 'EQIX', 'PLD', 'SPG', 'WELL',
  ],
  materials: [
    'XLB',
    'CTVA', 'ECL', 'FCX', 'LIN', 'NEM', 'SCCO', 'SHW',
  ],
};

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

export const WATCHLIST_SOURCES = [
  // ETFs lane
  { id: 'marketETFs', name: 'Market ETFs', group: 'ETFs', symbols: MARKET_ETFS },
  { id: 'topAUMETFs', name: 'Top AUM ETFs', group: 'ETFs', symbols: TOP_AUM_ETFS },
  { id: 'topVolETFs', name: 'Top Vol ETFs', group: 'ETFs', symbols: TOP_VOL_ETFS },
  { id: 'sectorETFs', name: 'Sectors', group: 'ETFs', symbols: SECTOR_ETFS },
  { id: 'vanguardETFs', name: 'Vanguard', group: 'ETFs', symbols: VANGUARD_ETFS },
  { id: 'commodities', name: 'Commodities', group: 'ETFs', symbols: COMMODITY_ETFS },
  // Sectors lane (10 S&P GICS sectors)
  { id: 'informationTechnology', name: 'Tech', group: 'Sectors', symbols: SP_SECTOR_EQUITIES.informationTechnology },
  { id: 'healthCare', name: 'Health Care', group: 'Sectors', symbols: SP_SECTOR_EQUITIES.healthCare },
  { id: 'financials', name: 'Financials', group: 'Sectors', symbols: SP_SECTOR_EQUITIES.financials },
  { id: 'consumerDiscretionary', name: 'Cons Disc', group: 'Sectors', symbols: SP_SECTOR_EQUITIES.consumerDiscretionary },
  { id: 'industrials', name: 'Industrials', group: 'Sectors', symbols: SP_SECTOR_EQUITIES.industrials },
  { id: 'consumerStaples', name: 'Staples', group: 'Sectors', symbols: SP_SECTOR_EQUITIES.consumerStaples },
  { id: 'energy', name: 'Energy', group: 'Sectors', symbols: SP_SECTOR_EQUITIES.energy },
  { id: 'utilities', name: 'Utilities', group: 'Sectors', symbols: SP_SECTOR_EQUITIES.utilities },
  { id: 'realEstate', name: 'Real Estate', group: 'Sectors', symbols: SP_SECTOR_EQUITIES.realEstate },
  { id: 'materials', name: 'Materials', group: 'Sectors', symbols: SP_SECTOR_EQUITIES.materials },
  // Themes lane (14 curated themes)
  { id: 'alwaysIn', name: 'Always In', group: 'Themes', symbols: ALWAYS_IN_EQUITIES },
  { id: 'semis', name: 'Semis', group: 'Themes', symbols: SEMI_EQUITIES },
  { id: 'crushedBigNames', name: 'Crushed Big Names', group: 'Themes', symbols: CRUSHED_BIG_NAMES_EQUITIES },
  { id: 'degen', name: 'Degen', group: 'Themes', symbols: DEGEN_EQUITIES },
  { id: 'asia', name: 'Asia', group: 'Themes', symbols: ASIA_EQUITIES },
  { id: 'ark', name: 'ARK', group: 'Themes', symbols: ARK_EQUITIES },
  { id: 'software', name: 'Software', group: 'Themes', symbols: SOFTWARE_EQUITIES },
  { id: 'coins', name: 'Coins', group: 'Themes', symbols: CRYPTO_ETFS },
  { id: 'restaurants', name: 'Restaurants', group: 'Themes', symbols: RESTAURANT_EQUITIES },
  { id: 'space', name: 'Space', group: 'Themes', symbols: SPACE_EQUITIES },
  { id: 'random', name: 'Random', group: 'Themes', symbols: RANDOM_EQUITIES },
  { id: 'thematic', name: 'Thematic', group: 'Themes', symbols: THEMATIC_ETFS },
  { id: 'ai', name: 'AI', group: 'Themes', symbols: AI_EQUITIES },
  { id: 'international', name: 'International', group: 'Themes', symbols: INTERNATIONAL_EQUITIES },
];

export const SOURCE_BY_ID = Object.fromEntries(WATCHLIST_SOURCES.map((s) => [s.id, s]));

export const SOURCE_GROUPS = ['ETFs', 'Sectors', 'Themes'].map((group) => ({
  label: group,
  sources: WATCHLIST_SOURCES.filter((s) => s.group === group),
}));

export const DEFAULT_SOURCE_IDS = ['alwaysIn', 'marketETFs'];
export const ALL_SOURCE_IDS = WATCHLIST_SOURCES.map((s) => s.id);

export const BENCHMARK_SYMBOL = 'SPY';
export const DEFAULT_ALWAYS_SHOWN_SYMBOLS = ['SPY', 'QQQ', 'SMH', 'DIA', 'IWM', 'GLD', 'USO', 'BND', 'IBIT'];
export const DEFAULT_HIGHLIGHTED_SYMBOLS = ['SPY', 'XLK', 'SMH', 'DIA', 'IWM', 'IBIT'];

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

export const SUPPORT_SYMBOLS = ['RSP', ...SECTOR_ETFS];

const COMPILED_LISTS_BY_SYMBOL = (() => {
  const map = new Map();
  for (const source of WATCHLIST_SOURCES) {
    for (const symbol of source.symbols) {
      if (!map.has(symbol)) map.set(symbol, new Set());
      map.get(symbol).add(source.id);
    }
  }
  return map;
})();

/**
 * Resolve symbols for a single source applying user's added/removed membership overlay.
 */
export function symbolsForSource(sourceId, membership = { added: {}, removed: {} }) {
  const source = SOURCE_BY_ID[sourceId];
  if (!source) return [];
  const removed = membership?.removed || {};
  const added = membership?.added || {};

  const kept = source.symbols.filter((sym) => !(removed[sym] || []).includes(sourceId));
  const keptSet = new Set(kept);
  const extra = Object.keys(added)
    .filter((sym) => !keptSet.has(sym) && (added[sym] || []).includes(sourceId))
    .sort();
  return [...kept, ...extra];
}

/**
 * Union of deduplicated symbols across enabled source IDs.
 */
export function symbolsForSources(sourceIds, membership = { added: {}, removed: {} }) {
  const activeSet = new Set(sourceIds);
  const seen = new Set();
  const out = [];
  for (const source of WATCHLIST_SOURCES) {
    if (!activeSet.has(source.id)) continue;
    for (const sym of symbolsForSource(source.id, membership)) {
      if (!seen.has(sym)) {
        seen.add(sym);
        out.push(sym);
      }
    }
  }
  return out;
}

/**
 * Which source IDs currently contain a symbol (bundled + user overlay).
 */
export function listsContainingSymbol(symbol, membership = { added: {}, removed: {} }) {
  const sym = symbol.toUpperCase();
  const result = new Set(COMPILED_LISTS_BY_SYMBOL.get(sym) || []);
  for (const id of membership?.removed?.[sym] || []) result.delete(id);
  for (const id of membership?.added?.[sym] || []) result.add(id);
  return [...result];
}

export function toggleSymbolInList(membership, symbol, sourceId) {
  const sym = symbol.toUpperCase();
  const current = listsContainingSymbol(sym, membership);
  const isMember = current.includes(sourceId);
  const nextAdded = { ...(membership?.added || {}) };
  const nextRemoved = { ...(membership?.removed || {}) };

  const removeFrom = (obj, key, val) => {
    const filtered = (obj[key] || []).filter((x) => x !== val);
    if (filtered.length) obj[key] = filtered;
    else delete obj[key];
  };
  const addTo = (obj, key, val) => {
    const arr = obj[key] || [];
    if (!arr.includes(val)) obj[key] = [...arr, val];
  };

  if (isMember) {
    removeFrom(nextAdded, sym, sourceId);
    if (COMPILED_LISTS_BY_SYMBOL.get(sym)?.has(sourceId)) {
      addTo(nextRemoved, sym, sourceId);
    }
  } else {
    removeFrom(nextRemoved, sym, sourceId);
    if (!COMPILED_LISTS_BY_SYMBOL.get(sym)?.has(sourceId)) {
      addTo(nextAdded, sym, sourceId);
    }
  }
  return { added: nextAdded, removed: nextRemoved };
}

/**
 * Complete deduplicated fetch universe: every bundled source symbol + MegaCap + indices + crypto + support + always-shown.
 */
export const ALL_UNIVERSE_SYMBOLS = (() => {
  const set = new Set();
  for (const source of WATCHLIST_SOURCES) {
    for (const s of source.symbols) set.add(s);
  }
  for (const s of MEGA_CAP_EQUITIES) set.add(s);
  for (const s of DEFAULT_ALWAYS_SHOWN_SYMBOLS) set.add(s);
  for (const s of DEFAULT_HIGHLIGHTED_SYMBOLS) set.add(s);
  for (const s of SUPPORT_SYMBOLS) set.add(s);
  for (const item of DEFAULT_INDEX_SYMBOLS) set.add(item.symbol);
  for (const item of DEFAULT_ALWAYS_OPEN_MARKETS) set.add(item.symbol);
  set.add('ANT');
  return [...set].sort();
})();

export const ALL_SOURCE_SYMBOLS = symbolsForSources(ALL_SOURCE_IDS);
