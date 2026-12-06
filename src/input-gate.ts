/**
 * Input gate: geography, China DST, true solar time, and confidence-tier
 * module gating. Everything here is deterministic and side-effect free.
 */

import { findCity } from './city-lookup.js';
import type { CityRecord } from './data/cities.js';
import { resolveBirthDate } from './lunar-input.js';
import type {
  BirthInput,
  ChinaDstWarning,
  ConfidenceTier,
  InputGateReport,
  InputSummary,
  ModuleGating,
  TrueSolarTimeInfo,
} from './types.js';

export { CITIES, type CityRecord } from './data/cities.js';
export { describeCity, findCity, type CityLookup } from './city-lookup.js';

/**
 * Resolve a city name to a record, or null when it is unknown or ambiguous.
 * Use findCity to tell the two cases apart.
 */
export function resolveCity(name: string): CityRecord | null {
  const result = findCity(name);
  return result.status === 'found' ? result.city : null;
}

/** Parse "+08:00" / "-0800" / "UTC+8" into signed minutes east of UTC. */
export function parseTzOffsetMinutes(tz: string): number {
  const normalized = tz.trim().toUpperCase().replace(/^UTC|^GMT/, '');
  const match = /^([+-])(\d{2}):?(\d{2})$/.exec(normalized);
  if (match) {
    const sign = match[1] === '-' ? -1 : 1;
    return sign * (Number(match[2]) * 60 + Number(match[3]));
  }
  const hoursOnly = /^([+-])(\d{1,2})$/.exec(normalized);
  if (hoursOnly) {
    const sign = hoursOnly[1] === '-' ? -1 : 1;
    return sign * Number(hoursOnly[2]) * 60;
  }
  throw new Error(`Unsupported timezone offset: ${tz} (expected e.g. "+08:00")`);
}

export function parseTzHours(tz: string): number {
  return parseTzOffsetMinutes(tz) / 60;
}

export interface CivilDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export function parseCivil(date: string, time?: string): CivilDateTime {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  if (!dateMatch) {
    throw new Error(`Invalid date "${date}" (expected YYYY-MM-DD)`);
  }
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error(`Invalid calendar date "${date}"`);
  }
  if (time === undefined) {
    return { year, month, day, hour: 0, minute: 0, second: 0 };
  }
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(time.trim());
  if (!timeMatch) {
    throw new Error(`Invalid time "${time}" (expected HH:MM)`);
  }
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  if (hour > 23 || minute > 59) {
    throw new Error(`Invalid clock time "${time}"`);
  }
  return { year, month, day, hour, minute, second: 0 };
}

/** Convert a civil clock reading with a fixed offset into the UTC instant. */
export function toUtcDate(civil: CivilDateTime, tzOffsetMinutes: number): Date {
  const utcMs =
    Date.UTC(civil.year, civil.month - 1, civil.day, civil.hour, civil.minute, civil.second) -
    tzOffsetMinutes * 60_000;
  return new Date(utcMs);
}

export function dayOfYear(civil: CivilDateTime): number {
  const start = Date.UTC(civil.year, 0, 1);
  const current = Date.UTC(civil.year, civil.month - 1, civil.day);
  return Math.floor((current - start) / 86_400_000) + 1;
}

/**
 * Equation of time in minutes, NOAA/Spencer approximation.
 * Declared accuracy is about half a minute across the year.
 */
export function equationOfTimeMinutes(civil: CivilDateTime): number {
  const n = dayOfYear(civil);
  const b = (2 * Math.PI * (n - 1)) / 365;
  const eot =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(b) -
      0.032077 * Math.sin(b) -
      0.014615 * Math.cos(2 * b) -
      0.040849 * Math.sin(2 * b));
  return eot;
}

/** 时辰 index for a minute-of-day value: 0 spans 23:00-00:59, then 2h each. */
export function shichenIndexForMinutes(minutesOfDay: number): number {
  const wrapped = ((minutesOfDay % 1440) + 1440) % 1440;
  return Math.floor(((wrapped + 60) % 1440) / 120);
}

