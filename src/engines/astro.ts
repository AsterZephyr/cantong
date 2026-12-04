/**
 * Western astrology engine, backed by astronomy-engine.
 *
 * Longitudes are geocentric tropical true-ecliptic-of-date, computed as
 * J2000 geocentric vectors rotated into the ecliptic of date. Angles, houses,
 * and diagnostics are layered on top of that single longitude source.
 */

import {
  Body,
  GeoVector,
  MakeTime,
  RotateVector,
  Rotation_EQJ_ECT,
  SiderealTime,
  e_tilt,
  type AstroTime,
} from 'astronomy-engine';

import type {
  AnnualProfection,
  AspectHit,
  AstroBodyName,
  AstroChart,
  AstroPoint,
  Distributions,
  DispositorChain,
  Dispositors,
  HouseCusps,
  HouseFlyStar,
  HouseShift,
  InputGateReport,
  InputSummary,
  MutualReception,
  OuterTransit,
  PatternAudit,
  PatternResult,
  SectInfo,
  UnaspectedPlanet,
  ZodiacElement,
  ZodiacModality,
} from '../types.js';
import { SCHEMA_VERSION } from '../types.js';
import { parseCivil, toUtcDate, parseTzOffsetMinutes } from '../input-gate.js';

const RAD = Math.PI / 180;

export const ZODIAC_SIGNS = [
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
] as const;

const SIGN_ELEMENT: ZodiacElement[] = [
  'fire',
  'earth',
  'air',
  'water',
  'fire',
  'earth',
  'air',
  'water',
  'fire',
  'earth',
  'air',
  'water',
];

const SIGN_MODALITY: ZodiacModality[] = [
  'cardinal',
  'fixed',
  'mutable',
  'cardinal',
  'fixed',
  'mutable',
  'cardinal',
  'fixed',
  'mutable',
  'cardinal',
  'fixed',
  'mutable',
];

const CLASSICAL_RULERS: Record<string, string> = {
  Aries: 'Mars',
  Taurus: 'Venus',
  Gemini: 'Mercury',
  Cancer: 'Moon',
  Leo: 'Sun',
  Virgo: 'Mercury',
  Libra: 'Venus',
  Scorpio: 'Mars',
  Sagittarius: 'Jupiter',
  Capricorn: 'Saturn',
  Aquarius: 'Saturn',
  Pisces: 'Jupiter',
};

const MODERN_RULERS: Record<string, string> = {
  ...CLASSICAL_RULERS,
  Scorpio: 'Pluto',
  Aquarius: 'Uranus',
  Pisces: 'Neptune',
};

type PlanetName = Exclude<AstroBodyName, 'NorthNode' | 'SouthNode'>;

const PLANETS: PlanetName[] = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
];

function isPlanet(body: AstroBodyName): body is PlanetName {
  return (PLANETS as string[]).includes(body);
}

const BODY_MAP: Record<PlanetName, Body> = {
  Sun: Body.Sun,
  Moon: Body.Moon,
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
  Uranus: Body.Uranus,
  Neptune: Body.Neptune,
  Pluto: Body.Pluto,
};

const MAJOR_ASPECTS = [0, 60, 90, 120, 180];
const MINOR_ASPECTS = [150, 45];
const MINOR_ORB = 3;

export function norm360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function norm180(deg: number): number {
  let value = ((deg + 180) % 360 + 360) % 360 - 180;
  if (value === -180) value = 180;
  return value;
}

function angularSeparation(a: number, b: number): number {
  return Math.abs(norm180(a - b));
}

export function signIndexFor(lon: number): number {
  return Math.floor(norm360(lon) / 30);
}

export function signNameFor(lon: number): string {
  return ZODIAC_SIGNS[signIndexFor(lon)];
}

function eclipticLongitude(body: Body, time: AstroTime): number {
  const geo = GeoVector(body, time, true);
  const rotation = Rotation_EQJ_ECT(time);
  const vec = RotateVector(rotation, geo);
  return norm360((Math.atan2(vec.y, vec.x) * 180) / Math.PI);
}

/** Mean lunar node per Meeus, chapter 47. */
export function meanNodeLongitude(utc: Date): number {
  const jd = utc.getTime() / 86_400_000 + 2_440_587.5;
  const t = (jd - 2_451_545.0) / 36_525;
  return norm360(125.04452 - 1934.136261 * t + 0.0020708 * t * t + (t * t * t) / 450_000);
}

function formatDegree(lon: number): { sign: string; degInSign: number } {
  const sign = signNameFor(lon);
  return { sign, degInSign: Math.round((norm360(lon) % 30) * 1000) / 1000 };
}

/* ------------------------------------------------------------------ Angles */

