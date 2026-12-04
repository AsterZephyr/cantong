/**
 * BaZi engine, backed by tyme4ts.
 *
 * Year and month pillars follow solar terms as tyme4ts computes them, so the
 * civil clock passed in must already be in the timezone the caller intends.
 */

import {
  ChildLimit,
  EarthBranch,
  EightChar,
  Gender as TymeGender,
  HeavenStem,
  HideHeavenStemType,
  SixtyCycle,
  SolarTerm,
  SolarTime,
} from 'tyme4ts';

import type {
  AnnualPillar,
  BaziChart,
  BranchInteraction,
  ChildLimitInfo,
  DaYun,
  ElementBalance,
  HiddenStem,
  InputGateReport,
  InputSummary,
  Pillar,
  PillarKey,
  SeasonalClimate,
  SolarTermProximity,
  StrengthAssessment,
} from '../types.js';
import { SCHEMA_VERSION } from '../types.js';
import { parseCivil } from '../input-gate.js';

const JIE_TERMS = [
  '立春',
  '惊蛰',
  '清明',
  '立夏',
  '芒种',
  '小暑',
  '立秋',
  '白露',
  '寒露',
  '立冬',
  '大雪',
  '小寒',
] as const;

const CLASHES: [string, string][] = [
  ['子', '午'],
  ['丑', '未'],
  ['寅', '申'],
  ['卯', '酉'],
  ['辰', '戌'],
  ['巳', '亥'],
];

const SIX_COMBINES: [string, string][] = [
  ['子', '丑'],
  ['寅', '亥'],
  ['卯', '戌'],
  ['辰', '酉'],
  ['巳', '申'],
  ['午', '未'],
];

const THREE_COMBINES: { branches: [string, string, string]; element: string }[] = [
  { branches: ['申', '子', '辰'], element: '水' },
  { branches: ['亥', '卯', '未'], element: '木' },
  { branches: ['寅', '午', '戌'], element: '火' },
  { branches: ['巳', '酉', '丑'], element: '金' },
];

const DIRECTIONAL_COMBINES: { branches: [string, string, string]; label: string }[] = [
  { branches: ['寅', '卯', '辰'], label: '东方木' },
  { branches: ['巳', '午', '未'], label: '南方火' },
  { branches: ['申', '酉', '戌'], label: '西方金' },
  { branches: ['亥', '子', '丑'], label: '北方水' },
];

const PUNISHMENT_GROUPS: { branches: string[]; label: string }[] = [
  { branches: ['寅', '巳', '申'], label: '无恩之刑' },
  { branches: ['丑', '戌', '未'], label: '恃势之刑' },
  { branches: ['子', '卯'], label: '无礼之刑' },
  { branches: ['辰', '辰'], label: '辰自刑' },
  { branches: ['午', '午'], label: '午自刑' },
  { branches: ['酉', '酉'], label: '酉自刑' },
  { branches: ['亥', '亥'], label: '亥自刑' },
];

const HARMS: [string, string][] = [
  ['子', '未'],
  ['丑', '午'],
  ['寅', '巳'],
  ['卯', '辰'],
  ['申', '亥'],
  ['酉', '戌'],
];

const HIDDEN_COMBINES: [string, string][] = [
  ['寅', '丑'],
  ['午', '亥'],
  ['卯', '申'],
  ['子', '巳'],
];

const CLIMATE_BY_BRANCH: Record<string, SeasonalClimate['note']> = {
  子: '寒',
  丑: '湿',
  寅: '暖',
  卯: '暖',
  辰: '湿',
  巳: '燥',
  午: '燥',
  未: '燥',
  申: '燥',
  酉: '燥',
  戌: '燥',
  亥: '寒',
};

const ELEMENT_TO_KEY: Record<string, keyof ElementBalance['counts']> = {
  木: 'wood',
  火: 'fire',
  土: 'earth',
  金: 'metal',
  水: 'water',
};

