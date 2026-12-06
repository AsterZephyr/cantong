/**
 * Deterministic lunar-to-Gregorian conversion for birth dates given in the
 * traditional calendar. Conversion uses tyme4ts, the same calendar library the
 * BaZi engine relies on, so the converted date and the pillars agree.
 */

import { LunarDay, LunarMonth, LunarYear } from 'tyme4ts';

import type { BirthInput, LunarSource } from './types.js';

const LUNAR_DATE = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function parseLunarDate(date: string): { year: number; month: number; day: number } {
  const match = LUNAR_DATE.exec(date.trim());
  if (!match) {
    throw new Error(`Invalid lunar date "${date}" (expected YYYY-MM-DD with the lunar month and day)`);
  }
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/**
 * Convert one lunar date to its Gregorian date. The month is the plain lunar
 * month number (1 to 12); pass leapMonth for the repeated leap month ("闰").
 * Throws a descriptive error for a leap month that does not exist or a day
 * beyond the length of that lunar month.
 */
export function lunarToSolar(date: string, leapMonth: boolean): LunarSource {
  const { year, month, day } = parseLunarDate(date);
  if (month < 1 || month > 12) {
    throw new Error(`Invalid lunar month ${month} in "${date}" (expected 1 to 12)`);
  }

  let leapOfYear: number;
  try {
    leapOfYear = LunarYear.fromYear(year).getLeapMonth();
  } catch (error) {
    throw new Error(`Lunar year ${year} is outside the supported calendar range: ${(error as Error).message}`);
  }

  if (leapMonth) {
    if (leapOfYear === 0) {
      throw new Error(`Lunar year ${year} has no leap month, so --leap-month is not valid for ${date}`);
    }
    if (leapOfYear !== month) {
      throw new Error(
        `Lunar year ${year} has leap month ${leapOfYear} only, but --leap-month was given with month ${month}`,
      );
    }
  }

  const signedMonth = leapMonth ? -month : month;
  const dayCount = LunarMonth.fromYm(year, signedMonth).getDayCount();
  if (day < 1 || day > dayCount) {
    throw new Error(
      `Lunar ${year} ${leapMonth ? 'leap ' : ''}month ${month} has ${dayCount} days, so day ${day} does not exist`,
    );
  }

  const lunarDay = LunarDay.fromYmd(year, signedMonth, day);
  const solar = lunarDay.getSolarDay();
  return {
    year,
    month,
    day,
    leapMonth,
    label: lunarDay.toString(),
    solarDate: `${solar.getYear()}-${pad(solar.getMonth())}-${pad(solar.getDay())}`,
  };
}

/**
 * Normalise a birth input to a Gregorian date. A Gregorian input is returned
 * untouched; a lunar input is converted and returned with its source record.
 */
export function resolveBirthDate(input: BirthInput): {
  input: BirthInput;
  lunarSource: LunarSource | null;
} {
  if (input.leapMonth === true && input.lunar !== true) {
    throw new Error('leapMonth requires lunar: the date must be a lunar date to mark a leap month');
  }
  if (input.lunar !== true) {
    return { input, lunarSource: null };
  }
  const source = lunarToSolar(input.date, input.leapMonth === true);
  const { lunar: _lunar, leapMonth: _leapMonth, ...rest } = input;
  return { input: { ...rest, date: source.solarDate }, lunarSource: source };
}