export function computeMidheaven(ramcDeg: number, epsDeg: number): number {
  const ramc = ramcDeg * RAD;
  const eps = epsDeg * RAD;
  return norm360((Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) * 180) / Math.PI);
}

export function computeAscendant(ramcDeg: number, epsDeg: number, latDeg: number): number {
  const ramc = ramcDeg * RAD;
  const eps = epsDeg * RAD;
  const phi = latDeg * RAD;
  const y = Math.cos(ramc);
  const x = -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps));
  return norm360((Math.atan2(y, x) * 180) / Math.PI);
}

function raToLongitude(raDeg: number, epsDeg: number): number {
  const ra = raDeg * RAD;
  const eps = epsDeg * RAD;
  return norm360((Math.atan2(Math.sin(ra), Math.cos(ra) * Math.cos(eps)) * 180) / Math.PI);
}

function placidusCusp(ramc: number, eps: number, latDeg: number, kind: 11 | 12 | 2 | 3): number {
  const epsRad = eps * RAD;
  const phiRad = latDeg * RAD;
  let lon = norm360(ramc);

  for (let iteration = 0; iteration < 100; iteration += 1) {
    const decl = Math.asin(Math.max(-1, Math.min(1, Math.sin(epsRad) * Math.sin(lon * RAD))));
    const tanProduct = Math.tan(decl) * Math.tan(phiRad);
    const ad = (Math.asin(Math.max(-1, Math.min(1, tanProduct))) * 180) / Math.PI;
    const semiDiurnal = 90 + ad;
    const semiNocturnal = 90 - ad;

    let targetRa: number;
    switch (kind) {
      case 11:
        targetRa = ramc + semiDiurnal / 3;
        break;
      case 12:
        targetRa = ramc + (2 * semiDiurnal) / 3;
        break;
      case 2:
        targetRa = ramc + 180 - (2 * semiNocturnal) / 3;
        break;
      case 3:
        targetRa = ramc + 180 - semiNocturnal / 3;
        break;
    }

    const next = raToLongitude(targetRa, eps);
    if (Math.abs(norm180(next - lon)) < 1e-6) {
      return next;
    }
    lon = next;
  }
  return lon;
}

export function computePlacidusCusps(
  ramc: number,
  eps: number,
  latDeg: number,
): { cusps: number[]; wholeSignCusps: number[]; fallback: boolean; reason: string | null } {
  if (Math.abs(latDeg) >= 66) {
    const asc = computeAscendant(ramc, eps, latDeg);
    const startSign = signIndexFor(asc);
    const cusps = Array.from({ length: 12 }, (_, index) => norm360((startSign + index) * 30));
    return {
      cusps,
      wholeSignCusps: cusps,
      fallback: true,
      reason: '|latitude| >= 66 degrees: Placidus semi-arcs are undefined, fell back to Whole Sign.',
    };
  }

  const asc = computeAscendant(ramc, eps, latDeg);
  const mc = computeMidheaven(ramc, eps);
  const c11 = placidusCusp(ramc, eps, latDeg, 11);
  const c12 = placidusCusp(ramc, eps, latDeg, 12);
  const c2 = placidusCusp(ramc, eps, latDeg, 2);
  const c3 = placidusCusp(ramc, eps, latDeg, 3);

  const cusps = [
    asc,
    c2,
    c3,
    norm360(mc + 180),
    norm360(c11 + 180),
    norm360(c12 + 180),
    norm360(asc + 180),
    norm360(c2 + 180),
    norm360(c3 + 180),
    mc,
    c11,
    c12,
  ];

  const startSign = signIndexFor(asc);
  const wholeSignCusps = Array.from({ length: 12 }, (_, index) => norm360((startSign + index) * 30));

  return { cusps, wholeSignCusps, fallback: false, reason: null };
}

export function houseOfLongitude(lon: number, cusps: number[]): number {
  for (let index = 0; index < 12; index += 1) {
    const start = cusps[index];
    const end = cusps[(index + 1) % 12];
    const span = norm360(end - start);
    const offset = norm360(lon - start);
    if (offset < span || span === 0) {
      return index + 1;
    }
  }
  return 12;
}

/* ---------------------------------------------------------------- Aspects */

function majorOrb(a: string, b: string, exactAngle: number): number {
  const luminary = a === 'Sun' || a === 'Moon' || b === 'Sun' || b === 'Moon';
  if (exactAngle === 60) return luminary ? 6 : 5;
  return luminary ? 8 : 6;
}

function buildAspect(
  a: string,
  aLon: number,
  b: string,
  bLon: number,
  exactAngle: number,
  kind: 'major' | 'minor',
  maxOrb: number,
): AspectHit | null {
  const actual = angularSeparation(aLon, bLon);
  const orb = Math.abs(actual - exactAngle);
  if (orb > maxOrb) return null;
  return {
    kind,
    a,
    b,
    exactAngle,
    actualAngle: Math.round(actual * 1000) / 1000,
    orb: Math.round(orb * 1000) / 1000,
    tight: orb <= maxOrb / 2,
    maxOrb,
  };
}

