import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generateCantongChart } from '../src/index.js';

function angularDiff(a: number, b: number): number {
  const raw = Math.abs(((a - b + 540) % 360) - 180);
  return raw;
}

describe('Astro engine Swiss Ephemeris public benchmarks', () => {
  it('matches Steve Jobs (1955-02-24 19:15 -08:00, San Francisco, Rodden AA) within < 0.05 deg for planets and < 0.1 deg for axes', () => {
    const chart = generateCantongChart({
      date: '1955-02-24',
      time: '19:15',
      tz: '-08:00',
      lat: 37.7749,
      lon: -122.4194,
      city: 'San Francisco',
      gender: 'male',
      confidence: 'A',
      years: [1976, 2011],
    });

    const byName = new Map(chart.astro.points.map((p) => [p.body, p]));
    const sun = byName.get('Sun');
    const moon = byName.get('Moon');
    const mercury = byName.get('Mercury');
    const venus = byName.get('Venus');
    const mars = byName.get('Mars');
    const jupiter = byName.get('Jupiter');
    const saturn = byName.get('Saturn');
    const uranus = byName.get('Uranus');
    const pluto = byName.get('Pluto');

    assert.ok(sun && moon && mercury && venus && mars && jupiter && saturn && uranus && pluto);

    // Independent reference: Astro-Databank / Lois Rodden AA (Swiss Ephemeris)
    assert.ok(angularDiff(sun.lon, 335.75) < 0.05, `Sun lon ${sun.lon}`);
    assert.equal(sun.house, 6);
    assert.ok(angularDiff(moon.lon, 7.75) < 0.05, `Moon lon ${moon.lon}`);
    assert.equal(moon.house, 7);
    assert.ok(angularDiff(mercury.lon, 314.367) < 0.05, `Mercury lon ${mercury.lon}`);
    assert.equal(mercury.retrograde, true);
    assert.ok(angularDiff(venus.lon, 291.167) < 0.05, `Venus lon ${venus.lon}`);
    assert.ok(angularDiff(mars.lon, 29.083) < 0.05, `Mars lon ${mars.lon}`);
    assert.ok(angularDiff(jupiter.lon, 110.5) < 0.05, `Jupiter lon ${jupiter.lon}`);
    assert.equal(jupiter.retrograde, true);
    assert.ok(angularDiff(saturn.lon, 231.167) < 0.05, `Saturn lon ${saturn.lon}`);
    assert.ok(angularDiff(uranus.lon, 114.133) < 0.05, `Uranus lon ${uranus.lon}`);
    assert.ok(angularDiff(pluto.lon, 145.317) < 0.05, `Pluto lon ${pluto.lon}`);

    assert.ok(chart.astro.houses !== null);
    assert.ok(
      angularDiff(chart.astro.houses.angles.ascendant, 172.283) < 0.1,
      `ASC ${chart.astro.houses.angles.ascendant}`,
    );
    assert.ok(
      angularDiff(chart.astro.houses.angles.midheaven, 81.317) < 0.1,
      `MC ${chart.astro.houses.angles.midheaven}`,
    );
    assert.equal(chart.astro.sect?.type, 'night');
    assert.equal(chart.astro.sect?.primaryLuminary, 'Moon');
    assert.equal(chart.astro.sect?.inSectMalefic, 'Mars');
    assert.equal(chart.astro.sect?.outOfSectMalefic, 'Saturn');
  });

  it('matches J2000 epoch Sun longitude (2000-01-01 12:00 UTC)', () => {
    const chart = generateCantongChart({
      date: '2000-01-01',
      time: '12:00',
      tz: '+00:00',
      lat: 51.4769,
      lon: 0.0,
      city: 'London',
      gender: 'female',
      confidence: 'A',
      years: [2026, 2026],
    });
    const sun = chart.astro.points.find((p) => p.body === 'Sun');
    assert.ok(sun);
    // Apparent Sun ecliptic longitude at J2000.0 ~ 280.369 deg (10°22' Capricorn)
    assert.ok(angularDiff(sun.lon, 280.37) < 0.05, `J2000 Sun lon ${sun.lon}`);
  });
});
