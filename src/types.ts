/**
 * Cantong public type surface.
 *
 * Three systems share one input model but never share payloads: each engine
 * returns its own chart type, and the slice types below physically isolate a
 * single system so that one system can be audited without reading the others.
 */

export const SCHEMA_VERSION = '1.0.0';

export type ConfidenceTier = 'A' | 'B' | 'C';
export type Gender = 'male' | 'female';

/** How much of each system a confidence tier unlocks. */
export interface ModuleGating {
  bazi: 'full' | 'three-pillars';
  astro: 'full' | 'no-houses';
  ziwei: 'full' | 'disabled';
}

export interface BirthInput {
  /**
   * Birth date, YYYY-MM-DD. Gregorian unless `lunar` is true, in which case the
   * month and day are the lunar month number and lunar day.
   */
  date: string;
  /** Treat `date` as a lunar (农历) date and convert it to Gregorian. */
  lunar?: boolean;
  /** With `lunar`, mark the repeated leap month (闰月). */
  leapMonth?: boolean;
  /** 24h civil clock time, HH:MM. Omitted means the hour is unknown. */
  time?: string;
  /** Fixed UTC offset such as "+08:00" or "-08:00". */
  tz: string;
  lat: number;
  lon: number;
  city?: string;
  gender: Gender;
  confidence: ConfidenceTier;
  /** Inclusive Gregorian year range for annual/profection/transit output. */
  years?: [number, number];
}

/** Where a converted lunar birth date came from. Present only for lunar input. */
export interface LunarSource {
  year: number;
  /** Plain lunar month number, 1 to 12. */
  month: number;
  day: number;
  leapMonth: boolean;
  /** Chinese lunar label such as "农历乙亥年七月廿五". */
  label: string;
  /** The Gregorian date the lunar date was converted to, YYYY-MM-DD. */
  solarDate: string;
}

export interface InputSummary {
  /** Gregorian date used by every engine. */
  date: string;
  /** Present only when the input was a lunar date. */
  lunarSource?: LunarSource;
  time: string | null;
  tz: string;
  city: string | null;
  lat: number;
  lon: number;
  gender: Gender;
  confidence: ConfidenceTier;
  years: [number, number] | null;
}

export interface TrueSolarTimeInfo {
  /** Civil clock time as supplied, HH:MM. */
  civilTime: string;
  /** Civil time shifted by longitude correction and equation of time, HH:MM. */
  trueSolarTime: string;
  /** Total shift applied to the civil clock, in minutes. */
  offsetMinutes: number;
  /** Longitude-only correction, in minutes: (lon - standardMeridian) * 4. */
  longitudeCorrectionMinutes: number;
  /** Equation of time contribution, in minutes. */
  equationOfTimeMinutes: number;
  /** Central meridian of the civil timezone, in degrees. */
  standardMeridian: number;
  /** True when the shift moves the instant into a different 2-hour 时辰. */
  crossesShichenBoundary: boolean;
  civilShichenIndex: number;
  trueSolarShichenIndex: number;
}

export interface ChinaDstWarning {
  detected: boolean;
  detail: string | null;
  /** The matched national window, when one applies. */
  window: { start: string; end: string } | null;
}

export interface InputGateReport {
  /** Effective tier after any automatic downgrade. */
  confidence: ConfidenceTier;
  /** Tier as requested by the caller. */
  requestedConfidence: ConfidenceTier;
  modules: ModuleGating;
  timeProvided: boolean;
  chinaDstWarning: ChinaDstWarning;
  trueSolarTime: TrueSolarTimeInfo | null;
  warnings: string[];
}

/* ------------------------------------------------------------------ BaZi */

export interface HiddenStem {
  stem: string;
  type: 'main' | 'middle' | 'residual';
  tenGod: string;
}

export interface Pillar {
  others: string;
  ganZhi: string;
  stem: string;
  branch: string;
  naYin: string;
  hiddenStems: HiddenStem[];
  /** Ten god of this pillar's stem relative to the Day Master. */
  tenGod: string;
  /** 长生十二宫 of this pillar's stem upon this pillar's branch. */
  twelveStage: string;
  /** Two branches voided by this pillar's 旬 (旬空/空亡). */
  voidBranches: string[];
  isDayMaster: boolean;
}

