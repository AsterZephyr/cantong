import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInputGate,
  computeTrueSolarTime,
  detectChinaDst,
  generateCantongChart,
  resolveCity,
} from '../src/index.js';

describe('Input gate: confidence tiers, China DST, true solar time', () => {
  it('resolves built-in cities in both English and Chinese', () => {
    assert.ok(resolveCity('Beijing') !== null);
    assert.ok(resolveCity('北京') !== null);
    assert.ok(resolveCity('San Francisco') !== null);
    assert.equal(resolveCity('NonExistentCityXYZ'), null);
  });

  it('auto-downgrades to Tier C when birth time is omitted', () => {
    const chart = generateCantongChart({
      date: '1995-08-20',
      tz: '+08:00',
      lat: 39.9042,
      lon: 116.4074,
      city: 'Beijing',
      gender: 'female',
      confidence: 'A',
      years: [2026, 2026],
    });
    assert.equal(chart.inputGate.confidence, 'C');
    assert.equal(chart.inputGate.modules.bazi, 'three-pillars');
    assert.equal(chart.inputGate.modules.astro, 'no-houses');
    assert.equal(chart.inputGate.modules.ziwei, 'disabled');
    assert.equal(chart.bazi.pillars.hour, null);
    assert.equal(chart.astro.housesEnabled, false);
    assert.equal(chart.astro.houses, null);
    assert.equal(chart.ziwei, null);
  });

  it('keeps BaZi and Ziwei full while disabling Astro houses at Tier B', () => {
    const chart = generateCantongChart({
      date: '1992-03-10',
      time: '09:30',
      tz: '+08:00',
      lat: 31.2304,
      lon: 121.4737,
      city: 'Shanghai',
      gender: 'male',
      confidence: 'B',
      years: [2026, 2026],
    });
    assert.equal(chart.inputGate.confidence, 'B');
    assert.equal(chart.inputGate.modules.bazi, 'full');
    assert.equal(chart.inputGate.modules.astro, 'no-houses');
    assert.equal(chart.inputGate.modules.ziwei, 'full');
    assert.ok(chart.bazi.pillars.hour !== null);
    assert.equal(chart.astro.housesEnabled, false);
    assert.ok(chart.ziwei !== null);
  });

  it('detects official 1986-1991 China Mainland DST windows accurately', () => {
    const hit = detectChinaDst({ year: 1988, month: 6, day: 15, hour: 12, minute: 0, second: 0 }, '+08:00', 39.9, 116.4);
    assert.equal(hit.detected, true);

    const winterMiss = detectChinaDst({ year: 1988, month: 11, day: 15, hour: 12, minute: 0, second: 0 }, '+08:00', 39.9, 116.4);
    assert.equal(winterMiss.detected, false);

    const post1991Miss = detectChinaDst({ year: 2000, month: 6, day: 15, hour: 12, minute: 0, second: 0 }, '+08:00', 39.9, 116.4);
    assert.equal(post1991Miss.detected, false);

    const gate = buildInputGate({
      date: '1988-06-15',
      time: '12:00',
      tz: '+08:00',
      lat: 39.9,
      lon: 116.4,
      gender: 'female',
      confidence: 'A',
    });
    assert.equal(gate.chinaDstWarning.detected, true);
  });

  it('computes negative true solar time offset for western Chinese longitudes (Chengdu)', () => {
    const tst = computeTrueSolarTime({ year: 2000, month: 6, day: 15, hour: 12, minute: 0, second: 0 }, '+08:00', 104.0668);
    // (104.0668 - 120) * 4 = -63.73 min plus tiny equation of time
    assert.ok(tst.offsetMinutes < -55 && tst.offsetMinutes > -70, `offset ${tst.offsetMinutes}`);
  });
});
