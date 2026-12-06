/**
 * City table for the birth-place gate.
 *
 * ORIGINAL_CITIES keeps the 39 cities the CLI shipped with, with their exact
 * coordinates and aliases. The full China prefecture list from
 * cn-prefectures.ts is merged on top of it: an original city always wins its
 * names, and gains province metadata so "四川成都" style input also works.
 */

import {
  CN_HISTORICAL,
  CN_PREFECTURES,
  officialName,
  type PrefectureRow,
} from './cn-prefectures.js';

export interface CityRecord {
  en: string;
  zh: string;
  aliases: string[];
  lat: number;
  lon: number;
  country: string;
  /** Short Chinese province name such as "四川". Absent for non-China cities. */
  province?: string;
  /** Official Chinese name such as "大理白族自治州". */
  official?: string;
}

/**
 * Compact coordinate table for the cities this CLI was first built around.
 * Values are city-centre coordinates rounded to four decimals, which is well
 * inside the ~0.05 degree tolerance of the astronomical engine.
 */
const ORIGINAL_CITIES: CityRecord[] = [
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

const ROWS_BY_ZH: ReadonlyMap<string, PrefectureRow> = new Map(
  CN_PREFECTURES.map((row) => [row[1], row] as const),
);

function fromRow(row: PrefectureRow): CityRecord {
  return {
    en: row[2],
    zh: row[1],
    aliases: [],
    lat: row[3],
    lon: row[4],
    country: 'CN',
    province: row[0],
    official: officialName(row),
  };
}

function withProvince(city: CityRecord): CityRecord {
  const row = city.country === 'CN' ? ROWS_BY_ZH.get(city.zh) : undefined;
  if (row === undefined) return city;
  return { ...city, province: row[0], official: officialName(row) };
}

const ORIGINAL_ENRICHED: CityRecord[] = ORIGINAL_CITIES.map(withProvince);
const ORIGINAL_ZH: ReadonlySet<string> = new Set(ORIGINAL_CITIES.map((city) => city.zh));

const ADDED_CITIES: CityRecord[] = [...CN_PREFECTURES, ...CN_HISTORICAL]
  .filter((row) => !ORIGINAL_ZH.has(row[1]))
  .map(fromRow);

/** Every known city: the 39 original entries first, then the China prefecture table. */
export const CITIES: CityRecord[] = [...ORIGINAL_ENRICHED, ...ADDED_CITIES];

/** The original entries win name collisions, so old input keeps its meaning. */
export const PRIORITY_CITIES: ReadonlySet<CityRecord> = new Set(ORIGINAL_ENRICHED);
