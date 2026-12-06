import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { CITIES, findCity, resolveCity } from '../src/index.js';
import { CN_PREFECTURES, prefectureKind } from '../src/data/cn-prefectures.js';

function zhOf(name: string): string | null {
  return resolveCity(name)?.zh ?? null;
}

describe('China prefecture city table and flexible lookup', () => {
  it('covers every mainland prefecture-level division plus Taiwan, Hong Kong, Macau', () => {
    const counts = new Map<string, number>();
    for (const row of CN_PREFECTURES) {
      const kind = prefectureKind(row);
      counts.set(kind, (counts.get(kind) ?? 0) + 1);
    }
    assert.equal(counts.get('municipality'), 4);
    assert.equal(counts.get('city'), 293);
    assert.equal(counts.get('autonomous-prefecture'), 30);
    assert.equal(counts.get('region'), 7);
    assert.equal(counts.get('league'), 3);
    const mainland = CN_PREFECTURES.filter((row) => !['台湾', '香港', '澳门'].includes(row[0]));
    assert.equal(mainland.length, 337);
    assert.ok(CITIES.length >= 330);
    for (const row of CN_PREFECTURES) {
      assert.ok(row[3] > 15 && row[3] < 54 && row[4] > 73 && row[4] < 136, `${row[1]} outside China bounds`);
    }
  });

  it('keeps the original cities and their exact coordinates', () => {
    const beijing = resolveCity('Beijing');
    assert.equal(beijing?.lat, 39.9042);
    assert.equal(beijing?.lon, 116.4074);
    assert.equal(zhOf('peking'), '北京');
    assert.equal(zhOf('xian'), '西安');
    assert.equal(zhOf("Xi'an"), '西安');
    assert.equal(zhOf('San Francisco'), '旧金山');
    assert.equal(zhOf('东京'), '东京');
    assert.equal(resolveCity('Suzhou')?.province, '江苏');
    assert.equal(resolveCity('NonExistentCityXYZ'), null);
  });

  it('matches names with or without administrative suffixes', () => {
    for (const name of ['绵阳', '绵阳市']) assert.equal(zhOf(name), '绵阳');
    for (const name of ['大理', '大理白族自治州']) assert.equal(zhOf(name), '大理');
    for (const name of ['延边', '延边朝鲜族自治州']) assert.equal(zhOf(name), '延边');
    for (const name of ['大兴安岭', '大兴安岭地区']) assert.equal(zhOf(name), '大兴安岭');
    for (const name of ['锡林郭勒', '锡林郭勒盟']) assert.equal(zhOf(name), '锡林郭勒');
    for (const name of ['北京市', '重庆市', '香港特别行政区']) assert.ok(resolveCity(name) !== null, name);
  });

  it('accepts an optional province prefix', () => {
    const mianyang = resolveCity('四川省绵阳市');
    assert.equal(mianyang?.zh, '绵阳');
    assert.equal(mianyang?.lat, 31.47);
    assert.equal(mianyang?.lon, 104.68);
    assert.equal(zhOf('四川绵阳'), '绵阳');
    assert.equal(zhOf('江西赣州'), '赣州');
    assert.equal(zhOf('云南大理'), '大理');
    assert.equal(zhOf('吉林省吉林市'), '吉林');
    assert.equal(zhOf('广西壮族自治区南宁市'), '南宁');
    assert.equal(zhOf('江苏苏州'), '苏州');
    assert.equal(zhOf('安徽宿州'), '宿州');
  });

  it('matches pinyin case-insensitively and refuses to guess between same-name cities', () => {
    assert.equal(zhOf('MIANYANG'), '绵阳');
    assert.equal(zhOf('Sichuan Mianyang'), '绵阳');
    assert.equal(zhOf('Mianyang, Sichuan'), '绵阳');

    const fuzhou = findCity('fuzhou');
    assert.equal(fuzhou.status, 'ambiguous');
    assert.equal(resolveCity('fuzhou'), null);
    assert.equal(resolveCity('Fuzhou, Fujian')?.zh, '福州');
    assert.equal(resolveCity('Jiangxi Fuzhou')?.zh, '抚州');
  });

  it('does not let a prefecture take over a province name', () => {
    assert.equal(resolveCity('海南'), null);
    assert.equal(zhOf('海口'), '海口');
    assert.equal(resolveCity('青海海南')?.province, '青海');
    assert.equal(resolveCity('海南州')?.province, '青海');
  });
});