interface AspectInput {
  name: string;
  lon: number;
}

function computeAspects(inputs: AspectInput[]): AspectHit[] {
  const out: AspectHit[] = [];
  for (let i = 0; i < inputs.length; i += 1) {
    for (let j = i + 1; j < inputs.length; j += 1) {
      const left = inputs[i];
      const right = inputs[j];
      for (const angle of MAJOR_ASPECTS) {
        const orb = majorOrb(left.name, right.name, angle);
        const hit = buildAspect(left.name, left.lon, right.name, right.lon, angle, 'major', orb);
        if (hit) out.push(hit);
      }
      for (const angle of MINOR_ASPECTS) {
        const hit = buildAspect(left.name, left.lon, right.name, right.lon, angle, 'minor', MINOR_ORB);
        if (hit) out.push(hit);
      }
    }
  }
  return out.sort((a, b) => a.orb - b.orb);
}

/* --------------------------------------------------------------- Patterns */

type PatternFinder = (
  points: AspectInput[],
  orbLimit: number,
) => { planets: string[]; degrees: number[]; maxOrb: number } | null;

function hasAspect(a: AspectInput, b: AspectInput, angle: number, orbLimit: number): number | null {
  const orb = Math.abs(angularSeparation(a.lon, b.lon) - angle);
  return orb <= orbLimit ? orb : null;
}

const findGrandTrine: PatternFinder = (points, orbLimit) => {
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      for (let k = j + 1; k < points.length; k += 1) {
        const a = points[i];
        const b = points[j];
        const c = points[k];
        const o1 = hasAspect(a, b, 120, orbLimit);
        const o2 = hasAspect(b, c, 120, orbLimit);
        const o3 = hasAspect(a, c, 120, orbLimit);
        if (o1 !== null && o2 !== null && o3 !== null) {
          return {
            planets: [a.name, b.name, c.name],
            degrees: [a.lon, b.lon, c.lon],
            maxOrb: Math.max(o1, o2, o3),
          };
        }
      }
    }
  }
  return null;
};

const findTSquare: PatternFinder = (points, orbLimit) => {
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      for (let k = j + 1; k < points.length; k += 1) {
        const trio = [points[i], points[j], points[k]];
        for (let apex = 0; apex < 3; apex += 1) {
          const base = [0, 1, 2].filter((index) => index !== apex).map((index) => trio[index]);
          const o1 = hasAspect(base[0], base[1], 180, orbLimit);
          const o2 = hasAspect(base[0], trio[apex], 90, orbLimit);
          const o3 = hasAspect(base[1], trio[apex], 90, orbLimit);
          if (o1 !== null && o2 !== null && o3 !== null) {
            return {
              planets: [base[0].name, base[1].name, trio[apex].name],
              degrees: [base[0].lon, base[1].lon, trio[apex].lon],
              maxOrb: Math.max(o1, o2, o3),
            };
          }
        }
      }
    }
  }
  return null;
};

const findYod: PatternFinder = (points, orbLimit) => {
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      for (let k = j + 1; k < points.length; k += 1) {
        const trio = [points[i], points[j], points[k]];
        for (let apex = 0; apex < 3; apex += 1) {
          const base = [0, 1, 2].filter((index) => index !== apex).map((index) => trio[index]);
          const o1 = hasAspect(base[0], base[1], 60, orbLimit);
          const o2 = hasAspect(base[0], trio[apex], 150, orbLimit);
          const o3 = hasAspect(base[1], trio[apex], 150, orbLimit);
          if (o1 !== null && o2 !== null && o3 !== null) {
            return {
              planets: [base[0].name, base[1].name, trio[apex].name],
              degrees: [base[0].lon, base[1].lon, trio[apex].lon],
              maxOrb: Math.max(o1, o2, o3),
            };
          }
        }
      }
    }
  }
  return null;
};

const findLearningTriangle: PatternFinder = (points, orbLimit) => {
  const required: [number, number, number][] = [
    [90, 120, 150],
    [90, 150, 120],
    [120, 90, 150],
    [120, 150, 90],
    [150, 90, 120],
    [150, 120, 90],
  ];
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      for (let k = j + 1; k < points.length; k += 1) {
        const a = points[i];
        const b = points[j];
        const c = points[k];
        for (const [ab, bc, ac] of required) {
          const o1 = hasAspect(a, b, ab, orbLimit);
          const o2 = hasAspect(b, c, bc, orbLimit);
          const o3 = hasAspect(a, c, ac, orbLimit);
          if (o1 !== null && o2 !== null && o3 !== null) {
            return {
              planets: [a.name, b.name, c.name],
              degrees: [a.lon, b.lon, c.lon],
              maxOrb: Math.max(o1, o2, o3),
            };
          }
        }
      }
    }
  }
  return null;
};

