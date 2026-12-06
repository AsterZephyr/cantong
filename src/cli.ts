#!/usr/bin/env node
/**
 * Cantong command line entry point.
 *
 * `chart` builds and optionally writes the three-system report, `doctor`
 * verifies the runtime and dependencies, and `skill` installs the agent skill
 * into local AI tools (see skill-cli.ts and skill-manager.ts).
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

import { generateCantongChart, splitChartIntoSlices } from './index.js';
import { PRIORITY_CITIES, type CityRecord } from './data/cities.js';
import { CITIES, describeCity, findCity, parseTzOffsetMinutes, resolveCity } from './input-gate.js';
import { lunarToSolar } from './lunar-input.js';
import { runSkillCommand } from './skill-cli.js';
import type { BirthInput, ConfidenceTier, Gender } from './types.js';

const require = createRequire(import.meta.url);

const USAGE = `cantong: BaZi x Western astrology x Ziwei cross-validation

Usage
  cantong chart --date YYYY-MM-DD [--lunar [--leap-month]] [--time HH:MM] [--tz +08:00]
                (--city NAME | --lat N --lon N) --gender male|female
                [--confidence A|B|C] [--years 2026-2030] [--split] [--out DIR] [--json]
  cantong skill install|status|uninstall|path [--target agents|claude|cursor|codex|all]
                [--dir PATH] [--link]
  cantong doctor
  cantong --help

Chart options
  --date        Birth date, required. Gregorian unless --lunar is given.
  --lunar       Read --date as a lunar (农历) date: YYYY-MM-DD is the lunar year,
                lunar month number, and lunar day. It is converted to Gregorian.
  --leap-month  With --lunar, the month is the leap month (闰月) of that year.
  --time        Civil clock time, HH:MM. Omitting it forces confidence tier C.
  --tz          Fixed UTC offset, defaults to +08:00.
  --city        City name, English, pinyin, or Chinese. Covers every mainland
                China prefecture-level division plus Taiwan, Hong Kong, Macau,
                and major world cities. Suffixes (市, 自治州, 地区, 盟) and a
                province prefix are optional: 绵阳, 绵阳市, 四川省绵阳市.
  --lat, --lon  Explicit coordinates; used when --city is absent.
  --gender      male or female, required.
  --confidence  A, B, or C. Defaults to A when a time is given, otherwise C.
  --years       Inclusive year range such as 2026-2030.
  --split       Also write per-system slices under DIR/slices.
  --out         Directory for 01-chart.json and optional slices.
  --json        Print the full JSON instead of the terminal summary.

Skill commands
  install       Copy the agent skill (with its knowledge base) into a local AI
                tool. Default target: agents (~/.agents/skills/cantong).
  status        Show where the skill is installed, its mode and version.
  uninstall     Remove an installed copy or link after verifying it is cantong.
  path          Print the package root, SKILL.md, and knowledge directory.
  --target      agents, claude, cursor, codex, or all.
  --dir         Explicit skills directory; the skill goes to DIR/cantong.
  --link        Symlink instead of copy, for people working in a local clone.

Privacy
  Cantong stores nothing. Provide public benchmark data only.
`;

interface ParsedArgs {
  command: string;
  flags: Record<string, string | true>;
}

const BOOLEAN_FLAGS = new Set(['split', 'json', 'help', 'version', 'lunar', 'leap-month']);

function parseArgs(argv: string[]): ParsedArgs {
  const [command = '--help', ...rest] = argv;
  const flags: Record<string, string | true> = {};
  for (let index = 0; index < rest.length; index += 1) {
    const arg = rest[index];
    if (!arg.startsWith('--')) {
      throw new Error(`Unexpected argument "${arg}"`);
    }
    const key = arg.slice(2);
    if (BOOLEAN_FLAGS.has(key)) {
      flags[key] = true;
      continue;
    }
    const value = rest[index + 1];
    if (value === undefined) {
      throw new Error(`Flag --${key} requires a value`);
    }
    flags[key] = value;
    index += 1;
  }
  return { command, flags };
}

function stringFlag(flags: Record<string, string | true>, key: string): string | undefined {
  const value = flags[key];
  if (value === undefined) return undefined;
  if (value === true) throw new Error(`Flag --${key} requires a value`);
  return value;
}

function parseYears(value: string): [number, number] {
  const match = /^(\d{4})-(\d{4})$/.exec(value.trim());
  if (!match) {
    throw new Error(`Invalid --years "${value}" (expected e.g. 2026-2030)`);
  }
  const start = Number(match[1]);
  const end = Number(match[2]);
  if (start > end) {
    throw new Error(`Invalid --years "${value}" (start year is after end year)`);
  }
  return [start, end];
}

function buildInput(flags: Record<string, string | true>): BirthInput {
  const date = stringFlag(flags, 'date');
  if (date === undefined) {
    throw new Error('Missing required --date');
  }

  const genderRaw = stringFlag(flags, 'gender');
  if (genderRaw === undefined) {
    throw new Error('Missing required --gender');
  }
  if (genderRaw !== 'male' && genderRaw !== 'female') {
    throw new Error(`Invalid --gender "${genderRaw}" (expected male or female)`);
  }
  const gender: Gender = genderRaw;

  const lunar = flags.lunar === true;
  const leapMonth = flags['leap-month'] === true;
  if (leapMonth && !lunar) {
    throw new Error('--leap-month only works together with --lunar');
  }

  const time = stringFlag(flags, 'time');
  const tz = stringFlag(flags, 'tz') ?? '+08:00';
  parseTzOffsetMinutes(tz);

  const confidenceRaw = stringFlag(flags, 'confidence');
  if (confidenceRaw !== undefined && !['A', 'B', 'C'].includes(confidenceRaw)) {
    throw new Error(`Invalid --confidence "${confidenceRaw}" (expected A, B, or C)`);
  }
  const confidence: ConfidenceTier = (confidenceRaw as ConfidenceTier | undefined) ?? (time === undefined ? 'C' : 'A');

  let lat: number;
  let lon: number;
  let city: string | undefined;

  const cityFlag = stringFlag(flags, 'city');
  const latFlag = stringFlag(flags, 'lat');
  const lonFlag = stringFlag(flags, 'lon');

  if (cityFlag !== undefined) {
    const record = resolveCityFlag(cityFlag);
    city = cityLabel(record);
    lat = latFlag === undefined ? record.lat : Number(latFlag);
    lon = lonFlag === undefined ? record.lon : Number(lonFlag);
  } else {
    if (latFlag === undefined || lonFlag === undefined) {
      throw new Error('Provide either --city or both --lat and --lon');
    }
    lat = Number(latFlag);
    lon = Number(lonFlag);
    city = undefined;
  }

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new Error(`Invalid latitude ${lat}`);
  }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    throw new Error(`Invalid longitude ${lon}`);
  }

  const yearsFlag = stringFlag(flags, 'years');
  const years = yearsFlag === undefined ? undefined : parseYears(yearsFlag);

  return {
    date,
    ...(lunar ? { lunar: true } : {}),
    ...(leapMonth ? { leapMonth: true } : {}),
    time,
    tz,
    lat,
    lon,
    city,
    gender,
    confidence,
    years,
  };
}

/** The original cities keep their English label; newer China entries add the Chinese name. */
function cityLabel(record: CityRecord): string {
  return PRIORITY_CITIES.has(record) ? record.en : `${record.en} (${describeCity(record)})`;
}

