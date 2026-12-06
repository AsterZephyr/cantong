import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { buildInputGate, generateCantongChart, lunarToSolar } from '../src/index.js';
import type { BirthInput } from '../src/index.js';

const BASE: Omit<BirthInput, 'date'> = {
  time: '10:00',
  tz: '+08:00',
  lat: 31.47,
  lon: 104.68,
  city: 'Mianyang',
  gender: 'female',
  confidence: 'A',
  years: [2026, 2026],
};

describe('Lunar calendar input', () => {
  it('converts lunar dates to the documented Gregorian dates', () => {
    // Spring Festival (正月初一) dates.
    assert.equal(lunarToSolar('1990-01-01', false).solarDate, '1990-01-27');
    assert.equal(lunarToSolar('2000-01-01', false).solarDate, '2000-02-05');
    assert.equal(lunarToSolar('2024-01-01', false).solarDate, '2024-02-10');
    // Leap months: 2023 闰二月初一 and 2020 闰四月初一.
    const leap = lunarToSolar('2023-02-01', true);
    assert.equal(leap.solarDate, '2023-03-22');
    assert.equal(leap.leapMonth, true);
    assert.equal(leap.label, '农历癸卯年闰二月初一');
    assert.equal(lunarToSolar('2020-04-01', true).solarDate, '2020-05-23');
    // The ordinary second month of 2023 comes a month earlier than its leap twin.
    assert.equal(lunarToSolar('2023-02-01', false).solarDate, '2023-02-20');
  });

  it('rejects a leap month the year does not have, and days beyond the month', () => {
    assert.throws(() => lunarToSolar('2024-02-01', true), /has no leap month/);
    assert.throws(() => lunarToSolar('2023-03-01', true), /has leap month 2 only/);
    assert.throws(() => lunarToSolar('2024-01-30', false), /has 29 days/);
    assert.throws(() => lunarToSolar('2024-13-01', false), /Invalid lunar month/);
    assert.throws(() => lunarToSolar('2024/01/01', false), /Invalid lunar date/);
  });

  it('feeds the converted date to every engine and records the lunar source', () => {
    const lunar = generateCantongChart({ ...BASE, date: '1995-07-25', lunar: true });
    const solar = generateCantongChart({ ...BASE, date: '1995-08-20' });

    assert.equal(lunar.inputSummary.date, '1995-08-20');
    assert.deepEqual(lunar.inputSummary.lunarSource, {
      year: 1995,
      month: 7,
      day: 25,
      leapMonth: false,
      label: '农历乙亥年七月廿五',
      solarDate: '1995-08-20',
    });
    assert.equal(solar.inputSummary.lunarSource, undefined);
    assert.deepEqual(lunar.bazi.pillars, solar.bazi.pillars);
    assert.equal(lunar.ziwei?.lunarDate, solar.ziwei?.lunarDate);
    assert.equal(lunar.astro.points[0].lon, solar.astro.points[0].lon);
  });

  it('runs the input gate on the converted date, not the typed lunar digits', () => {
    // Lunar 1988-03-25 lands in May 1988, inside the China DST window;
    // read as Gregorian it would be 25 March, before the window opened.
    const lunarGate = buildInputGate({ ...BASE, date: '1988-03-25', lunar: true });
    const literalGate = buildInputGate({ ...BASE, date: '1988-03-25' });
    assert.equal(lunarGate.chinaDstWarning.detected, true);
    assert.equal(literalGate.chinaDstWarning.detected, false);
    assert.throws(
      () => buildInputGate({ ...BASE, date: '2024-02-01', lunar: true, leapMonth: true }),
      /has no leap month/,
    );
    assert.throws(() => buildInputGate({ ...BASE, date: '2024-02-01', leapMonth: true }), /requires lunar/);
  });
});