export type PillarKey = 'year' | 'month' | 'day' | 'hour';

export interface BranchInteraction {
  kind:
    | 'clash'
    | 'sixCombine'
    | 'threeCombine'
    | 'halfCombine'
    | 'directionalCombine'
    | 'punishment'
    | 'harm'
    | 'hiddenCombine';
  branches: string[];
  pillars: PillarKey[];
  label: string;
  note: string;
}

export interface DaYun {
  index: number;
  ganZhi: string;
  startYear: number;
  endYear: number;
  startAge: number;
  endAge: number;
  tenGods: { stem: string; hidden: string[] };
}

export interface ChildLimitInfo {
  forward: boolean;
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  /** Gregorian date of the exact luck-cycle transition. */
  transitionDate: string;
}

export interface AnnualPillar {
  year: number;
  ganZhi: string;
  tenGod: string;
  age: number;
  activeDaYun: string | null;
  interactionsWithNatal: BranchInteraction[];
}

export interface ElementBalance {
  counts: Record<'wood' | 'fire' | 'earth' | 'metal' | 'water', number>;
  /** Counts restricted to the four stems/branches that always exist. */
  coreCounts: Record<'wood' | 'fire' | 'earth' | 'metal' | 'water', number>;
  dayMasterElement: 'wood' | 'fire' | 'earth' | 'metal' | 'water';
}

export interface StrengthAssessment {
  verdict: '偏强' | '中和' | '偏弱';
  heuristic: true;
  /** Raw deterministic score; higher means stronger. */
  score: number;
  notes: string[];
}

export interface SeasonalClimate {
  monthBranch: string;
  note: '寒' | '暖' | '燥' | '湿';
  detail: string;
}

export interface SolarTermProximity {
  /** Hours from birth to the nearest 节 that changes the month pillar. */
  distanceHours: number;
  nearest: { name: string; time: string; distanceHours: number } | null;
  /** True when the birth instant sits within 24 hours of that 节. */
  nearBoundary: boolean;
}

export interface BaziChart {
  schemaVersion: string;
  generatedAt: string;
  system: 'bazi';
  inputSummary: InputSummary;
  inputGate: InputGateReport;
  pillars: {
    year: Pillar;
    month: Pillar;
    day: Pillar;
    hour: Pillar | null;
  };
  /** 旬空 attached to the day and year pillars as required by the spec. */
  voids: { day: string[]; year: string[] };
  elementBalance: ElementBalance;
  seasonalClimate: SeasonalClimate;
  strength: StrengthAssessment;
  interactions: {
    clashes: BranchInteraction[];
    sixCombines: BranchInteraction[];
    threeCombines: BranchInteraction[];
    directionalCombines: BranchInteraction[];
    punishments: BranchInteraction[];
    harms: BranchInteraction[];
    hiddenCombines: BranchInteraction[];
  };
  /** BaZi 命宫, deliberately separate from the Ziwei 命宫. */
  baziMinggong: { ganZhi: string; note: string };
  solarTermProximity: SolarTermProximity;
  childLimit: ChildLimitInfo;
  decades: DaYun[];
  annuals: AnnualPillar[];
  engineNotes: string[];
}

/* ----------------------------------------------------------------- Astro */

export type AstroBodyName =
  | 'Sun'
  | 'Moon'
  | 'Mercury'
  | 'Venus'
  | 'Mars'
  | 'Jupiter'
  | 'Saturn'
  | 'Uranus'
  | 'Neptune'
  | 'Pluto'
  | 'NorthNode'
  | 'SouthNode';

export type ZodiacElement = 'fire' | 'earth' | 'air' | 'water';
export type ZodiacModality = 'cardinal' | 'fixed' | 'mutable';