function resolveCityFlag(name: string): CityRecord {
  const result = findCity(name);
  if (result.status === 'found') return result.city;
  if (result.status === 'ambiguous') {
    const options = result.candidates.map(describeCity).join(', ');
    const example = describeCity(result.candidates[0]);
    throw new Error(`City "${name}" matches more than one place (${options}). Add the province, for example "${example}".`);
  }
  throw new Error(
    `Unknown city "${name}". Use a prefecture-level city name such as 绵阳 or 四川省绵阳市, ` +
      'or pass --lat and --lon instead.',
  );
}

function degreeText(lon: number): string {
  const signs = [
    'Aries',
    'Taurus',
    'Gemini',
    'Cancer',
    'Leo',
    'Virgo',
    'Libra',
    'Scorpio',
    'Sagittarius',
    'Capricorn',
    'Aquarius',
    'Pisces',
  ];
  const normalized = ((lon % 360) + 360) % 360;
  const signIndex = Math.floor(normalized / 30);
  const degInSign = normalized % 30;
  const degrees = Math.floor(degInSign);
  const minutes = Math.round((degInSign - degrees) * 60);
  return `${degrees}°${String(minutes).padStart(2, '0')}' ${signs[signIndex]}`;
}

function renderSummary(chart: ReturnType<typeof generateCantongChart>): string {
  const lines: string[] = [];
  const input = chart.inputSummary;
  const gate = chart.inputGate;

  lines.push('参同 cantong · 三重交叉验证');
  lines.push(
    `输入  ${input.date} ${input.time ?? '(无时间)'} (${input.tz}) ${input.city ?? '自定义坐标'} ` +
      `${input.lat}, ${input.lon} ${input.gender === 'male' ? '男' : '女'} ${gate.confidence}档`,
  );
  const lunar = input.lunarSource;
  if (lunar !== undefined) {
    const typed = `${lunar.year}-${String(lunar.month).padStart(2, '0')}-${String(lunar.day).padStart(2, '0')}`;
    lines.push(
      `农历  输入 ${typed}${lunar.leapMonth ? ' 闰月' : ''} = ${lunar.label} -> 公历 ${lunar.solarDate}`,
    );
  }
  lines.push(
    `闸门  八字 ${gate.modules.bazi} · 星盘 ${gate.modules.astro} · 紫微 ${gate.modules.ziwei}`,
  );

  const p = chart.bazi.pillars;
  const pillarText = [p.year.ganZhi, p.month.ganZhi, p.day.ganZhi, p.hour?.ganZhi ?? '(缺时柱)'].join(' ');
  lines.push(
    `八字  ${pillarText} · 日主 ${p.day.stem} · 强度 ${chart.bazi.strength.verdict} · 气候 ${chart.bazi.seasonalClimate.note}`,
  );

  const sun = chart.astro.points.find((point) => point.body === 'Sun');
  const moon = chart.astro.points.find((point) => point.body === 'Moon');
  const asc = chart.astro.houses?.angles.ascendant;
  const mc = chart.astro.houses?.angles.midheaven;
  const sunHouse = sun?.house === null || sun?.house === undefined ? '' : ` (第${sun.house}宫)`;
  const moonHouse = moon?.house === null || moon?.house === undefined ? '' : ` (第${moon.house}宫)`;
  lines.push(
    `星盘  太阳 ${sun ? degreeText(sun.lon) : '缺失'}${sunHouse} · 月亮 ${moon ? degreeText(moon.lon) : '缺失'}${moonHouse}` +
      (asc === undefined || mc === undefined
        ? ' · 宫位未启用'
        : ` · 上升 ${degreeText(asc)} · 天顶 ${degreeText(mc)}`),
  );

  if (chart.ziwei === null) {
    lines.push('紫微  未启用（C档或缺出生时间）');
  } else {
    const audit = chart.ziwei.powerVsHarvestAudit;
    lines.push(
      `紫微  命宫 ${chart.ziwei.mingPalaceBranch} · 身宫 ${chart.ziwei.shenPalaceBranch} · ` +
        `五行局 ${chart.ziwei.fiveElementsClass} · 吉星 ${audit.auspicious.count} 煞星 ${audit.malefics.count}`,
    );
  }

  lines.push(`冲突  ${chart.conflicts.length} 项`);
  for (const conflict of chart.conflicts) {
    const label = conflict.severity === 'high' ? '高' : conflict.severity === 'medium' ? '中' : '低';
    lines.push(`  [${label}] ${conflict.title}`);
    lines.push(`       ${conflict.summary}`);
    lines.push(`       待证: ${conflict.verificationQuestion}`);
  }

  if (gate.warnings.length > 0) {
    lines.push('提示');
    for (const warning of gate.warnings) {
      lines.push(`  ${warning}`);
    }
  }

  return lines.join('\n');
}