const ELEMENT_GENERATES: Record<string, string> = {
  木: '火',
  火: '土',
  土: '金',
  金: '水',
  水: '木',
};

function hiddenType(type: HideHeavenStemType): HiddenStem['type'] {
  switch (type) {
    case HideHeavenStemType.MAIN:
      return 'main';
    case HideHeavenStemType.MIDDLE:
      return 'middle';
    default:
      return 'residual';
  }
}

function buildPillar(
  cycle: SixtyCycle,
  dayMaster: HeavenStem,
  isDayMaster: boolean,
): Pillar {
  const stem = cycle.getHeavenStem();
  const branch = cycle.getEarthBranch();
  const hiddenStems = branch.getHideHeavenStems().map((hidden) => ({
    stem: hidden.getHeavenStem().getName(),
    type: hiddenType(hidden.getType()),
    tenGod: dayMaster.getTenStar(hidden.getHeavenStem()).getName(),
  }));

  return {
    others: cycle.getName(),
    ganZhi: cycle.getName(),
    stem: stem.getName(),
    branch: branch.getName(),
    naYin: cycle.getSound().getName(),
    hiddenStems,
    tenGod: dayMaster.getTenStar(stem).getName(),
    twelveStage: stem.getTerrain(branch).getName(),
    voidBranches: cycle
      .getExtraEarthBranches()
      .map((item) => item.getName()),
    isDayMaster,
  };
}

function collectPairs(
  branches: { key: PillarKey; branch: string }[],
  pairs: [string, string][],
  kind: BranchInteraction['kind'],
  label: (a: string, b: string) => string,
  note: string,
): BranchInteraction[] {
  const out: BranchInteraction[] = [];
  for (let i = 0; i < branches.length; i += 1) {
    for (let j = i + 1; j < branches.length; j += 1) {
      const left = branches[i];
      const right = branches[j];
      const matched = pairs.some(
        ([a, b]) =>
          (left.branch === a && right.branch === b) ||
          (left.branch === b && right.branch === a),
      );
      if (matched) {
        out.push({
          kind,
          branches: [left.branch, right.branch],
          pillars: [left.key, right.key],
          label: label(left.branch, right.branch),
          note,
        });
      }
    }
  }
  return out;
}

function collectTriples(
  branches: { key: PillarKey; branch: string }[],
  groups: { branches: string[]; label: string }[],
  kind: BranchInteraction['kind'],
  partial: boolean,
): BranchInteraction[] {
  const out: BranchInteraction[] = [];
  for (const group of groups) {
    const hits = branches.filter((item) => group.branches.includes(item.branch));
    if (partial) {
      if (hits.length === 2) {
        out.push({
          kind,
          branches: hits.map((item) => item.branch),
          pillars: hits.map((item) => item.key),
          label: `${group.label}半合`,
          note: 'Two of three branches of the combination are present.',
        });
      }
    } else if (hits.length >= 3) {
      const uniqueBranches = Array.from(new Set(hits.map((item) => item.branch)));
      if (uniqueBranches.length >= 3) {
        out.push({
          kind,
          branches: uniqueBranches,
          pillars: hits.map((item) => item.key),
          label: group.label,
          note: 'Full combination present across the natal pillars.',
        });
      }
    }
  }
  return out;
}

function collectSelfPunishments(branches: { key: PillarKey; branch: string }[]): BranchInteraction[] {
  const out: BranchInteraction[] = [];
  const seen = new Set<string>();
  for (const group of PUNISHMENT_GROUPS) {
    if (group.branches.length !== 2 || group.branches[0] !== group.branches[1]) {
      continue;
    }
    const branch = group.branches[0];
    const hits = branches.filter((item) => item.branch === branch);
    if (hits.length >= 2 && !seen.has(branch)) {
      seen.add(branch);
      out.push({
        kind: 'punishment',
        branches: [branch, branch],
        pillars: hits.map((item) => item.key),
        label: group.label,
        note: 'Repeated branch forms a self-punishment.',
      });
    }
  }
  return out;
}