export interface AstroPoint {
  body: AstroBodyName;
  /** Tropical true-ecliptic longitude of date, [0, 360). */
  lon: number;
  sign: string;
  signIndex: number;
  degInSign: number;
  /** Signed motion in degrees per day. Always 0 for the mean nodes. */
  speed: number;
  retrograde: boolean;
  /** Placidus house, or null when houses are disabled. */
  house: number | null;
  /** Whole-sign house, or null when houses are disabled. */
  wholeSignHouse: number | null;
  isMeanNode: boolean;
}

export interface AngleSet {
  ascendant: number;
  midheaven: number;
  descendant: number;
  imumCoeli: number;
}

export interface HouseCusps {
  system: 'placidus';
  cusps: number[];
  cuspSigns: string[];
  angles: AngleSet;
  ramc: number;
  obliquity: number;
  /** Whole-sign cusps, house 1 starting at the Ascendant sign 0°. */
  wholeSignCusps: number[];
  fallbackToWholeSign: boolean;
  fallbackReason: string | null;
}

export interface HouseShift {
  body: AstroBodyName;
  placidusHouse: number;
  wholeSignHouse: number;
  /** Signed distance in degrees from the nearest angular cusp. */
  angularProximity: {
    point: 'ASC' | 'MC' | 'DSC' | 'IC';
    orb: number;
  } | null;
}

export interface HouseFlyStar {
  house: number;
  cuspSign: string;
  cuspDegree: number;
  planets: AstroBodyName[];
  classicalRuler: string | null;
  classicalRulerHouse: number | null;
  modernRuler: string | null;
  modernRulerHouse: number | null;
}

export interface AscendantSensitivity {
  sensitiveWithin30Min: boolean;
  minutesToPrevSign: number;
  minutesToNextSign: number;
  ascAtMinus30: number;
  ascAtPlus30: number;
  scans: { minute: number; ascendant: number }[];
}

export interface SectInfo {
  type: 'day' | 'night';
  sunAboveHorizon: boolean;
  primaryLuminary: 'Sun' | 'Moon';
  inSectBenefic: 'Jupiter' | 'Venus';
  inSectMalefic: 'Saturn' | 'Mars';
  outOfSectMalefic: 'Mars' | 'Saturn';
  note: string;
}

export interface AspectHit {
  kind: 'major' | 'minor';
  a: string;
  b: string;
  exactAngle: number;
  actualAngle: number;
  orb: number;
  tight: boolean;
  maxOrb: number;
}

export interface UnaspectedPlanet {
  body: AstroBodyName;
  tightestMinorAspects: AspectHit[];
}

export type PatternName =
  | 'GrandTrine'
  | 'Kite'
  | 'TSquare'
  | 'Yod'
  | 'LearningTriangle';

export interface PatternResult {
  pattern: PatternName;
  status: 'confirmed' | 'marginal' | 'absent';
  planets: string[];
  degrees: number[];
  maxOrb: number;
  note: string;
}

export interface PatternAudit {
  strict: PatternResult[];
  looseApp: PatternResult[];
  standards: { strictMaxOrb: number; looseMaxOrb: number };
}

export interface DispositorChain {
  planet: string;
  sign: string;
  ruler: string;
  chain: string[];
  endsIn: 'self' | 'loop' | 'root';
}

export interface MutualReception {
  a: string;
  b: string;
  signA: string;
  signB: string;
}

export interface Dispositors {
  classical: DispositorChain[];
  modern: DispositorChain[];
  selfDomiciled: string[];
  mutualReceptions: MutualReception[];
}

export interface Distributions {
  elements: Record<ZodiacElement, number>;
  modalities: Record<ZodiacModality, number>;
  hemispheres: { east: number; west: number; north: number; south: number } | null;
}

export interface AnnualProfection {
  year: number;
  age: number;
  house: number;
  sign: string;
  lord: string;
  lordNatalPlacement: { body: string; sign: string; house: number | null };
}

export interface OuterTransit {
  year: number;
  transitPlanet: string;
  aspect: string;
  natalPoint: string;
  exactDegrees: number;
  /** ISO date of the closest sampled/refined contact. */
  date: string;
  orb: number;
}

