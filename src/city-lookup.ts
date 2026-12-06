/**
 * City name matching for the birth-place gate.
 *
 * Accepts the short name ("绵阳"), the official name ("绵阳市", "大理白族自治州"),
 * an optional province prefix ("四川绵阳", "四川省绵阳市", "云南大理"), and
 * case-insensitive pinyin or English ("mianyang", "Sichuan Mianyang",
 * "Mianyang, Sichuan"). A name that fits more than one city, such as
 * "fuzhou", is reported as ambiguous instead of guessing.
 */

import { CITIES, PRIORITY_CITIES, type CityRecord } from './data/cities.js';
import {
  CN_BARE_NAME_BLOCKLIST,
  CN_NAME_ALIASES,
  CN_PROVINCES,
  type ProvinceInfo,
} from './data/cn-prefectures.js';

export type CityLookup =
  | { status: 'found'; city: CityRecord }
  | { status: 'ambiguous'; candidates: CityRecord[] }
  | { status: 'not-found' };

const CJK = /[一-鿿]/;
const NOT_FOUND: CityLookup = { status: 'not-found' };
const ADMIN_SUFFIXES = ['自治州', '地区', '市', '州', '盟'];

/** key -> records, with original (priority) cities shadowing later ones. */
type KeyIndex = Map<string, CityRecord[]>;

function addKey(index: KeyIndex, key: string, city: CityRecord): void {
  if (key === '') return;
  const existing = index.get(key);
  if (existing === undefined) {
    index.set(key, [city]);
    return;
  }
  if (existing.includes(city)) return;
  if (existing.some((entry) => PRIORITY_CITIES.has(entry))) return;
  if (PRIORITY_CITIES.has(city)) {
    index.set(key, [city]);
    return;
  }
  existing.push(city);
}