function collectGroupPunishments(branches: { key: PillarKey; branch: string }[]): BranchInteraction[] {
  const out: BranchInteraction[] = [];
  for (const group of PUNISHMENT_GROUPS) {
    if (group.branches.length < 2 || group.branches[0] === group.branches[1]) {
      continue;
    }
    const hits = branches.filter((item) => group.branches.includes(item.branch));
    if (hits.length >= 2) {
      out.push({
        kind: 'punishment',
        branches: hits.map((item) => item.branch),
        pillars: hits.map((item) => item.key),
        label: group.label,
        note: 'Branches from the same punishment group are present.',
      });
    }
  }
  return out;
}

function nearestJie(julianDay: number, year: number): SolarTermProximity {
  let best: { name: string; jd: number; hours: number } | null = null;
  for (let y = year - 1; y <= year + 2; y += 1) {
    for (const name of JIE_TERMS) {
      const term = SolarTerm.fromName(y, name);
      const termJd = term.getJulianDay().getDay();
      const hours = (termJd - julianDay) * 24;
      if (best === null || Math.abs(hours) < Math.abs(best.hours)) {
        best = { name, jd: termJd, hours };
      }
    }
  }
  if (best === null) {
    return { distanceHours: Number.POSITIVE_INFINITY, nearest: null, nearBoundary: false };
  }
  const solarDay = SolarTerm.fromName(year, best.name).getSolarDay();
  const time = `${solarDay.getYear()}-${String(solarDay.getMonth()).padStart(2, '0')}-${String(
    solarDay.getDay(),
  ).padStart(2, '0')}`;
  return {
    distanceHours: Math.round(Math.abs(best.hours) * 100) / 100,
    nearest: {
      name: best.name,
      time,
      distanceHours: Math.round(best.hours * 100) / 100,
    },
    nearBoundary: Math.abs(best.hours) < 24,
  };
}

function elementBalance(pillars: Pillar[]): ElementBalance {
  const counts: ElementBalance['counts'] = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const pillar of pillars) {
    const stemKey = ELEMENT_TO_KEY[HeavenStem.fromName(pillar.stem).getElement().getName()];
    const branchKey = ELEMENT_TO_KEY[EarthBranch.fromName(pillar.branch).getElement().getName()];
    if (stemKey !== undefined) counts[stemKey] += 1;
    if (branchKey !== undefined) counts[branchKey] += 1;
  }
  return {
    counts,
    coreCounts: { ...counts },
    dayMasterElement: ELEMENT_TO_KEY[HeavenStem.fromName(pillars[2].stem).getElement().getName()] ?? 'earth',
  };
}

function assessStrength(pillars: Pillar[], dayMasterElement: string): StrengthAssessment {
  const supportElement = dayMasterElement;
  const resourceElement = Object.keys(ELEMENT_GENERATES).find(
    (key) => ELEMENT_GENERATES[key] === dayMasterElement,
  );
  const drainElement = ELEMENT_GENERATES[dayMasterElement];

  let support = 0;
  let drain = 0;
  const notes: string[] = [];

  for (const pillar of pillars) {
    const stemElement = HeavenStem.fromName(pillar.stem).getElement().getName();
    const branchElement = EarthBranch.fromName(pillar.branch).getElement().getName();
    for (const element of [stemElement, branchElement]) {
      if (element === supportElement) {
        support += 1;
      } else if (element === resourceElement) {
        support += 0.8;
      } else if (element === drainElement) {
        drain += 1;
      } else {
        drain += 0.7;
      }
    }
  }

  const total = support + drain;
  const score = total === 0 ? 0 : (support - drain) / total;
  let verdict: StrengthAssessment['verdict'] = '中和';
  if (score > 0.15) verdict = '偏强';
  else if (score < -0.15) verdict = '偏弱';

  notes.push(`生扶权重 ${support.toFixed(1)}，克泄耗权重 ${drain.toFixed(1)}。`);
  notes.push('仅基于四柱干支五行数量的确定性启发式参考，不替代传统格局与调候用神判断。');

  return { verdict, heuristic: true, score: Math.round(score * 1000) / 1000, notes };
}