export interface AstroChart {
  schemaVersion: string;
  generatedAt: string;
  system: 'astro';
  inputSummary: InputSummary;
  inputGate: InputGateReport;
  /** True only for Tier A. */
  housesEnabled: boolean;
  utcInstant: string;
  points: AstroPoint[];
  houses: HouseCusps | null;
  placidusVsWholeSignShifts: HouseShift[];
  sensitivity: AscendantSensitivity | null;
  sect: SectInfo | null;
  distributions: Distributions;
  dispositors: Dispositors;
  aspects: AspectHit[];
  unaspectedPlanets: UnaspectedPlanet[];
  patternAudit: PatternAudit;
  houseFlyStars: HouseFlyStar[];
  annualProfections: AnnualProfection[];
  outerTransits: OuterTransit[];
  engineNotes: string[];
}

/* ----------------------------------------------------------------- Ziwei */

export interface ZiweiStar {
  name: string;
  type: string;
  brightness?: string;
  mutagen?: string;
}

export interface ZiweiPalace {
  index: number;
  name: string;
  earthlyBranch: string;
  heavenlyStem: string;
  isBodyPalace: boolean;
  majorStars: ZiweiStar[];
  minorStars: ZiweiStar[];
  adjectiveStars: ZiweiStar[];
  decadal: { range: [number, number]; heavenlyStem: string; earthlyBranch: string };
}

export interface PowerVsHarvestAudit {
  auspicious: { stars: string[]; count: number };
  malefics: { stars: string[]; count: number };
  transformations: {
    lu: string[];
    quan: string[];
    ke: string[];
    ji: string[];
    count: number;
  };
  verdict: 'auspicious-dominant' | 'balanced' | 'malefic-dominant';
  note: string;
}

export interface ZiweiDaXian {
  index: number;
  range: [number, number];
  palace: string;
  heavenlyStem: string;
  earthlyBranch: string;
}

export interface ZiweiChart {
  schemaVersion: string;
  generatedAt: string;
  system: 'ziwei';
  inputSummary: InputSummary;
  inputGate: InputGateReport;
  solarDate: string;
  lunarDate: string;
  chineseDate: string;
  time: string;
  timeRange: string;
  timeIndex: number;
  fiveElementsClass: string;
  soul: string;
  body: string;
  mingPalaceBranch: string;
  shenPalaceBranch: string;
  palaces: ZiweiPalace[];
  powerVsHarvestAudit: PowerVsHarvestAudit;
  daXian: ZiweiDaXian[];
  engineNotes: string[];
}

/* ---------------------------------------------------------- Cross-system */

export type ConflictCategory =
  | 'terminology_minggong'
  | 'calendar_month_boundary'
  | 'timeline_transition_offset'
  | 'birth_time_sensitivity_asymmetry'
  | 'confidence_degradation';

export interface HardConflict {
  id: string;
  category: ConflictCategory;
  severity: 'high' | 'medium' | 'info';
  title: string;
  systems: ('bazi' | 'astro' | 'ziwei')[];
  summary: string;
  verificationQuestion: string;
}

export interface UnifiedCantongChart {
  schemaVersion: string;
  generatedAt: string;
  inputSummary: InputSummary;
  inputGate: InputGateReport;
  bazi: BaziChart;
  astro: AstroChart;
  ziwei: ZiweiChart | null;
  conflicts: HardConflict[];
  disclosure: string[];
}

/* ----------------------------------------------------------------- Slices */

export interface BaziSlice {
  schemaVersion: string;
  generatedAt: string;
  system: 'bazi';
  inputSummary: InputSummary;
  inputGate: InputGateReport;
  bazi: BaziChart;
}

export interface AstroSlice {
  schemaVersion: string;
  generatedAt: string;
  system: 'astro';
  inputSummary: InputSummary;
  inputGate: InputGateReport;
  astro: AstroChart;
}

export interface ZiweiSlice {
  schemaVersion: string;
  generatedAt: string;
  system: 'ziwei';
  inputSummary: InputSummary;
  inputGate: InputGateReport;
  ziwei: ZiweiChart;
}

export type CantongSlice = BaziSlice | AstroSlice | ZiweiSlice;