const findKite: PatternFinder = (points, orbLimit) => {
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      for (let k = j + 1; k < points.length; k += 1) {
        const trine = [points[i], points[j], points[k]];
        const o1 = hasAspect(trine[0], trine[1], 120, orbLimit);
        const o2 = hasAspect(trine[1], trine[2], 120, orbLimit);
        const o3 = hasAspect(trine[0], trine[2], 120, orbLimit);
        if (o1 === null || o2 === null || o3 === null) continue;

        for (const fourth of points) {
          if (trine.some((item) => item.name === fourth.name)) continue;
          for (let apex = 0; apex < 3; apex += 1) {
            const rest = [0, 1, 2].filter((index) => index !== apex).map((index) => trine[index]);
            const opp = hasAspect(fourth, trine[apex], 180, orbLimit);
            const s1 = hasAspect(fourth, rest[0], 60, orbLimit);
            const s2 = hasAspect(fourth, rest[1], 60, orbLimit);
            if (opp !== null && s1 !== null && s2 !== null) {
              return {
                planets: [trine[0].name, trine[1].name, trine[2].name, fourth.name],
                degrees: [trine[0].lon, trine[1].lon, trine[2].lon, fourth.lon],
                maxOrb: Math.max(o1, o2, o3, opp, s1, s2),
              };
            }
          }
        }
      }
    }
  }
  return null;
};

const PATTERN_FINDERS: { name: PatternResult['pattern']; find: PatternFinder; note: string }[] = [
  { name: 'GrandTrine', find: findGrandTrine, note: 'Three planets in mutual 120 degree trine.' },
  { name: 'Kite', find: findKite, note: 'Grand trine plus a fourth planet sextile two trine points and opposite the third.' },
  { name: 'TSquare', find: findTSquare, note: 'Opposition between two planets, both square a third apex planet.' },
  { name: 'Yod', find: findYod, note: 'Sextile base with two quincunx aspects to an apex planet.' },
  {
    name: 'LearningTriangle',
    find: findLearningTriangle,
    note: 'Closed 90 + 120 + 150 degree triangle.',
  },
];

function runPatternAudit(points: AspectInput[]): PatternAudit {
  const strictMaxOrb = 3;
  const looseMaxOrb = 6;

  const audit = (orbLimit: number): PatternResult[] =>
    PATTERN_FINDERS.map(({ name, find, note }) => {
      const hit = find(points, orbLimit);
      return {
        pattern: name,
        status: hit === null ? 'absent' : orbLimit === strictMaxOrb ? 'confirmed' : 'marginal',
        planets: hit === null ? [] : hit.planets,
        degrees: hit === null ? [] : hit.degrees.map((value) => Math.round(value * 1000) / 1000),
        maxOrb: hit === null ? 0 : Math.round(hit.maxOrb * 1000) / 1000,
        note,
      } satisfies PatternResult;
    });

  const strict = audit(strictMaxOrb);
  const loose = audit(looseMaxOrb);

  return {
    strict,
    looseApp: loose.map((item, index) => {
      if (item.status !== 'marginal') return item;
      const strictItem = strict[index];
      return strictItem.status === 'confirmed' ? { ...item, status: 'confirmed' as const } : item;
    }),
    standards: { strictMaxOrb, looseMaxOrb },
  };
}

/* ------------------------------------------------------------- Dispositors */

export function computeDispositors(points: AstroPoint[]): Dispositors {
  const planets = points.filter((point) => isPlanet(point.body));

  const chainFor = (start: AstroPoint, rulers: Record<string, string>): DispositorChain => {
    const chain: string[] = [start.body];
    let current = start;
    let endsIn: DispositorChain['endsIn'] = 'root';
    for (let step = 0; step < 12; step += 1) {
      const ruler = rulers[current.sign];
      if (ruler === undefined) {
        endsIn = 'root';
        break;
      }
      if (ruler === current.body) {
        endsIn = 'self';
        break;
      }
      if (chain.includes(ruler)) {
        chain.push(ruler);
        endsIn = 'loop';
        break;
      }
      chain.push(ruler);
      const next = planets.find((item) => item.body === ruler);
      if (next === undefined) {
        endsIn = 'root';
        break;
      }
      current = next;
    }
    return {
      planet: start.body,
      sign: start.sign,
      ruler: rulers[start.sign] ?? 'unknown',
      chain,
      endsIn,
    };
  };

  const selfDomiciled = planets
    .filter((planet) => MODERN_RULERS[planet.sign] === planet.body)
    .map((planet) => planet.body);

  const mutualReceptions: MutualReception[] = [];
  for (let i = 0; i < planets.length; i += 1) {
    for (let j = i + 1; j < planets.length; j += 1) {
      const a = planets[i];
      const b = planets[j];
      if (MODERN_RULERS[a.sign] === b.body && MODERN_RULERS[b.sign] === a.body) {
        mutualReceptions.push({ a: a.body, b: b.body, signA: a.sign, signB: b.sign });
      }
    }
  }

  return {
    classical: planets.map((planet) => chainFor(planet, CLASSICAL_RULERS)),
    modern: planets.map((planet) => chainFor(planet, MODERN_RULERS)),
    selfDomiciled,
    mutualReceptions,
  };
}

