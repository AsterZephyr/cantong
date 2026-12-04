/**
 * Cross-system hard-conflict detection.
 *
 * This module never "resolves" a disagreement by picking a winner. It labels
 * the disagreement, states why the systems legitimately differ, and outputs a
 * verification question to settle with evidence.
 */

import type {
  AstroChart,
  BaziChart,
  HardConflict,
  InputGateReport,
  ZiweiChart,
} from '../types.js';

let conflictCounter = 0;

function nextId(prefix: string): string {
  conflictCounter += 1;
  return `${prefix}-${String(conflictCounter).padStart(2, '0')}`;
}

/** Reset the deterministic id counter; tests call this before each fixture. */
export function resetConflictIds(): void {
  conflictCounter = 0;
}

function ruleMinggong(bazi: BaziChart, ziwei: ZiweiChart | null): HardConflict | null {
  if (ziwei === null) {
    return {
      id: nextId('terminology'),
      category: 'terminology_minggong',
      severity: 'info',
      title: '紫微命宫暂不可用，无法对照八字命宫',
      systems: ['bazi'],
      summary: '当前置信度等级已关闭紫微排盘，暂无法与八字命宫做同名术语边界对照。',
      verificationQuestion: '是否有可核实的出生时辰记录以开启紫微斗数排盘？',
    };
  }

  const baziBranch = bazi.baziMinggong.ganZhi.slice(1);
  const ziweiBranch = ziwei.mingPalaceBranch;
  const differs = baziBranch !== ziweiBranch;

  return {
    id: nextId('terminology'),
    category: 'terminology_minggong',
    severity: differs ? 'high' : 'info',
    title: differs
      ? `同名术语「命宫」地支分歧：八字 ${baziBranch} vs 紫微 ${ziweiBranch}`
      : `八字与紫微「命宫」同落 ${baziBranch}，但计算公式不同`,
    systems: ['bazi', 'ziwei'],
    summary:
      '两套体系的「命宫」并非同一概念。八字按月支与时支公式推导（且古籍流派间公式本身不统一），紫微按农历生月与生时安星。严禁跨体系混用「命宫」一词，即便地支巧合同宫也不构成互相印证。',
    verificationQuestion: '引用「命宫」时，是否已明确标注属于八字口径还是紫微口径？',
  };
}

function ruleCalendarMonth(bazi: BaziChart, ziwei: ZiweiChart | null): HardConflict | null {
  if (ziwei === null) {
    return null;
  }

  const baziMonth = bazi.pillars.month.ganZhi;
  const ziweiMonth = ziwei.chineseDate.split(/\s+/)[1] ?? '';
  const differs = baziMonth !== ziweiMonth;

  return {
    id: nextId('calendar'),
    category: 'calendar_month_boundary',
    severity: differs ? 'high' : 'info',
    title: differs
      ? `月柱历法分歧：八字节气月 ${baziMonth} vs 紫微农历月 ${ziweiMonth}`
      : `月柱口径一致：均为 ${baziMonth}`,
    systems: ['bazi', 'ziwei'],
    summary:
      '八字月柱严格按天文节气（交节时刻）切分，紫微斗数按农历月日切分。出生在节气与农历初一交错区间时，出现不同月柱属于正常历法差异，两套体系各自严守本门输入即可。',
    verificationQuestion: '原始出生日期是否确认无误，且已核对最近交节时刻的先后顺序？',
  };
}