function buildInteractions(pillars: { key: PillarKey; branch: string }[]): BaziChart['interactions'] {
  const pairLabel = (a: string, b: string) => `${a}${b}`;
  return {
    clashes: collectPairs(pillars, CLASHES, 'clash', pairLabel, 'Six-clash between natal branches.'),
    sixCombines: collectPairs(
      pillars,
      SIX_COMBINES,
      'sixCombine',
      pairLabel,
      'Six-combination between natal branches.',
    ),
    threeCombines: collectTriples(
      pillars,
      THREE_COMBINES.map((item) => ({ branches: [...item.branches], label: `${item.branches.join('')}三合${item.element}` })),
      'threeCombine',
      false,
    ),
    directionalCombines: collectTriples(
      pillars,
      DIRECTIONAL_COMBINES.map((item) => ({ branches: [...item.branches], label: `${item.branches.join('')}三会${item.label}` })),
      'directionalCombine',
      false,
    ),
    punishments: [...collectGroupPunishments(pillars), ...collectSelfPunishments(pillars)],
    harms: collectPairs(pillars, HARMS, 'harm', pairLabel, 'Branch harm (穿).'),
    hiddenCombines: collectPairs(
      pillars,
      HIDDEN_COMBINES,
      'hiddenCombine',
      pairLabel,
      'Hidden combination between natal branches.',
    ),
  };
}

function buildDecades(
  birthTime: SolarTime,
  gender: 'male' | 'female',
  dayMaster: HeavenStem,
  birthYear: number,
): { childLimit: ChildLimitInfo; decades: DaYun[] } {
  const childLimit = ChildLimit.fromSolarTime(
    birthTime,
    gender === 'male' ? TymeGender.MAN : TymeGender.WOMAN,
  );

  const childLimitInfo: ChildLimitInfo = {
    forward: childLimit.isForward(),
    years: childLimit.getYearCount(),
    months: childLimit.getMonthCount(),
    days: childLimit.getDayCount(),
    hours: childLimit.getHourCount(),
    minutes: childLimit.getMinuteCount(),
    transitionDate: childLimit.getEndTime().toString(),
  };

  const decades: DaYun[] = [];
  let fortune = childLimit.getStartDecadeFortune();
  for (let index = 0; index < 10; index += 1) {
    const cycle = fortune.getSixtyCycle();
    const startAge = fortune.getStartAge();
    const endAge = fortune.getEndAge();
    decades.push({
      index,
      ganZhi: cycle.getName(),
      startYear: birthYear + startAge - 1,
      endYear: birthYear + endAge - 1,
      startAge,
      endAge,
      tenGods: {
        stem: dayMaster.getTenStar(cycle.getHeavenStem()).getName(),
        hidden: cycle
          .getEarthBranch()
          .getHideHeavenStems()
          .map((hidden) => dayMaster.getTenStar(hidden.getHeavenStem()).getName()),
      },
    });
    fortune = fortune.next(1);
  }

  return { childLimit: childLimitInfo, decades };
}

export interface BaziEngineOptions {
  inputSummary: InputSummary;
  inputGate: InputGateReport;
}

