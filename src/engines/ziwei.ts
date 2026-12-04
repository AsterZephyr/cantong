/**
 * Ziwei engine, backed by iztro.
 *
 * Ziwei needs a birth hour, so tier C returns null with an explicit note rather
 * than inventing an hour. The 命宫 reported here is the Ziwei palace and is
 * deliberately kept apart from the BaZi 命宫.
 */

import { astro as iztroAstro } from 'iztro';

import type {
  InputGateReport,
  InputSummary,
  PowerVsHarvestAudit,
  ZiweiChart,
  ZiweiDaXian,
  ZiweiPalace,
  ZiweiStar,
} from '../types.js';
import { SCHEMA_VERSION } from '../types.js';
import { parseCivil } from '../input-gate.js';

const TIME_INDEX_LABELS = [
  '早子时',
  '丑时',
  '寅时',
  '卯时',
  '辰时',
  '巳时',
  '午时',
  '未时',
  '申时',
  '酉时',
  '戌时',
  '亥时',
  '晚子时',
];

const AUSPICIOUS = ['左辅', '右弼', '文昌', '文曲', '天魁', '天钺'];
const MALEFICS = ['擎羊', '陀罗', '火星', '铃星', '地空', '地劫'];
const CORE_PALACES = ['命宫', '迁移', '官禄', '财帛'];

/**
 * Hour to iztro time index.
 * 0 covers 00:00-00:59, 1..11 cover the two-hour 时辰 from 丑 to 亥,
 * and 12 covers 23:00-23:59 (晚子时).
 */
export function hourToTimeIndex(hour: number): number {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new Error(`Invalid hour ${hour} (expected an integer from 0 to 23)`);
  }
  return Math.floor((hour + 1) / 2);
}

export function timeIndexLabel(index: number): string {
  const label = TIME_INDEX_LABELS[index];
  if (label === undefined) {
    throw new Error(`Invalid time index ${index} (expected 0 to 12)`);
  }
  return label;
}

function toStar(star: {
  name: string;
  type?: string;
  brightness?: string;
  mutagen?: string;
}): ZiweiStar {
  return {
    name: String(star.name),
    type: String(star.type ?? ''),
    ...(star.brightness ? { brightness: String(star.brightness) } : {}),
    ...(star.mutagen ? { mutagen: String(star.mutagen) } : {}),
  };
}

function buildAudit(palaces: ZiweiPalace[]): PowerVsHarvestAudit {
  const corePalaces = palaces.filter((palace) => CORE_PALACES.includes(palace.name));
  const starsInCore = corePalaces.flatMap((palace) => [
    ...palace.majorStars,
    ...palace.minorStars,
    ...palace.adjectiveStars,
  ]);

  const auspicious = AUSPICIOUS.filter((name) => starsInCore.some((star) => star.name === name));
  const malefics = MALEFICS.filter((name) => starsInCore.some((star) => star.name === name));

  const collect = (mutagen: string): string[] =>
    starsInCore.filter((star) => star.mutagen === mutagen).map((star) => star.name);

  const lu = collect('禄');
  const quan = collect('权');
  const ke = collect('科');
  const ji = collect('忌');
  const transformationCount = lu.length + quan.length + ke.length + ji.length;

  const score = auspicious.length - malefics.length;
  const verdict: PowerVsHarvestAudit['verdict'] =
    score > 0 ? 'auspicious-dominant' : score < 0 ? 'malefic-dominant' : 'balanced';

  return {
    auspicious: { stars: auspicious, count: auspicious.length },
    malefics: { stars: malefics, count: malefics.length },
    transformations: { lu, quan, ke, ji, count: transformationCount },
    verdict,
    note: `Counted across core palaces ${CORE_PALACES.join('/')}: ${auspicious.length} auspicious vs ${malefics.length} malefic stars.`,
  };
}

export interface ZiweiEngineOptions {
  inputSummary: InputSummary;
  inputGate: InputGateReport;
}

export function computeZiwei(
  options: ZiweiEngineOptions,
  civil: { year: number; month: number; day: number; hour: number; minute: number },
): ZiweiChart | null {
  const { inputSummary, inputGate } = options;

  if (inputGate.modules.ziwei === 'disabled') {
    return null;
  }

  const solarDateStr = `${civil.year}-${civil.month}-${civil.day}`;
  const timeIndex = hourToTimeIndex(civil.hour);
  const genderCn = inputSummary.gender === 'male' ? '男' : '女';

  const astrolabe = iztroAstro.bySolar(solarDateStr, timeIndex, genderCn, true, 'zh-CN');

  const palaces: ZiweiPalace[] = astrolabe.palaces.map((palace) => {
    const decadal = palace.decadal as unknown as {
      range: [number, number];
      heavenlyStem: string;
      earthlyBranch: string;
    };
    return {
      index: palace.index,
      name: String(palace.name),
      earthlyBranch: String(palace.earthlyBranch),
      heavenlyStem: String(palace.heavenlyStem),
      isBodyPalace: palace.isBodyPalace,
      majorStars: palace.majorStars.map(toStar),
      minorStars: palace.minorStars.map(toStar),
      adjectiveStars: palace.adjectiveStars.map(toStar),
      decadal: {
        range: [decadal.range[0], decadal.range[1]],
        heavenlyStem: String(decadal.heavenlyStem),
        earthlyBranch: String(decadal.earthlyBranch),
      },
    };
  });

  const mingPalace = palaces.find((palace) => palace.name === '命宫') ?? null;
  const shenPalace = palaces.find((palace) => palace.isBodyPalace) ?? null;

  if (mingPalace === null) {
    throw new Error('Ziwei engine could not locate the 命宫 palace');
  }

  const daXian: ZiweiDaXian[] = palaces.map((palace, index) => ({
    index,
    range: palace.decadal.range,
    palace: palace.name,
    heavenlyStem: palace.decadal.heavenlyStem,
    earthlyBranch: palace.decadal.earthlyBranch,
  }));

  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    system: 'ziwei',
    inputSummary,
    inputGate,
    solarDate: String(astrolabe.solarDate),
    lunarDate: String(astrolabe.lunarDate),
    chineseDate: String(astrolabe.chineseDate),
    time: String(astrolabe.time),
    timeRange: String(astrolabe.timeRange),
    timeIndex,
    fiveElementsClass: String(astrolabe.fiveElementsClass),
    soul: String(astrolabe.soul),
    body: String(astrolabe.body),
    mingPalaceBranch: String(mingPalace.earthlyBranch),
    shenPalaceBranch: String(shenPalace?.earthlyBranch ?? ''),
    palaces,
    powerVsHarvestAudit: buildAudit(palaces),
    daXian,
    engineNotes: [
      'Generated with iztro bySolar, fixLeap enabled, zh-CN output.',
      `Birth hour mapped to time index ${timeIndex} (${timeIndexLabel(timeIndex)}).`,
    ],
  };
}

/** Convenience wrapper used by tests and the CLI. */
export function computeZiweiFromInput(
  input: { date: string; time?: string },
  options: ZiweiEngineOptions,
): ZiweiChart | null {
  const civil = parseCivil(input.date, input.time);
  return computeZiwei(options, civil);
}