function writeOutputs(
  outDir: string,
  chart: ReturnType<typeof generateCantongChart>,
  split: boolean,
): string[] {
  const root = resolve(outDir);
  mkdirSync(root, { recursive: true });
  const written: string[] = [];

  const chartPath = join(root, '01-chart.json');
  writeFileSync(chartPath, `${JSON.stringify(chart, null, 2)}\n`, 'utf8');
  written.push(chartPath);

  if (split) {
    const slicesDir = join(root, 'slices');
    mkdirSync(slicesDir, { recursive: true });
    const bundle = splitChartIntoSlices(chart);
    const planned: [string, unknown][][] = [
      [['bazi.json'], bundle.bazi] as unknown as [string, unknown][],
      [['astro.json'], bundle.astro] as unknown as [string, unknown][],
    ];
    for (const [names, payload] of planned) {
      const target = join(slicesDir, names[0]);
      writeFileSync(target, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
      written.push(target);
    }
    if (bundle.ziwei !== null) {
      const target = join(slicesDir, 'ziwei.json');
      writeFileSync(target, `${JSON.stringify(bundle.ziwei, null, 2)}\n`, 'utf8');
      written.push(target);
    }
  }

  return written;
}

function readVersion(name: string): string {
  try {
    const path = require.resolve(`${name}/package.json`);
    const parsed = JSON.parse(require('node:fs').readFileSync(path, 'utf8')) as { version?: string };
    return parsed.version ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

function runDoctor(): number {
  const lines: string[] = ['参同 cantong doctor'];
  const major = Number(process.versions.node.split('.')[0]);
  const nodeOk = major >= 20;
  lines.push(`node ${process.versions.node} ${nodeOk ? 'ok' : 'FAIL: requires >= 20'}`);

  for (const name of ['tyme4ts', 'iztro', 'astronomy-engine']) {
    try {
      require.resolve(name);
      lines.push(`${name} ${readVersion(name)} ok`);
    } catch (error) {
      lines.push(`${name} FAIL: ${(error as Error).message}`);
    }
  }

  try {
    const tz = parseTzOffsetMinutes('+08:00');
    lines.push(`tz parser +08:00 -> ${tz} min ${tz === 480 ? 'ok' : 'FAIL'}`);
  } catch (error) {
    lines.push(`tz parser FAIL: ${(error as Error).message}`);
  }

  const city = resolveCity('北京');
  lines.push(`city lookup 北京 -> ${city === null ? 'FAIL' : `${city.en} ${city.lat}, ${city.lon} ok`}`);
  const prefecture = resolveCity('四川省绵阳市');
  lines.push(
    `city lookup 四川省绵阳市 -> ${prefecture === null ? 'FAIL' : `${prefecture.en} ${prefecture.lat}, ${prefecture.lon} ok`} ` +
      `(${CITIES.length} cities)`,
  );

  let lunarOk = false;
  try {
    const lunar = lunarToSolar('2023-02-01', true);
    lunarOk = lunar.solarDate === '2023-03-22';
    lines.push(`lunar 2023 闰二月初一 -> ${lunar.solarDate} ${lunarOk ? 'ok' : 'FAIL'}`);
  } catch (error) {
    lines.push(`lunar conversion FAIL: ${(error as Error).message}`);
  }

  process.stdout.write(`${lines.join('\n')}\n`);
  return nodeOk && city !== null && prefecture !== null && lunarOk ? 0 : 1;
}

function main(argv: string[]): number {
  if (argv.length === 0 || argv[0] === '--help' || argv[0] === '-h' || argv[0] === 'help') {
    process.stdout.write(USAGE);
    return 0;
  }

  if (argv[0] === 'doctor') {
    return runDoctor();
  }

  if (argv[0] === 'skill') {
    return runSkillCommand(argv.slice(1));
  }

  if (argv[0] !== 'chart') {
    process.stderr.write(`Unknown command "${argv[0]}"\n\n${USAGE}`);
    return 1;
  }

  const { flags } = parseArgs(argv);
  const input = buildInput(flags);
  const chart = generateCantongChart(input);

  if (flags.json === true) {
    process.stdout.write(`${JSON.stringify(chart, null, 2)}\n`);
  } else {
    process.stdout.write(`${renderSummary(chart)}\n`);
  }

  const out = stringFlag(flags, 'out');
  if (out !== undefined) {
    const written = writeOutputs(out, chart, flags.split === true);
    if (flags.json !== true) {
      process.stdout.write(`已写入\n`);
      for (const path of written) {
        process.stdout.write(`  ${path}\n`);
      }
    }
  }

  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`cantong: ${(error as Error).message}\n`);
  process.exitCode = 1;
}