export function computeBazi(
  options: BaziEngineOptions,
  civil: { year: number; month: number; day: number; hour: number; minute: number },
): BaziChart {
  const { inputSummary, inputGate } = options;
  const tier = inputGate.confidence;

  const birthTime = SolarTime.fromYmdHms(
    civil.year,
    civil.month,
    civil.day,
    civil.hour,
    civil.minute,
    0,
  );
  const eightChar: EightChar = birthTime.getLunarHour().getEightChar();
  const dayMaster = eightChar.getDay().getHeavenStem();

  const yearPillar = buildPillar(eightChar.getYear(), dayMaster, false);
  const monthPillar = buildPillar(eightChar.getMonth(), dayMaster, false);
  const dayPillar = buildPillar(eightChar.getDay(), dayMaster, true);
  const hourPillar = buildPillar(eightChar.getHour(), dayMaster, false);

  const visiblePillars = [yearPillar, monthPillar, dayPillar];
  if (tier !== 'C') {
    visiblePillars.push(hourPillar);
  }

  const branchList: { key: PillarKey; branch: string }[] = [
    { key: 'year', branch: yearPillar.branch },
    { key: 'month', branch: monthPillar.branch },
    { key: 'day', branch: dayPillar.branch },
  ];
  if (tier !== 'C') {
    branchList.push({ key: 'hour', branch: hourPillar.branch });
  }

  const julianDay = birthTime.getJulianDay().getDay();
  const solarTermProximity = nearestJie(julianDay, civil.year);
  const { childLimit, decades } = buildDecades(birthTime, inputSummary.gender, dayMaster, civil.year);

  const years = inputSummary.years ?? [civil.year + 20, civil.year + 35];
  const annuals: AnnualPillar[] = [];
  for (let year = years[0]; year <= years[1]; year += 1) {
    const cycle = SixtyCycle.fromIndex(
      (((year - 4) % 60) + 60) % 60,
    );
    const age = year - civil.year;
    const active = decades.find((item) => age >= item.startAge && age <= item.endAge) ?? null;
    const annualBranches = [...branchList, { key: 'year' as PillarKey, branch: cycle.getEarthBranch().getName() }];
    const interactions = buildInteractions(
      annualBranches.filter((item, index) => index < branchList.length || item.key === 'year'),
    );
    annuals.push({
      year,
      ganZhi: cycle.getName(),
      tenGod: dayMaster.getTenStar(cycle.getHeavenStem()).getName(),
      age,
      activeDaYun: active === null ? null : active.ganZhi,
      interactionsWithNatal: [
        ...interactions.clashes,
        ...interactions.sixCombines,
        ...interactions.threeCombines,
        ...interactions.punishments,
        ...interactions.harms,
      ],
    });
  }

  const climateNote = CLIMATE_BY_BRANCH[monthPillar.branch] ?? '暖';

  const engineNotes = [
    'Pillars follow tyme4ts solar-term boundaries evaluated on the supplied civil clock.',
    tier === 'C'
      ? 'Hour pillar withheld because no birth time was supplied; a three-pillar chart is returned.'
      : 'Full four-pillar chart.',
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    system: 'bazi',
    inputSummary,
    inputGate,
    pillars: {
      year: yearPillar,
      month: monthPillar,
      day: dayPillar,
      hour: tier === 'C' ? null : hourPillar,
    },
    voids: { day: dayPillar.voidBranches, year: yearPillar.voidBranches },
    elementBalance: elementBalance(visiblePillars),
    seasonalClimate: {
      monthBranch: monthPillar.branch,
      note: climateNote,
      detail: `Month branch ${monthPillar.branch} maps to climate ${climateNote}.`,
    },
    strength: assessStrength(visiblePillars, dayMaster.getElement().getName()),
    interactions: buildInteractions(branchList),
    baziMinggong: {
      ganZhi: eightChar.getOwnSign().getName(),
      note: 'BaZi 命宫 uses the 月支/时支 formula and is not the Ziwei 命宫.',
    },
    solarTermProximity,
    childLimit,
    decades,
    annuals,
    engineNotes,
  };
}

/** Convenience wrapper used by tests and the CLI. */
export function computeBaziFromInput(
  input: { date: string; time?: string },
  options: BaziEngineOptions,
): BaziChart {
  const civil = parseCivil(input.date, input.time);
  return computeBazi(options, civil);
}