/* ---------------------------------------------------------- Distributions */

function buildDistributions(points: AstroPoint[], housesEnabled: boolean): Distributions {
  const elements: Record<ZodiacElement, number> = { fire: 0, earth: 0, air: 0, water: 0 };
  const modalities: Record<ZodiacModality, number> = { cardinal: 0, fixed: 0, mutable: 0 };

  for (const point of points) {
    if (!isPlanet(point.body)) continue;
    elements[SIGN_ELEMENT[point.signIndex]] += 1;
    modalities[SIGN_MODALITY[point.signIndex]] += 1;
  }

  let hemispheres: Distributions['hemispheres'] = null;
  if (housesEnabled) {
    const counts = { east: 0, west: 0, north: 0, south: 0 };
    for (const point of points) {
      if (!isPlanet(point.body) || point.house === null) continue;
      const house = point.house;
      if ([10, 11, 12, 1, 2, 3].includes(house)) counts.east += 1;
      else counts.west += 1;
      if (house >= 7) counts.south += 1;
      else counts.north += 1;
    }
    hemispheres = counts;
  }

  return { elements, modalities, hemispheres };
}

/* ------------------------------------------------------------------- Sect */

function computeSect(
  sunLon: number,
  ramc: number,
  eps: number,
  lat: number,
): SectInfo {
  // Right ascension of the Sun from its ecliptic longitude, then its altitude.
  const ra = Math.atan2(Math.sin(sunLon * RAD) * Math.cos(eps * RAD), Math.cos(sunLon * RAD));
  const raDeg = norm360((ra * 180) / Math.PI);
  const decl = Math.asin(Math.sin(eps * RAD) * Math.sin(sunLon * RAD));
  const hourAngle = norm180(ramc - raDeg) * RAD;
  const altitude = Math.asin(
    Math.sin(lat * RAD) * Math.sin(decl) +
      Math.cos(lat * RAD) * Math.cos(decl) * Math.cos(hourAngle),
  );
  const above = altitude > 0;
  return {
    type: above ? 'day' : 'night',
    sunAboveHorizon: above,
    primaryLuminary: above ? 'Sun' : 'Moon',
    inSectBenefic: above ? 'Jupiter' : 'Venus',
    inSectMalefic: above ? 'Saturn' : 'Mars',
    outOfSectMalefic: above ? 'Mars' : 'Saturn',
    note: above
      ? 'Day chart: Sun above the horizon; Jupiter is the in-sect benefic.'
      : 'Night chart: Sun below the horizon; Venus is the in-sect benefic.',
  };
}

/* --------------------------------------------------------- House fly stars */

function buildHouseFlyStars(points: AstroPoint[], cusps: number[]): HouseFlyStar[] {
  return cusps.map((cusp, index) => {
    const sign = signNameFor(cusp);
    const classicalRuler = CLASSICAL_RULERS[sign] ?? null;
    const modernRuler = MODERN_RULERS[sign] ?? null;
    const classicalPlacement = points.find((item) => item.body === classicalRuler) ?? null;
    const modernPlacement = points.find((item) => item.body === modernRuler) ?? null;
    return {
      house: index + 1,
      cuspSign: sign,
      cuspDegree: Math.round((norm360(cusp) % 30) * 1000) / 1000,
      planets: points
        .filter((item) => item.house === index + 1 && isPlanet(item.body))
        .map((item) => item.body),
      classicalRuler,
      classicalRulerHouse: classicalPlacement?.house ?? null,
      modernRuler,
      modernRulerHouse: modernPlacement?.house ?? null,
    };
  });
}

/* -------------------------------------------------------------- Profections */

function buildProfections(
  points: AstroPoint[],
  cusps: number[],
  birthYear: number,
  years: [number, number],
): AnnualProfection[] {
  const out: AnnualProfection[] = [];
  for (let year = years[0]; year <= years[1]; year += 1) {
    const age = year - birthYear;
    const house = (age % 12) + 1;
    const sign = signNameFor(cusps[house - 1]);
    const lord = CLASSICAL_RULERS[sign] ?? 'unknown';
    const placement = points.find((item) => item.body === lord);
    out.push({
      year,
      age,
      house,
      sign,
      lord,
      lordNatalPlacement: {
        body: lord,
        sign: placement?.sign ?? 'unknown',
        house: placement?.house ?? null,
      },
    });
  }
  return out;
}