function formatClock(minutesOfDay: number): string {
  const wrapped = ((Math.round(minutesOfDay) % 1440) + 1440) % 1440;
  const hh = Math.floor(wrapped / 60);
  const mm = wrapped % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function computeTrueSolarTime(civil: CivilDateTime, tz: string, lon: number): TrueSolarTimeInfo {
  const offsetMinutes = parseTzOffsetMinutes(tz);
  const standardMeridian = parseTzHours(tz) * 15;
  const longitudeCorrection = (lon - standardMeridian) * 4;
  const eot = equationOfTimeMinutes(civil);
  const total = longitudeCorrection + eot;

  const civilMinutes = civil.hour * 60 + civil.minute;
  const trueMinutes = civilMinutes + total;

  const civilShichenIndex = shichenIndexForMinutes(civilMinutes);
  const trueSolarShichenIndex = shichenIndexForMinutes(trueMinutes);

  return {
    civilTime: formatClock(civilMinutes),
    trueSolarTime: formatClock(trueMinutes),
    offsetMinutes: Math.round(total * 100) / 100,
    longitudeCorrectionMinutes: Math.round(longitudeCorrection * 100) / 100,
    equationOfTimeMinutes: Math.round(eot * 100) / 100,
    standardMeridian,
    crossesShichenBoundary: civilShichenIndex !== trueSolarShichenIndex,
    civilShichenIndex,
    trueSolarShichenIndex,
  };
}

interface DstWindow {
  start: [number, number, number];
  end: [number, number, number];
}

/** Official PRC daylight saving windows, 1986 through 1991 (inclusive). */
export const CHINA_DST_WINDOWS: DstWindow[] = [
  { start: [1986, 5, 4], end: [1986, 9, 14] },
  { start: [1987, 4, 12], end: [1987, 9, 13] },
  { start: [1988, 4, 10], end: [1988, 9, 11] },
  { start: [1989, 4, 16], end: [1989, 9, 17] },
  { start: [1990, 4, 15], end: [1990, 9, 16] },
  { start: [1991, 4, 14], end: [1991, 9, 15] },
];

function dateKey(year: number, month: number, day: number): number {
  return year * 10_000 + month * 100 + day;
}

function formatKey(key: number): string {
  const year = Math.floor(key / 10_000);
  const month = Math.floor((key % 10_000) / 100);
  const day = key % 100;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * China Mainland observed daylight saving time from 1986 to 1991. A hit only
 * matters when the chart is claimed to be inside China at UTC+8.
 */
export function detectChinaDst(civil: CivilDateTime, tz: string, lat: number, lon: number): ChinaDstWarning {
  const offsetMinutes = parseTzOffsetMinutes(tz);
  const inChinaBounds = lon >= 73 && lon <= 136 && lat >= 18 && lat <= 54;
  if (offsetMinutes !== 480 || !inChinaBounds) {
    return { detected: false, detail: null, window: null };
  }
  const key = dateKey(civil.year, civil.month, civil.day);
  for (const window of CHINA_DST_WINDOWS) {
    const start = dateKey(window.start[0], window.start[1], window.start[2]);
    const end = dateKey(window.end[0], window.end[1], window.end[2]);
    if (key >= start && key <= end) {
      return {
        detected: true,
        detail:
          `Birth falls inside the ${formatKey(start)} to ${formatKey(end)} China daylight saving window. ` +
          'Recorded clock times in this period were one hour ahead of standard time; ' +
          'confirm whether the source birth certificate used DST or standard time.',
        window: { start: formatKey(start), end: formatKey(end) },
      };
    }
  }
  return { detected: false, detail: null, window: null };
}

export function modulesForTier(tier: ConfidenceTier): ModuleGating {
  switch (tier) {
    case 'A':
      return { bazi: 'full', astro: 'full', ziwei: 'full' };
    case 'B':
      return { bazi: 'full', astro: 'no-houses', ziwei: 'full' };
    case 'C':
      return { bazi: 'three-pillars', astro: 'no-houses', ziwei: 'disabled' };
  }
}

/**
 * Resolve the effective confidence tier and all gate warnings.
 * A missing birth time always forces tier C, regardless of what was requested.
 */
export function buildInputGate(rawInput: BirthInput): InputGateReport {
  const { input } = resolveBirthDate(rawInput);
  const civil = parseCivil(input.date, input.time);
  const requested = input.confidence;
  const timeProvided = input.time !== undefined;
  const effective: ConfidenceTier = timeProvided ? requested : 'C';

  const warnings: string[] = [];
  if (!timeProvided) {
    warnings.push(
      requested === 'C'
        ? 'No birth time supplied; hour pillar, houses, and Ziwei chart are unavailable.'
        : `No birth time supplied; confidence downgraded from ${requested} to C.`,
    );
  }

  const dst = detectChinaDst(civil, input.tz, input.lat, input.lon);
  if (dst.detected && dst.detail !== null) {
    warnings.push(dst.detail);
  }

  const trueSolarTime = timeProvided ? computeTrueSolarTime(civil, input.tz, input.lon) : null;
  if (trueSolarTime !== null && trueSolarTime.crossesShichenBoundary) {
    warnings.push(
      `True solar time ${trueSolarTime.trueSolarTime} crosses a 时辰 boundary relative to civil time ` +
        `${trueSolarTime.civilTime} (offset ${trueSolarTime.offsetMinutes} min); verify the hour pillar.`,
    );
  }

  return {
    confidence: effective,
    requestedConfidence: requested,
    modules: modulesForTier(effective),
    timeProvided,
    chinaDstWarning: dst,
    trueSolarTime,
    warnings,
  };
}

/**
 * Summarise the input. A lunar input is converted here, so the summary always
 * carries the Gregorian date the engines used plus the original lunar record.
 */
export function summarizeInput(rawInput: BirthInput, gate: InputGateReport): InputSummary {
  const { input, lunarSource } = resolveBirthDate(rawInput);
  return {
    date: input.date,
    ...(lunarSource === null ? {} : { lunarSource }),
    time: input.time ?? null,
    tz: input.tz,
    city: input.city ?? null,
    lat: input.lat,
    lon: input.lon,
    gender: input.gender,
    confidence: gate.confidence,
    years: input.years ?? null,
  };
}
