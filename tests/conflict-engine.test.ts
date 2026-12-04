import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generateCantongChart, splitChartIntoSlices } from '../src/index.js';

describe('Conflict engine and back-to-back slice isolation', () => {
  it('detects solar-term vs lunar month divergence and timeline offset on Steve Jobs chart', () => {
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
    const categories = new Set(chart.conflicts.map((c) => c.category));
    assert.ok(categories.has('terminology_minggong'));
    assert.ok(categories.has('calendar_month_boundary'));
    assert.ok(categories.has('timeline_transition_offset'));

    const cal = chart.conflicts.find((c) => c.category === 'calendar_month_boundary');
    assert.equal(cal?.severity, 'high');
    assert.ok(cal?.title.includes('戊寅') && cal?.title.includes('己卯'));
  });

  it('produces physically isolated slices with zero cross-system keys', () => {
    const chart = generateCantongChart({
      date: '1955-02-24',
      time: '19:15',
      tz: '-08:00',
      lat: 37.7749,
      lon: -122.4194,
      city: 'San Francisco',
      gender: 'male',
      confidence: 'A',
      years: [1976, 1985],
    });
    const slices = splitChartIntoSlices(chart);

    assert.equal('astro' in slices.bazi, false);
    assert.equal('ziwei' in slices.bazi, false);
    assert.equal('conflicts' in slices.bazi, false);

    assert.equal('bazi' in slices.astro, false);
    assert.equal('ziwei' in slices.astro, false);
    assert.equal('conflicts' in slices.astro, false);

    assert.ok(slices.ziwei !== null);
    assert.equal('bazi' in slices.ziwei, false);
    assert.equal('astro' in slices.ziwei, false);
    assert.equal('conflicts' in slices.ziwei, false);

    const baziJson = JSON.stringify(slices.bazi);
    assert.equal(baziJson.includes('placidusVsWholeSignShifts'), false);
    assert.equal(baziJson.includes('powerVsHarvestAudit'), false);

    const astroJson = JSON.stringify(slices.astro);
    assert.equal(astroJson.includes('baziMinggong'), false);
    assert.equal(astroJson.includes('powerVsHarvestAudit'), false);

    const ziweiJson = JSON.stringify(slices.ziwei);
    assert.equal(ziweiJson.includes('placidusVsWholeSignShifts'), false);
    assert.equal(ziweiJson.includes('baziMinggong'), false);
  });
});
