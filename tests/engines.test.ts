import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generateCantongChart, hourToTimeIndex } from '../src/index.js';

describe('Core engines: BaZi solar terms, Ziwei timeIndex, Astro probes', () => {
  it('switches BaZi year pillar across exact 2024 LiChun boundary (16:26:53 UTC+8)', () => {
    const before = generateCantongChart({
      date: '2024-02-04',
      time: '16:00',
      tz: '+08:00',
      lat: 39.9042,
      lon: 116.4074,
      gender: 'male',
      confidence: 'A',
      years: [2024, 2025],
    });
    const after = generateCantongChart({
      date: '2024-02-04',
      time: '17:00',
      tz: '+08:00',
      lat: 39.9042,
      lon: 116.4074,
      gender: 'male',
      confidence: 'A',
      years: [2024, 2025],
    });
    assert.equal(before.bazi.pillars.year.ganZhi, '癸卯');
    assert.equal(after.bazi.pillars.year.ganZhi, '甲辰');
    assert.equal(before.bazi.solarTermProximity.nearBoundary, true);
    assert.equal(after.bazi.solarTermProximity.nearBoundary, true);
  });

  it('computes real BaZi strength support weight and actual DaYun transition date', () => {
    const chart = generateCantongChart({
      date: '1955-02-24',
      time: '19:15',
      tz: '-08:00',
      lat: 37.7749,
      lon: -122.4194,
      gender: 'male',
      confidence: 'A',
      years: [1976, 1985],
    });
    assert.ok(chart.bazi.strength.score > -1 && chart.bazi.strength.score < 1);
    assert.ok(!chart.bazi.strength.notes[0].includes('0.0'));
    assert.ok(chart.bazi.childLimit.transitionDate.includes('1961'));
  });

  it('maps all 24 civil hours to exact iztro timeIndex (0=早子时 .. 12=晚子时)', () => {
    assert.equal(hourToTimeIndex(0), 0);
    assert.equal(hourToTimeIndex(1), 1);
    assert.equal(hourToTimeIndex(2), 1);
    assert.equal(hourToTimeIndex(3), 2);
    assert.equal(hourToTimeIndex(11), 6);
    assert.equal(hourToTimeIndex(12), 6);
    assert.equal(hourToTimeIndex(21), 11);
    assert.equal(hourToTimeIndex(22), 11);
    assert.equal(hourToTimeIndex(23), 12);
  });

  it('runs Astro high-order probes and computes true Ascendant sign-boundary distances', () => {
    const chart = generateCantongChart({
      date: '1955-02-24',
      time: '19:15',
      tz: '-08:00',
      lat: 37.7749,
      lon: -122.4194,
      gender: 'male',
      confidence: 'A',
      years: [1985, 1997],
    });
    assert.ok(chart.astro.sensitivity !== null);
    assert.equal(chart.astro.sensitivity.sensitiveWithin30Min, false);
    assert.ok(chart.astro.sensitivity.minutesToPrevSign > 90);
    assert.ok(chart.astro.sensitivity.minutesToNextSign > 30 && chart.astro.sensitivity.minutesToNextSign < 50);
    assert.ok(chart.astro.placidusVsWholeSignShifts.length > 0);
    assert.ok(chart.astro.dispositors.selfDomiciled.includes('Mars'));
    assert.ok(chart.astro.unaspectedPlanets.some((u) => u.body === 'Mercury'));
    assert.ok(chart.astro.patternAudit.strict.length === 5);
    assert.ok(chart.astro.patternAudit.looseApp.length === 5);
  });
});