/* ----------------------------------------------------------------- Transits */

const OUTER_PLANETS: Body[] = [Body.Jupiter, Body.Saturn, Body.Uranus, Body.Neptune, Body.Pluto];
const OUTER_NAMES = ['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'] as const;
const TRANSIT_ASPECTS: { angle: number; label: string }[] = [
  { angle: 0, label: 'conjunction' },
  { angle: 90, label: 'square' },
  { angle: 180, label: 'opposition' },
];

function buildOuterTransits(
  natalPoints: { name: string; lon: number }[],
  years: [number, number],
  births: { year: number; month: number; day: number },
): OuterTransit[] {
  const hits: OuterTransit[] = [];
  const stepDays = 5;

  for (let year = years[0]; year <= years[1]; year += 1) {
    const start = Date.UTC(year, 0, 1);
    const end = Date.UTC(year + 1, 0, 1);
    for (let ms = start; ms < end; ms += stepDays * 86_400_000) {
      const date = new Date(ms);
      const time = MakeTime(date);
      for (let index = 0; index < OUTER_PLANETS.length; index += 1) {
        const lon = eclipticLongitude(OUTER_PLANETS[index], time);
        for (const natal of natalPoints) {
          for (const aspect of TRANSIT_ASPECTS) {
            const orb = Math.abs(angularSeparation(lon, natal.lon) - aspect.angle);
            if (orb <= 1.0) {
              hits.push({
                year,
                transitPlanet: OUTER_NAMES[index],
                aspect: aspect.label,
                natalPoint: natal.name,
                exactDegrees: Math.round(lon * 1000) / 1000,
                date: date.toISOString().slice(0, 10),
                orb: Math.round(orb * 1000) / 1000,
              });
            }
          }
        }
      }
    }
  }

  // Keep the tightest contact per (planet, aspect, natal point, year).
  const best = new Map<string, OuterTransit>();
  for (const hit of hits) {
    const key = `${hit.year}|${hit.transitPlanet}|${hit.aspect}|${hit.natalPoint}`;
    const current = best.get(key);
    if (current === undefined || hit.orb < current.orb) {
      best.set(key, hit);
    }
  }

  return Array.from(best.values())
    .sort((a, b) => a.orb - b.orb)
    .slice(0, 20);
}

/* -------------------------------------------------------------- Ascendant */

function ascendantAt(utcMs: number, lon: number, lat: number): number {
  const date = new Date(utcMs);
  const time = MakeTime(date);
  const gast = SiderealTime(time);
  const ramc = norm360(gast * 15 + lon);
  const eps = e_tilt(time).tobl;
  return computeAscendant(ramc, eps, lat);
}

function scanSensitivity(
  birthUtcMs: number,
  lon: number,
  lat: number,
): AstroChart['sensitivity'] {
  const base = ascendantAt(birthUtcMs, lon, lat);

  const step = 60_000;
  const prevSign = signIndexFor(base);
  const nextSign = signIndexFor(base);

  const findBoundary = (direction: -1 | 1): number => {
    const limit = 240;
    let lastInsideMinutes = 0;
    for (let minute = 2; minute <= limit; minute += 2) {
      const asc = ascendantAt(birthUtcMs + direction * minute * step, lon, lat);
      if (signIndexFor(asc) !== prevSign) {
        // Bisect between the last inside minute and this crossing.
        let low = lastInsideMinutes;
        let high = minute;
        for (let iteration = 0; iteration < 20; iteration += 1) {
          const mid = (low + high) / 2;
          const midAsc = ascendantAt(birthUtcMs + direction * mid * step, lon, lat);
          if (signIndexFor(midAsc) === prevSign) low = mid;
          else high = mid;
        }
        return high;
      }
      lastInsideMinutes = minute;
    }
    return limit + 1;
  };

  const minutesToPrevSign = findBoundary(-1);
  const minutesToNextSign = findBoundary(1);

  const scans: { minute: number; ascendant: number }[] = [];
  for (let minute = -30; minute <= 30; minute += 5) {
    scans.push({
      minute,
      ascendant: Math.round(ascendantAt(birthUtcMs + minute * step, lon, lat) * 1000) / 1000,
    });
  }

  return {
    sensitiveWithin30Min: minutesToPrevSign <= 30 || minutesToNextSign <= 30,
    minutesToPrevSign: Math.round(minutesToPrevSign * 1000) / 1000,
    minutesToNextSign: Math.round(minutesToNextSign * 1000) / 1000,
    ascAtMinus30: Math.round(ascendantAt(birthUtcMs - 30 * step, lon, lat) * 1000) / 1000,
    ascAtPlus30: Math.round(ascendantAt(birthUtcMs + 30 * step, lon, lat) * 1000) / 1000,
    scans,
  };
}