function ruleTimelineOffset(bazi: BaziChart, ziwei: ZiweiChart | null): HardConflict | null {
  if (ziwei === null) {
    return null;
  }

  // iztro lists DaXian in palace order, not chronological order.
  const baziStarts = [...bazi.decades.map((decade) => decade.startAge)].sort((a, b) => a - b);
  const ziweiStarts = [...ziwei.daXian.map((item) => item.range[0])].sort((a, b) => a - b);
  const overlapping = Math.min(baziStarts.length, ziweiStarts.length);

  const offsets: number[] = [];
  for (let index = 0; index < Math.min(overlapping, 10); index += 1) {
    offsets.push(ziweiStarts[index] - baziStarts[index]);
  }

  const nonZero = offsets.filter((value) => value !== 0);
  const maxAbs = nonZero.length === 0 ? 0 : Math.max(...nonZero.map((value) => Math.abs(value)));

  return {
    id: nextId('timeline'),
    category: 'timeline_transition_offset',
    severity: maxAbs >= 1 ? 'medium' : 'info',
    title:
      maxAbs >= 1
        ? `大运与大限换挡存在时间差（最大偏差 ${maxAbs} 年）`
        : '大运与大限起运岁数基本对齐',
    systems: ['bazi', 'ziwei'],
    summary:
      '八字大运按出生至相邻节气的精确天数换算交运日期，紫微大限按五行局与虚岁整十年切档。两者相差 1 到 3 年属正常机制差异，对账时须铺在同一条公历时间轴上比较。',
    verificationQuestion: '回顾既往重大人生转折年，实际体感更贴近八字交运年还是紫微换大限年？',
  };
}

function ruleSensitivity(astro: AstroChart): HardConflict | null {
  if (astro.sensitivity === null || !astro.sensitivity.sensitiveWithin30Min) {
    return null;
  }

  const minutes = Math.min(
    astro.sensitivity.minutesToPrevSign,
    astro.sensitivity.minutesToNextSign,
  );

  return {
    id: nextId('sensitivity'),
    category: 'birth_time_sensitivity_asymmetry',
    severity: 'high',
    title: `出生时间敏感度不对等：上升点约 ${minutes.toFixed(1)} 分钟即换座`,
    systems: ['astro', 'bazi', 'ziwei'],
    summary:
      `西洋星盘上升点距离换座仅约 ${minutes.toFixed(1)} 分钟，一旦时间偏差超出安全窗，十二宫飞星与小限将全盘改写；而八字与紫微在两小时同一时辰内保持不变。`,
    verificationQuestion: '出生时间是否有出生证明或医院记录核实至 ±10 分钟以内？',
  };
}

function ruleConfidence(gate: InputGateReport, ziwei: ZiweiChart | null): HardConflict | null {
  if (gate.confidence !== 'A') {
    return {
      id: nextId('confidence'),
      category: 'confidence_degradation',
      severity: 'medium',
      title: `置信度为 ${gate.confidence} 档，已触发自动降级`,
      systems: ['bazi', 'astro', 'ziwei'],
      summary:
        `当前启用范围：八字 ${gate.modules.bazi}、星盘 ${gate.modules.astro}、紫微 ${gate.modules.ziwei}。由于出生时间精度不足，跨体系交叉验证仅在可用维度内有效，禁止补脑被关闭的宫位与时柱。`,
      verificationQuestion: '是否能通过出生证明或家人记录补充更精确的出生时间以升级至 A 档？',
    };
  }

  if (ziwei === null) {
    return {
      id: nextId('confidence'),
      category: 'confidence_degradation',
      severity: 'medium',
      title: 'A 档输入下紫微排盘缺失',
      systems: ['ziwei'],
      summary: '紫微引擎未返回有效命盘，当前跨体系对照不完整。',
      verificationQuestion: '请检查出生日期与时辰参数是否落在支持范围内。',
    };
  }

  return null;
}

export function detectConflicts(
  gate: InputGateReport,
  bazi: BaziChart,
  astro: AstroChart,
  ziwei: ZiweiChart | null,
): HardConflict[] {
  const all = [
    ruleMinggong(bazi, ziwei),
    ruleCalendarMonth(bazi, ziwei),
    ruleTimelineOffset(bazi, ziwei),
    ruleSensitivity(astro),
    ruleConfidence(gate, ziwei),
  ];

  return all.filter((item): item is HardConflict => item !== null);
}
