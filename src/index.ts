/**
 * Cantong public API.
 *
 * generateCantongChart runs the three engines behind one input gate and
 * attaches the conflict ledger. splitChartIntoSlices returns physically
 * isolated single-system documents that can be audited one at a time.
 */

import { buildInputGate, parseCivil, resolveCity, summarizeInput } from './input-gate.js';
import { resolveBirthDate } from './lunar-input.js';
import { computeBazi } from './engines/bazi.js';
import { computeAstro } from './engines/astro.js';
import { computeZiwei } from './engines/ziwei.js';
import { detectConflicts } from './audit/conflict-engine.js';
import type {
  AstroSlice,
  BaziSlice,
  BirthInput,
  CantongSlice,
  UnifiedCantongChart,
  ZiweiSlice,
} from './types.js';
import { SCHEMA_VERSION } from './types.js';

export * from './types.js';
export { buildInputGate, computeTrueSolarTime, detectChinaDst, resolveCity, findCity, describeCity, CITIES } from './input-gate.js';
export { lunarToSolar, resolveBirthDate } from './lunar-input.js';
export { computeBazi, computeBaziFromInput } from './engines/bazi.js';
export { computeAstro, computeAstroFromInput, computeAscendant, computeMidheaven, computePlacidusCusps, computeDispositors } from './engines/astro.js';
export { computeZiwei, computeZiweiFromInput, hourToTimeIndex, timeIndexLabel } from './engines/ziwei.js';
export { detectConflicts } from './audit/conflict-engine.js';

const DISCLOSURE = [
  'Cantong compares systems. It does not prove that any system describes a person.',
  'A disagreement between systems is recorded as a conflict, not silently averaged away.',
  'Each chart is generated from a fixed offset timezone; historical tz database rules are not consulted.',
  'All output is deterministic given the same input except for the generatedAt timestamp.',
];

/**
 * Build the unified three-system chart for one birth input.
 * The caller owns input validation failure handling.
 */
export function generateCantongChart(rawInput: BirthInput): UnifiedCantongChart {
  const { input } = resolveBirthDate(rawInput);
  const gate = buildInputGate(rawInput);
  const inputSummary = summarizeInput(rawInput, gate);
  const civil = parseCivil(input.date, input.time);

  const options = { inputSummary, inputGate: gate };

  const bazi = computeBazi(options, civil);
  const astro = computeAstro(options, civil, input.tz);
  const ziwei = computeZiwei(options, civil);

  const conflicts = detectConflicts(gate, bazi, astro, ziwei);

  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    inputSummary,
    inputGate: gate,
    bazi,
    astro,
    ziwei,
    conflicts,
    disclosure: DISCLOSURE,
  };
}

export interface SliceBundle {
  bazi: BaziSlice;
  astro: AstroSlice;
  ziwei: ZiweiSlice | null;
}

/**
 * Split a unified chart into isolated slices.
 * Each slice carries only its own payload; no system sees another system's data.
 */
export function splitChartIntoSlices(chart: UnifiedCantongChart): SliceBundle {
  const bazi: BaziSlice = {
    schemaVersion: chart.schemaVersion,
    generatedAt: chart.generatedAt,
    system: 'bazi',
    inputSummary: chart.inputSummary,
    inputGate: chart.inputGate,
    bazi: chart.bazi,
  };

  const astro: AstroSlice = {
    schemaVersion: chart.schemaVersion,
    generatedAt: chart.generatedAt,
    system: 'astro',
    inputSummary: chart.inputSummary,
    inputGate: chart.inputGate,
    astro: chart.astro,
  };

  const ziwei: ZiweiSlice | null =
    chart.ziwei === null
      ? null
      : {
          schemaVersion: chart.schemaVersion,
          generatedAt: chart.generatedAt,
          system: 'ziwei',
          inputSummary: chart.inputSummary,
          inputGate: chart.inputGate,
          ziwei: chart.ziwei,
        };

  return { bazi, astro, ziwei };
}

/** Flatten a slice bundle into the ordered list the CLI writes to disk. */
export function sliceList(bundle: SliceBundle): CantongSlice[] {
  const list: CantongSlice[] = [bundle.bazi, bundle.astro];
  if (bundle.ziwei !== null) {
    list.push(bundle.ziwei);
  }
  return list;
}

export { resolveCity as lookupCity };
