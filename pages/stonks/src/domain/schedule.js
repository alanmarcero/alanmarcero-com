/**
 * NYSE Market Schedule, Eastern-time clock math, holiday calendar, and trading-day arithmetic.
 * Ported directly from StockTicker-macOS (MarketSchedule.swift & StockData.swift TradingHours).
 */

export const TRADING_HOURS = {
  preMarketOpen: 4 * 60,      // 4:00 AM ET
  marketOpen: 9 * 60 + 30,    // 9:30 AM ET
  marketClose: 16 * 60,       // 4:00 PM ET
  earlyClose: 13 * 60,        // 1:00 PM ET
  afterHoursClose: 20 * 60,   // 8:00 PM ET
  nearZeroThreshold: 0.005,
};

export const SECONDS_PER_DAY = 86400;

export const MARKET_STATE = {
  PRE_MARKET: 'Pre-Market',
  OPEN: 'Open',
  AFTER_HOURS: 'After-Hours',
  CLOSED: 'Closed',
};

export const SCHEDULE_STRINGS = {
  preMarket: '4:00 AM - 9:30 AM ET',
  regular: '9:30 AM - 4:00 PM ET',
  earlyClose: '9:30 AM - 1:00 PM ET',
  afterHours: '4:00 PM - 8:00 PM ET',
};

const EASTERN_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  weekday: 'short',
});

const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/**
 * Extract America/New_York calendar components for a Date.
 */
export function getEasternParts(date) {
  const parts = EASTERN_FORMATTER.formatToParts(date);
  const map = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    second: Number(map.second),
    weekday: WEEKDAY_INDEX[map.weekday], // 0=Sun .. 6=Sat
  };
}

/**
 * Format YYYY-MM-DD key in Eastern Time.
 */