function normalizeEn(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function normalizeZh(value: string): string {
  return value.replace(/[\s,，、.。/\\-]/g, '');
}

function provinceZhPrefixes(province: ProvinceInfo): string[] {
  const names = [province.zh, `${province.zh}省`, `${province.zh}市`, ...province.formal];
  return [...new Set(names)];
}

interface Indexes {
  zhGlobal: KeyIndex;
  zhByProvince: Map<string, KeyIndex>;
  enGlobal: KeyIndex;
  enByProvince: Map<string, KeyIndex>;
}

function provinceIndex(map: Map<string, KeyIndex>, province: string): KeyIndex {
  const existing = map.get(province);
  if (existing !== undefined) return existing;
  const created: KeyIndex = new Map();
  map.set(province, created);
  return created;
}

function buildIndexes(): Indexes {
  const indexes: Indexes = {
    zhGlobal: new Map(),
    zhByProvince: new Map(),
    enGlobal: new Map(),
    enByProvince: new Map(),
  };
  const byShort = new Map(CITIES.map((city) => [city.zh, city] as const));

  // Priority cities go first so that later entries cannot take their names.
  const ordered = [...CITIES].sort(
    (a, b) => Number(PRIORITY_CITIES.has(b)) - Number(PRIORITY_CITIES.has(a)),
  );

  for (const city of ordered) {
    const zhNames = [city.zh, city.official, ...city.aliases.filter((a) => CJK.test(a))];
    const enNames = [city.en, ...city.aliases.filter((a) => !CJK.test(a))];

    for (const name of zhNames) {
      if (name === undefined) continue;
      const bareBlocked = name === city.zh && CN_BARE_NAME_BLOCKLIST.has(name);
      if (!bareBlocked) addKey(indexes.zhGlobal, name, city);
      if (city.province !== undefined) {
        addKey(provinceIndex(indexes.zhByProvince, city.province), name, city);
      }
    }
    for (const name of enNames) {
      const key = normalizeEn(name);
      addKey(indexes.enGlobal, key, city);
      if (city.province !== undefined) {
        addKey(provinceIndex(indexes.enByProvince, city.province), key, city);
      }
    }
  }

  for (const [alias, short] of Object.entries(CN_NAME_ALIASES)) {
    const target = byShort.get(short);
    if (target === undefined) continue;
    addKey(indexes.zhGlobal, alias, target);
    if (target.province !== undefined) {
      addKey(provinceIndex(indexes.zhByProvince, target.province), alias, target);
    }
  }
  return indexes;
}

const INDEXES: Indexes = buildIndexes();

function toLookup(records: CityRecord[] | undefined): CityLookup {
  if (records === undefined || records.length === 0) return NOT_FOUND;
  if (records.length === 1) return { status: 'found', city: records[0] };
  return { status: 'ambiguous', candidates: [...records] };
}

/** The name itself, then the name with one trailing administrative suffix removed. */
function nameVariants(name: string): string[] {
  const variants = [name];
  for (const suffix of ADMIN_SUFFIXES) {
    if (name.endsWith(suffix) && name.length > suffix.length) {
      variants.push(name.slice(0, -suffix.length));
    }
  }
  return variants;
}

function firstHit(index: KeyIndex | undefined, names: string[]): CityLookup {
  if (index === undefined) return NOT_FOUND;
  for (const name of names) {
    const result = toLookup(index.get(name));
    if (result.status !== 'not-found') return result;
  }
  return NOT_FOUND;
}

function lookupChinese(raw: string): CityLookup {
  const name = normalizeZh(raw);
  if (name === '') return NOT_FOUND;

  const direct = toLookup(INDEXES.zhGlobal.get(name));
  if (direct.status !== 'not-found') return direct;

  const prefixes = CN_PROVINCES.flatMap((province) =>
    provinceZhPrefixes(province).map((prefix) => ({ prefix, province: province.zh })),
  ).sort((a, b) => b.prefix.length - a.prefix.length);

  for (const { prefix, province } of prefixes) {
    if (!name.startsWith(prefix) || name.length === prefix.length) continue;
    const rest = name.slice(prefix.length);
    const hit = firstHit(INDEXES.zhByProvince.get(province), nameVariants(rest));
    if (hit.status !== 'not-found') return hit;
  }

  return firstHit(INDEXES.zhGlobal, nameVariants(name));
}

function provinceByEnglish(value: string): ProvinceInfo | undefined {
  const key = normalizeEn(value);
  return CN_PROVINCES.find(
    (province) => normalizeEn(province.en) === key || province.enAliases.includes(key),
  );
}

function englishProvinceKeys(province: ProvinceInfo): string[] {
  return [normalizeEn(province.en), ...province.enAliases];
}

function lookupEnglishInProvince(province: ProvinceInfo, cityKey: string): CityLookup {
  return firstHit(INDEXES.enByProvince.get(province.zh), [cityKey]);
}

function lookupEnglish(raw: string): CityLookup {
  if (raw.includes(',')) {
    const parts = raw.split(',').map((part) => part.trim()).filter((part) => part !== '');
    if (parts.length === 2) {
      for (const [cityPart, provincePart] of [parts, [parts[1], parts[0]]]) {
        const province = provinceByEnglish(provincePart);
        if (province === undefined) continue;
        const hit = lookupEnglishInProvince(province, normalizeEn(cityPart));
        if (hit.status !== 'not-found') return hit;
      }
    }
  }

  const key = normalizeEn(raw);
  if (key === '') return NOT_FOUND;
  const direct = toLookup(INDEXES.enGlobal.get(key));
  if (direct.status !== 'not-found') return direct;

  for (const province of CN_PROVINCES) {
    for (const provinceKey of englishProvinceKeys(province)) {
      if (key.length === provinceKey.length) continue;
      const rest = key.startsWith(provinceKey)
        ? key.slice(provinceKey.length)
        : key.endsWith(provinceKey)
          ? key.slice(0, key.length - provinceKey.length)
          : null;
      if (rest === null) continue;
      const hit = lookupEnglishInProvince(province, rest);
      if (hit.status !== 'not-found') return hit;
    }
  }
  return NOT_FOUND;
}

/** Resolve a free-form city name. Never guesses between two equally good matches. */
export function findCity(name: string): CityLookup {
  const trimmed = name.trim();
  if (trimmed === '') return NOT_FOUND;
  return CJK.test(trimmed) ? lookupChinese(trimmed) : lookupEnglish(trimmed);
}

/** Short human label such as "四川绵阳" or "Tokyo", used in error messages. */
export function describeCity(city: CityRecord): string {
  return city.province !== undefined && city.province !== city.zh
    ? `${city.province}${city.zh}`
    : city.zh;
}