/* ------------------------------------------------------------------ Engine */

export interface AstroEngineOptions {
  inputSummary: InputSummary;
  inputGate: InputGateReport;
}

export function computeAstro(
  options: AstroEngineOptions,
  civil: { year: number; month: number; day: number; hour: number; minute: number },
  tz: string,
): AstroChart {
  const { inputSummary, inputGate } = options;
  const housesEnabled = inputGate.confidence === 'A';

  const utc = toUtcDate({ ...civil, second: 0 }, parseTzOffsetMinutes(tz));
  const time = MakeTime(utc);
  const timePlus = MakeTime(new Date(utc.getTime() + 3_600_000));
  const timeMinus = MakeTime(new Date(utc.getTime() - 3_600_000));

  const points: AstroPoint[] = [];

  for (const name of PLANETS) {
    const body = BODY_MAP[name];
    const lon = eclipticLongitude(body, time);
    const plus = eclipticLongitude(body, timePlus);
    const minus = eclipticLongitude(body, timeMinus);
    const speed = (norm180(plus - minus) * 12);
    const { sign, degInSign } = formatDegree(lon);
    const isLuminary = name === 'Sun' || name === 'Moon';
    points.push({
      body: name,
      lon: Math.round(lon * 1_000_000) / 1_000_000,
      sign,
      signIndex: signIndexFor(lon),
      degInSign,
      speed: Math.round(speed * 1000) / 1000,
      retrograde: isLuminary ? false : speed < 0,
      house: null,
      wholeSignHouse: null,
      isMeanNode: false,
    });
  }

  const nodeNow = meanNodeLongitude(utc);
  const nodePlus = meanNodeLongitude(new Date(utc.getTime() + 3_600_000));
  const nodeMinus = meanNodeLongitude(new Date(utc.getTime() - 3_600_000));
  const nodeSpeed = norm180(nodePlus - nodeMinus) * 12;

  const northNode: AstroPoint = {
    body: 'NorthNode',
    lon: Math.round(nodeNow * 1_000_000) / 1_000_000,
    sign: signNameFor(nodeNow),
    signIndex: signIndexFor(nodeNow),
    degInSign: Math.round((nodeNow % 30) * 1000) / 1000,
    speed: Math.round(nodeSpeed * 1000) / 1000,
    retrograde: nodeSpeed < 0,
    house: null,
    wholeSignHouse: null,
    isMeanNode: true,
  };
  const southLon = norm360(nodeNow + 180);
  const southNode: AstroPoint = {
    body: 'SouthNode',
    lon: Math.round(southLon * 1_000_000) / 1_000_000,
    sign: signNameFor(southLon),
    signIndex: signIndexFor(southLon),
    degInSign: Math.round((southLon % 30) * 1000) / 1000,
    speed: Math.round(nodeSpeed * 1000) / 1000,
    retrograde: nodeSpeed < 0,
    house: null,
    wholeSignHouse: null,
    isMeanNode: true,
  };
  points.push(northNode, southNode);

  let houses: HouseCusps | null = null;
  let sensitivity: AstroChart['sensitivity'] = null;
  let sect: SectInfo | null = null;

  if (housesEnabled) {
    const gast = SiderealTime(time);
    const ramc = norm360(gast * 15 + inputSummary.lon);
    const eps = e_tilt(time).tobl;
    const { cusps, wholeSignCusps, fallback, reason } = computePlacidusCusps(
      ramc,
      eps,
      inputSummary.lat,
    );

    for (const point of points) {
      point.house = houseOfLongitude(point.lon, cusps);
      point.wholeSignHouse = houseOfLongitude(point.lon, wholeSignCusps);
    }

    houses = {
      system: 'placidus',
      cusps: cusps.map((item) => Math.round(item * 1_000_000) / 1_000_000),
      cuspSigns: cusps.map((item) => signNameFor(item)),
      angles: {
        ascendant: Math.round(cusps[0] * 1_000_000) / 1_000_000,
        midheaven: Math.round(cusps[9] * 1_000_000) / 1_000_000,
        descendant: Math.round(cusps[6] * 1_000_000) / 1_000_000,
        imumCoeli: Math.round(cusps[3] * 1_000_000) / 1_000_000,
      },
      ramc: Math.round(ramc * 1_000_000) / 1_000_000,
      obliquity: Math.round(eps * 1_000_000) / 1_000_000,
      wholeSignCusps: wholeSignCusps.map((item) => Math.round(item * 1_000_000) / 1_000_000),
      fallbackToWholeSign: fallback,
      fallbackReason: reason,
    };

    sect = computeSect(points[0].lon, ramc, eps, inputSummary.lat);
    sensitivity = scanSensitivity(utc.getTime(), inputSummary.lon, inputSummary.lat);
  }

  const aspectInputs: AspectInput[] = points
    .filter((point) => isPlanet(point.body) || point.body === 'NorthNode')
    .map((point) => ({ name: point.body, lon: point.lon }));

  if (housesEnabled && houses !== null) {
    aspectInputs.push({ name: 'ASC', lon: houses.angles.ascendant });
    aspectInputs.push({ name: 'MC', lon: houses.angles.midheaven });
  }

  const aspects = computeAspects(aspectInputs);

  const unaspectedPlanets = points
    .filter((point) => isPlanet(point.body))
    .map((point) => {
      const hasMajor = aspects.some(
        (aspect) =>
          aspect.kind === 'major' &&
          (aspect.a === point.body || aspect.b === point.body) &&
          !['ASC', 'MC'].includes(aspect.a) &&
          !['ASC', 'MC'].includes(aspect.b),
      );
      if (hasMajor) return null;
      return {
        body: point.body,
        tightestMinorAspects: aspects
          .filter(
            (aspect) =>
              aspect.kind === 'minor' &&
              (aspect.a === point.body || aspect.b === point.body),
          )
          .slice(0, 3),
      } satisfies UnaspectedPlanet;
    })
    .filter((item): item is UnaspectedPlanet => item !== null);

  const patternAudit = runPatternAudit(
    points.filter((point) => isPlanet(point.body)).map((point) => ({ name: point.body, lon: point.lon })),
  );

  const houseFlyStars = housesEnabled && houses !== null ? buildHouseFlyStars(points, houses.cusps) : [];

  const years = inputSummary.years ?? [civil.year + 1, civil.year + 5];
  const annualProfections =
    housesEnabled && houses !== null
      ? buildProfections(points, houses.wholeSignCusps, civil.year, years)
      : [];

  const transitTargets: AspectInput[] = points
    .filter((point) => ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars'].includes(point.body))
    .map((point) => ({ name: point.body, lon: point.lon }));
  if (housesEnabled && houses !== null) {
    transitTargets.push({ name: 'ASC', lon: houses.angles.ascendant });
    transitTargets.push({ name: 'MC', lon: houses.angles.midheaven });
  }

  const outerTransits = buildOuterTransits(transitTargets, years, civil);

  const shifts: HouseShift[] = [];
  if (housesEnabled && houses !== null) {
    for (const point of points) {
      if (!isPlanet(point.body) || point.house === null || point.wholeSignHouse === null) {
        continue;
      }
      if (point.house === point.wholeSignHouse) continue;
      const angles = [
        { point: 'ASC' as const, value: houses.angles.ascendant },
        { point: 'MC' as const, value: houses.angles.midheaven },
        { point: 'DSC' as const, value: houses.angles.descendant },
        { point: 'IC' as const, value: houses.angles.imumCoeli },
      ];
      let nearest: HouseShift['angularProximity'] = null;
      for (const angle of angles) {
        const orb = angularSeparation(point.lon, angle.value);
        if (orb <= 6 && (nearest === null || orb < nearest.orb)) {
          nearest = { point: angle.point, orb: Math.round(orb * 1000) / 1000 };
        }
      }
      shifts.push({
        body: point.body,
        placidusHouse: point.house,
        wholeSignHouse: point.wholeSignHouse,
        angularProximity: nearest,
      });
    }
  }

  const engineNotes = [
    'Longitudes are geocentric tropical true-ecliptic-of-date from astronomy-engine J2000 vectors rotated by Rotation_EQJ_ECT.',
    'Mean node per Meeus chapter 47; the nodes are explicitly labelled meanNode.',
    housesEnabled
      ? 'Placidus cusps computed by semi-arc iteration to 1e-6 degrees; whole-sign cusps reported alongside.'
      : 'Houses disabled for this confidence tier; house and angle diagnostics are omitted.',
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    system: 'astro',
    inputSummary,
    inputGate,
    housesEnabled,
    utcInstant: utc.toISOString(),
    points,
    houses,
    placidusVsWholeSignShifts: shifts,
    sensitivity,
    sect,
    distributions: buildDistributions(points, housesEnabled),
    dispositors: computeDispositors(points),
    aspects,
    unaspectedPlanets,
    patternAudit,
    houseFlyStars,
    annualProfections,
    outerTransits,
    engineNotes,
  };
}

/** Convenience wrapper used by tests and the CLI. */
export function computeAstroFromInput(
  input: { date: string; time?: string; tz: string; lat: number; lon: number },
  options: AstroEngineOptions,
): AstroChart {
  const civil = parseCivil(input.date, input.time);
  return computeAstro(options, civil, input.tz);
}