export function easternDayKey(date) {
  const p = getEasternParts(date);
  return `${String(p.year).padStart(4, '0')}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

export function minutesIntoEasternDay(date) {
  const p = getEasternParts(date);
  return p.hour * 60 + p.minute;
}

/**
 * Convert an Eastern wall-clock (year, month, day, hour, minute) into an exact UTC Date.
 * Uses two-pass offset convergence to handle DST transitions cleanly.
 */
export function easternWallDate(year, month, day, hour = 0, minute = 0) {
  let guess = Date.UTC(year, month - 1, day, hour + 5, minute, 0);
  for (let i = 0; i < 2; i += 1) {
    const p = getEasternParts(new Date(guess));
    const gotUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0);
    const wantUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
    guess += wantUtc - gotUtc;
  }
  return new Date(guess);
}

function dayKeyFromYMD(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function weekdayOfYMD(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function addDaysYMD(year, month, day, delta) {
  const d = new Date(Date.UTC(year, month - 1, day + delta));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

function nthWeekdayYMD(nth, targetWeekday, month, year) {
  if (nth > 0) {
    const firstW = weekdayOfYMD(year, month, 1);
    const offset = (targetWeekday - firstW + 7) % 7;
    return { year, month, day: 1 + offset + (nth - 1) * 7 };
  }
  // Last weekday of month
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const lastW = weekdayOfYMD(year, month, lastDay);
  const back = (lastW - targetWeekday + 7) % 7;
  return { year, month, day: lastDay - back };
}

function calculateGoodFridayYMD(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return addDaysYMD(year, month, day, -2);
}

const holidayCache = new Map();

export function getHolidaysForYear(year) {
  if (holidayCache.has(year)) return holidayCache.get(year);

  const list = [];
  const addObserved = (month, day, name, keepOnlySameYear = false) => {
    const w = weekdayOfYMD(year, month, day);
    let target = { year, month, day };
    let label = name;
    if (w === 0) {
      target = addDaysYMD(year, month, day, 1);
      label = `${name} (Observed)`;
    } else if (w === 6) {
      target = addDaysYMD(year, month, day, -1);
      label = `${name} (Observed)`;
    }
    if (keepOnlySameYear && target.year !== year) return;
    list.push({ ...target, key: dayKeyFromYMD(target.year, target.month, target.day), name: label, earlyClose: false });
  };

  addObserved(1, 1, "New Year's Day", true);
  addObserved(6, 19, 'Juneteenth');
  addObserved(7, 4, 'Independence Day');
  addObserved(12, 25, 'Christmas Day');

  const floating = [
    [nthWeekdayYMD(3, 1, 1, year), 'Martin Luther King Jr. Day'],
    [nthWeekdayYMD(3, 1, 2, year), "Presidents' Day"],
    [calculateGoodFridayYMD(year), 'Good Friday'],
    [nthWeekdayYMD(-1, 1, 5, year), 'Memorial Day'],
    [nthWeekdayYMD(1, 1, 9, year), 'Labor Day'],
    [nthWeekdayYMD(4, 4, 11, year), 'Thanksgiving Day'],
  ];
  for (const [ymd, name] of floating) {
    list.push({ ...ymd, key: dayKeyFromYMD(ymd.year, ymd.month, ymd.day), name, earlyClose: false });
  }

  // Early close July 3 if July 4 is Tue-Fri
  const july4W = weekdayOfYMD(year, 7, 4);
  if (july4W >= 2 && july4W <= 5) {
    list.push({ year, month: 7, day: 3, key: dayKeyFromYMD(year, 7, 3), name: 'Day Before Independence Day', earlyClose: true });
  }

  // Day After Thanksgiving (Black Friday)
  const tg = nthWeekdayYMD(4, 4, 11, year);
  const bf = addDaysYMD(tg.year, tg.month, tg.day, 1);
  list.push({ ...bf, key: dayKeyFromYMD(bf.year, bf.month, bf.day), name: 'Day After Thanksgiving', earlyClose: true });

  // Christmas Eve early close if Mon-Fri and Dec 25 is not Saturday
  const dec24W = weekdayOfYMD(year, 12, 24);
  const dec25W = weekdayOfYMD(year, 12, 25);
  if (dec24W >= 1 && dec24W <= 5 && dec25W !== 6) {
    list.push({ year, month: 12, day: 24, key: dayKeyFromYMD(year, 12, 24), name: 'Christmas Eve', earlyClose: true });
  }

  if (year === 2025) {
    list.push({ year: 2025, month: 1, day: 9, key: '2025-01-09', name: 'National Day of Mourning', earlyClose: false });
  }

  list.sort((a, b) => a.key.localeCompare(b.key));
  holidayCache.set(year, list);
  return list;
}

function calculateMarketStateFromMinutes(minutes, earlyClose) {
  const closeMinutes = earlyClose ? TRADING_HOURS.earlyClose : TRADING_HOURS.marketClose;
  if (minutes < TRADING_HOURS.preMarketOpen) return MARKET_STATE.CLOSED;
  if (minutes < TRADING_HOURS.marketOpen) return MARKET_STATE.PRE_MARKET;
  if (minutes < closeMinutes) return MARKET_STATE.OPEN;
  if (!earlyClose && minutes < TRADING_HOURS.afterHoursClose) return MARKET_STATE.AFTER_HOURS;
  return MARKET_STATE.CLOSED;
}

function scheduleStringForState(state, earlyClose) {
  if (state === MARKET_STATE.PRE_MARKET) return SCHEDULE_STRINGS.preMarket;
  if (state === MARKET_STATE.AFTER_HOURS) return SCHEDULE_STRINGS.afterHours;
  return earlyClose ? SCHEDULE_STRINGS.earlyClose : SCHEDULE_STRINGS.regular;
}

export function marketStateFromYahoo(yahooState) {
  switch ((yahooState || '').toUpperCase()) {
    case 'PRE':
    case 'PREPRE':
      return MARKET_STATE.PRE_MARKET;
    case 'REGULAR':
      return MARKET_STATE.OPEN;
    case 'POST':
    case 'POSTPOST':
      return MARKET_STATE.AFTER_HOURS;
    default:
      return MARKET_STATE.CLOSED;
  }
}

export function resolveMarketState(localState, yahooStateRaw) {
  if (!yahooStateRaw) return localState;
  const yahooState = marketStateFromYahoo(yahooStateRaw);
  const localWins = localState === MARKET_STATE.OPEN
    || localState === MARKET_STATE.PRE_MARKET
    || localState === MARKET_STATE.AFTER_HOURS;
  return localWins ? localState : yahooState;
}

export function getDaySchedule(date = new Date()) {
  const p = getEasternParts(date);
  if (p.weekday === 0 || p.weekday === 6) {
    return {
      state: MARKET_STATE.CLOSED,
      schedule: 'Closed - Weekend',
      holidayName: null,
      earlyClose: false,
      closedAllDay: true,
    };
  }
  const key = dayKeyFromYMD(p.year, p.month, p.day);
  const holiday = getHolidaysForYear(p.year).find((h) => h.key === key);
  const minutes = p.hour * 60 + p.minute;

  if (!holiday) {
    const state = calculateMarketStateFromMinutes(minutes, false);
    return {
      state,
      schedule: scheduleStringForState(state, false),
      holidayName: null,
      earlyClose: false,
      closedAllDay: false,
    };
  }
  if (holiday.earlyClose) {
    const state = calculateMarketStateFromMinutes(minutes, true);
    return {
      state,
      schedule: scheduleStringForState(state, true),
      holidayName: holiday.name,
      earlyClose: true,
      closedAllDay: false,
    };
  }
  return {
    state: MARKET_STATE.CLOSED,
    schedule: 'Closed',
    holidayName: holiday.name,
    earlyClose: false,
    closedAllDay: true,
  };
}

export function formatCountdownShort(seconds) {
  const totalMinutes = Math.floor(seconds / 60);
  if (totalMinutes < 1) return '<1m';
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  if (hours < 24) return `${hours}h ${totalMinutes % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

export function nextRegularOpen(after = new Date()) {
  const base = getEasternParts(after);
  for (let offset = 0; offset <= 10; offset += 1) {
    const ymd = addDaysYMD(base.year, base.month, base.day, offset);
    const openDate = easternWallDate(ymd.year, ymd.month, ymd.day, 9, 30);
    if (openDate <= after) continue;
    if (!getDaySchedule(openDate).closedAllDay) return openDate;
  }
  return null;
}

export function nextMarketTransition(now = new Date()) {
  const day = getDaySchedule(now);
  const p = getEasternParts(now);
  const minutes = p.hour * 60 + p.minute;

  if (!day.closedAllDay) {
    if (minutes < TRADING_HOURS.marketOpen) {
      return { label: 'opens', date: easternWallDate(p.year, p.month, p.day, 9, 30) };
    }
    const closeMin = day.earlyClose ? TRADING_HOURS.earlyClose : TRADING_HOURS.marketClose;
    if (minutes < closeMin) {
      return { label: 'closes', date: easternWallDate(p.year, p.month, p.day, Math.floor(closeMin / 60), closeMin % 60) };
    }
    if (!day.earlyClose && minutes < TRADING_HOURS.afterHoursClose) {
      return { label: 'after-hours ends', date: easternWallDate(p.year, p.month, p.day, 20, 0) };
    }
  }
  const nextOpen = nextRegularOpen(now);
  return nextOpen ? { label: 'opens', date: nextOpen } : null;
}

export function nextTransitionText(now = new Date()) {
  const transition = nextMarketTransition(now);
  if (!transition) return null;
  const remainingSec = (transition.date.getTime() - now.getTime()) / 1000;
  return `${transition.label} in ${formatCountdownShort(remainingSec)}`;
}

export function mostRecentClose(atOrBefore = new Date()) {
  const base = getEasternParts(atOrBefore);
  for (let offset = 0; offset <= 10; offset += 1) {
    const ymd = addDaysYMD(base.year, base.month, base.day, -offset);
    const probe = easternWallDate(ymd.year, ymd.month, ymd.day, 12, 0);
    const sched = getDaySchedule(probe);
    if (sched.closedAllDay) continue;
    const closeMin = sched.earlyClose ? TRADING_HOURS.earlyClose : TRADING_HOURS.marketClose;
    const closeDate = easternWallDate(ymd.year, ymd.month, ymd.day, Math.floor(closeMin / 60), closeMin % 60);
    if (closeDate <= atOrBefore) return closeDate;
  }
  return null;
}

/**
 * Trading days strictly after start's Eastern date through end's Eastern date.
 * O(years spanned), matching MarketSchedule.tradingDays(from:to:).
 */
export function tradingDaysBetween(start, end) {
  const s = getEasternParts(start);
  const e = getEasternParts(end);
  const startUtc = Date.UTC(s.year, s.month - 1, s.day);
  const endUtc = Date.UTC(e.year, e.month - 1, e.day);
  const span = Math.round((endUtc - startUtc) / (SECONDS_PER_DAY * 1000));
  if (span <= 0) return 0;

  const wholeWeeks = Math.floor(span / 7);
  let weekdays = wholeWeeks * 5;
  const remStart = wholeWeeks * 7;
  for (let i = 0; i < span % 7; i += 1) {
    const w = new Date(startUtc + (remStart + i + 1) * SECONDS_PER_DAY * 1000).getUTCDay();
    if (w !== 0 && w !== 6) weekdays += 1;
  }

  let holidayCount = 0;
  for (let y = s.year; y <= e.year; y += 1) {
    for (const h of getHolidaysForYear(y)) {
      if (h.earlyClose) continue;
      const hUtc = Date.UTC(h.year, h.month - 1, h.day);
      const w = new Date(hUtc).getUTCDay();
      if (hUtc > startUtc && hUtc <= endUtc && w !== 0 && w !== 6) {
        holidayCount += 1;
      }
    }
  }
  return Math.max(weekdays - holidayCount, 0);
}

export function isCurrentWeekComplete(now = new Date()) {
  const p = getEasternParts(now);
  if (p.weekday === 0 || p.weekday === 6) return true;
  if (p.weekday !== 5) return false;
  return (p.hour * 60 + p.minute) >= TRADING_HOURS.marketClose;
}
