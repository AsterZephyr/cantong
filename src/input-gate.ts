/**
 * Input gate: geography, China DST, true solar time, and confidence-tier
 * module gating. Everything here is deterministic and side-effect free.
 */

import type {
  BirthInput,
  ChinaDstWarning,
  ConfidenceTier,
  InputGateReport,
  InputSummary,
  ModuleGating,
  TrueSolarTimeInfo,
} from './types.js';

export interface CityRecord {
  en: string;
  zh: string;
  aliases: string[];
  lat: number;
  lon: number;
  country: string;
}

/**
 * Compact coordinate table for the cities this CLI is expected to receive.
 * Values are city-centre coordinates rounded to four decimals, which is well
 * inside the ~0.05 degree tolerance of the astronomical engine.
 */
export const CITIES: CityRecord[] = [
  { en: 'Beijing', zh: '北京', aliases: ['peking'], lat: 39.9042, lon: 116.4074, country: 'CN' },
  { en: 'Shanghai', zh: '上海', aliases: [], lat: 31.2304, lon: 121.4737, country: 'CN' },
  { en: 'Guangzhou', zh: '广州', aliases: ['canton'], lat: 23.1291, lon: 113.2644, country: 'CN' },
  { en: 'Shenzhen', zh: '深圳', aliases: [], lat: 22.5431, lon: 114.0579, country: 'CN' },
  { en: 'Chengdu', zh: '成都', aliases: [], lat: 30.5728, lon: 104.0668, country: 'CN' },
  { en: 'Chongqing', zh: '重庆', aliases: [], lat: 29.563, lon: 106.5516, country: 'CN' },
  { en: 'Hangzhou', zh: '杭州', aliases: [], lat: 30.2741, lon: 120.1551, country: 'CN' },
  { en: 'Nanjing', zh: '南京', aliases: [], lat: 32.0603, lon: 118.7969, country: 'CN' },
  { en: 'Wuhan', zh: '武汉', aliases: [], lat: 30.5928, lon: 114.3055, country: 'CN' },
  { en: "Xi'an", zh: '西安', aliases: ['xian'], lat: 34.3416, lon: 108.9398, country: 'CN' },
  { en: 'Tianjin', zh: '天津', aliases: [], lat: 39.3434, lon: 117.3616, country: 'CN' },
  { en: 'Suzhou', zh: '苏州', aliases: [], lat: 31.2989, lon: 120.5853, country: 'CN' },
  { en: 'Qingdao', zh: '青岛', aliases: [], lat: 36.0671, lon: 120.3826, country: 'CN' },
  { en: 'Dalian', zh: '大连', aliases: [], lat: 38.914, lon: 121.6147, country: 'CN' },
  { en: 'Xiamen', zh: '厦门', aliases: [], lat: 24.4798, lon: 118.0894, country: 'CN' },
  { en: 'Kunming', zh: '昆明', aliases: [], lat: 25.0389, lon: 102.7183, country: 'CN' },
  { en: 'Changsha', zh: '长沙', aliases: [], lat: 28.2282, lon: 112.9388, country: 'CN' },
  { en: 'Zhengzhou', zh: '郑州', aliases: [], lat: 34.7466, lon: 113.6254, country: 'CN' },
  { en: 'Harbin', zh: '哈尔滨', aliases: [], lat: 45.8038, lon: 126.5349, country: 'CN' },
  { en: 'Shenyang', zh: '沈阳', aliases: [], lat: 41.8057, lon: 123.4315, country: 'CN' },
  { en: 'Urumqi', zh: '乌鲁木齐', aliases: [], lat: 43.8256, lon: 87.6168, country: 'CN' },
  { en: 'Lhasa', zh: '拉萨', aliases: [], lat: 29.652, lon: 91.1721, country: 'CN' },
  { en: 'Hohhot', zh: '呼和浩特', aliases: [], lat: 40.8424, lon: 111.749, country: 'CN' },
  { en: 'Nanning', zh: '南宁', aliases: [], lat: 22.817, lon: 108.3665, country: 'CN' },
  { en: 'Haikou', zh: '海口', aliases: [], lat: 20.044, lon: 110.1999, country: 'CN' },
  { en: 'Hong Kong', zh: '香港', aliases: ['hongkong'], lat: 22.3193, lon: 114.1694, country: 'CN' },
  { en: 'Taipei', zh: '台北', aliases: [], lat: 25.033, lon: 121.5654, country: 'CN' },
  { en: 'Macau', zh: '澳门', aliases: ['macao'], lat: 22.1987, lon: 113.5439, country: 'CN' },
  { en: 'Tokyo', zh: '东京', aliases: [], lat: 35.6762, lon: 139.6503, country: 'JP' },
  { en: 'Seoul', zh: '首尔', aliases: [], lat: 37.5665, lon: 126.978, country: 'KR' },
  { en: 'Singapore', zh: '新加坡', aliases: [], lat: 1.3521, lon: 103.8198, country: 'SG' },
  { en: 'London', zh: '伦敦', aliases: [], lat: 51.5074, lon: -0.1278, country: 'GB' },
  { en: 'Paris', zh: '巴黎', aliases: [], lat: 48.8566, lon: 2.3522, country: 'FR' },
  { en: 'New York', zh: '纽约', aliases: ['newyork'], lat: 40.7128, lon: -74.006, country: 'US' },
  {
    en: 'Los Angeles',
    zh: '洛杉矶',
    aliases: ['losangeles'],
    lat: 34.0522,
    lon: -118.2437,
    country: 'US',
  },
  {
    en: 'San Francisco',
    zh: '旧金山',
    aliases: ['sanfrancisco', '圣弗朗西斯科'],
    lat: 37.7749,
    lon: -122.4194,
    country: 'US',
  },
  { en: 'Sydney', zh: '悉尼', aliases: [], lat: -33.8688, lon: 151.2093, country: 'AU' },
  { en: 'Toronto', zh: '多伦多', aliases: [], lat: 43.6532, lon: -79.3832, country: 'CA' },
  { en: 'Berlin', zh: '柏林', aliases: [], lat: 52.52, lon: 13.405, country: 'DE' },
];

const CITY_INDEX: Map<string, CityRecord> = (() => {
  const index = new Map<string, CityRecord>();
  for (const city of CITIES) {
    index.set(city.en.toLowerCase(), city);
    index.set(city.en.toLowerCase().replace(/[\s'-]/g, ''), city);
    index.set(city.zh, city);
    for (const alias of city.aliases) {
      index.set(alias.toLowerCase(), city);
    }
  }
  return index;
})();

export function resolveCity(name: string): CityRecord | null {
  const key = name.trim().toLowerCase();
  return CITY_INDEX.get(key) ?? CITY_INDEX.get(key.replace(/[\s'-]/g, '')) ?? null;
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
export function buildInputGate(input: BirthInput): InputGateReport {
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

export function summarizeInput(input: BirthInput, gate: InputGateReport): InputSummary {
  return {
    date: input.date,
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
