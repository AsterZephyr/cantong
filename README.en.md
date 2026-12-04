<div align="center">
<img src="assets/logo.svg" alt="Cantong" width="84" height="84">

# Cantong (参同)

**BaZi, Western astrology, and Ziwei Doushu, each read alone, then checked against real life.**

The chart math belongs to code. The blind reads belong to isolated windows. The embarrassments belong on the record.

[![License: MIT](https://img.shields.io/badge/license-MIT-b5651d?style=flat-square)](./LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-5c6b4a?style=flat-square)](https://nodejs.org/)
[![Three systems](https://img.shields.io/badge/systems-BaZi%20%C3%97%20Astro%20%C3%97%20Ziwei-8a6a4f?style=flat-square)](./package.json)

[中文](./README.md) | **English**

[6-Step Guide (ZH)](./framework/05-newbie-6-step-guide.md) · [Boundaries and method](./framework/00-epistemic-boundary.md) · [Knowledge base (ZH)](./knowledge/README.md) · [Steve Jobs walkthrough](./examples/steve-jobs-1955/README.md)
</div>

---

## Why this exists

Paste a birth time into the chat window you already use, and you usually get a report that feels accurate. The accuracy is not mysterious. Every planet and every stem carries five to ten traditional meanings, so one line always fits. The window still holds your job, your relationships, and your worries, so the model walks backwards from known answers. Put all three systems in one conversation and the vocabulary bleeds across them until a tidy consensus appears.

Cantong goes the other way. Each system is calculated first, read on its own, and then scored against records the model never saw. The code does one job: compute deterministic numbers, split the charts cleanly, and put disagreements on the table.

## Three systems, kept apart

| System | What the CLI computes | What that line of inquiry answers | Knowledge base |
|:---|:---|:---|:---|
| **BaZi (Four Pillars)** | Four pillars, hidden stems, hidden combines, voids, clashes and harms, solar terms to the second, luck cycles and annual years | Strength of stems and branches, the climate set by the month | [`knowledge/bazi/`](./knowledge/bazi/) |
| **Western natal astrology** | Planet and axis degrees, Placidus vs. Whole Sign houses, day/night Sect, dispositors, mutual reception, unaspected planets, two orb standards | Planetary structure, the split between private and public stages | [`knowledge/astro/`](./knowledge/astro/) |
| **Ziwei Doushu** | Twelve palaces, fourteen major stars with auxiliaries, four transformations, decade cycles and annual years, core four vs. outer eight palaces | Palace distribution, how life phases shift | [`knowledge/ziwei/`](./knowledge/ziwei/) |

Knowledge is looked up line by line, never loaded wholesale. Each system reads only its own book, so terminology stays where it belongs.

## A -> A + B: naming the default first

Only BaZi uses the term useful element (喜用神). Reading it alongside evolutionary astrology's lunar nodes and Ziwei's core-versus-outer palace balance is a modern cross-domain model, built on the line from the *Daodejing* that reversal is how the Way moves. It is a hypothesis to test, not a quotation from the classics.

Put plainly: the habit you default to is `A`, and the patch that holds it in check is `B`. The chart only suggests what `A` and `B` look like. Whether `B` should be added, and how much, is decided against real records.

- BaZi: the useful element points at the line that restrains an overfilled energy, a candidate direction for `B`.
- Astrology: the nodal axis points from the old habit toward the new exit.
- Ziwei: the core and outer palace distribution shows which kind of support is missing.

## Three layers of isolation

![Cantong triple cross-validation architecture](./assets/architecture-en.svg)

Read top to bottom, the diagram is three isolations: compute, blind read, audit. Each layer has its own document. No step is left to free improvisation.

**Layer one, checking each chart from the inside** ([guide 02](./framework/02-intra-chart-verification.md)). No verdicts from a single sun sign, day master, or life-palace star. BaZi checks exact solar terms, hidden combines, voids, and clashes; astrology checks Sect, Placidus against Whole Sign house shifts, dispositor trees, mutual reception, unaspected planets, and patterns under both strict and loose orbs; Ziwei checks `timeIndex` boundaries and the resource spread across core and outer palaces.

**Layer two, back-to-back reads** ([guide 03](./framework/03-cross-system-cantong.md)). `--split` writes three JSON files with no fields from the other systems. Each read finishes in its own context and consults only its own knowledge directory. A fourth pass compares agreements and records conflicts. It may not edit the frozen drafts, and it may not smooth over a year where the systems point 180 degrees apart.

**Layer three, audit against life and exit** ([guide 04](./framework/04-anti-overfitting-harness.md)). Frozen blind reads are scored against records the model never saw, with misses listed separately and weights corrected. Upcoming windows get pass and fail criteria written in advance, then filled in with facts when they arrive. Calibrated conclusions lose every piece of chart jargon and become plain rules for money, relationships, and work.

## A real run

```bash
node dist/src/cli.js chart \
  --date 1955-02-24 --time 19:15 --tz -08:00 \
  --city "San Francisco" --gender male --confidence A \
  --years 1976-2011 --split --out workspace/jobs-demo
```

```text
参同 cantong · 三重交叉验证
输入  1955-02-24 19:15 (-08:00) San Francisco 37.7749, -122.4194 男 A档
闸门  八字 full · 星盘 full · 紫微 full
八字  乙未 戊寅 丙辰 戊戌 · 日主 丙 · 强度 偏弱 · 气候 暖
星盘  太阳 5°45' Pisces (第6宫) · 月亮 7°45' Aries (第7宫) · 上升 22°17' Virgo · 天顶 21°19' Gemini
紫微  命宫 巳 · 身宫 丑 · 五行局 金四局 · 吉星 2 煞星 2
冲突  3 项
  [低] 八字与紫微「命宫」同落 巳，但计算公式不同
  [高] 月柱历法分歧：八字节气月 戊寅 vs 紫微农历月 己卯
  [中] 大运与大限换挡存在时间差（最大偏差 3 年）
提示
  True solar time 18:52 crosses a 时辰 boundary relative to civil time 19:15 (offset -23.32 min); verify the hour pillar.
```

This is Steve Jobs (Astro-Databank, Rodden AA) after the six steps. Three details run against intuition:

- His Ziwei health palace holds 天机庙化禄 with 文昌 and 天魁, which reads like solid health in a plain dictionary. He was diagnosed with a pancreatic neuroendocrine tumor in 2003 and died in 2011 at 56, inside that very decade. A transformation of wealth in the health palace has never meant a long life.
- The life palace pairs 廉贞陷 with 贪狼陷, a combination old texts like to call indulgent and restless. The actual man wore the same black turtleneck, practiced Zen, and cut the product line down to a few things.
- Clock time 19:15 is the Xu hour, while true solar time in San Francisco, 18:52, falls in the You hour, across the boundary. For the same birth moment, the BaZi solar-term month is 戊寅 and the Ziwei lunar month is 己卯. That is not a bug. Two calendars, two ledgers.

The full walkthrough lives in [examples/steve-jobs-1955/](./examples/steve-jobs-1955/README.md), audit misses included. A famous life is a demonstration of process, not a true zero-leak blind test, and the document says so up front.

## Quick start

![Cantong six-step path (labels in Chinese)](./assets/six-steps-zh.svg)

*(Diagram labels are in Chinese; the six matching English steps follow below.)*

The six steps are: intake, back-to-back blind reads, in-chart verification, cross-system synthesis, reality audit, and exit. Each one ends with three reality checks before the next begins. Full instructions live in [guide 05](./framework/05-newbie-6-step-guide.md).

### Let an agent drive

```bash
git clone https://github.com/AsterZephyr/cantong.git
cd cantong
npm install
npm run build
```

Drop `skills/cantong/` into your skills directory, or point the agent at [SKILL.md](./skills/cantong/SKILL.md) and ask it to "run the six Cantong steps". It checks how reliable the birth time is, calls the CLI, writes output into `workspace/<profile>/` (already gitignored), spawns three clean sub-agents for the back-to-back reads, and pauses after every step for your check.

### Zero code, browser models

With Node available, export the three isolated slices first:

```bash
node dist/src/cli.js chart \
  --date 1995-08-20 \
  --time 14:30 \
  --tz +08:00 \
  --city Beijing \
  --gender female \
  --confidence A \
  --split \
  --out workspace/my-profile
```

Then open four separate temporary or incognito windows with account memory off, and paste the four prompts from [web-zero-code-pack.md](./prompts/web-zero-code-pack.md) in order. Keep every personal chart and audit note under `workspace/`, and run `npm run privacy-check` before sharing anything publicly.

### Or just say this to the model

> Walk me through the six Cantong steps. Birth data: 1995-08-20 14:30, Beijing, female, time taken from a birth certificate, tier A. Call the CLI first to export the slices, then run three blind reads, and stop after each step for me to check.

## When the birth time is uncertain

Forcing twelve houses onto a guessed time rewrites the whole reading, because a few degrees of ascendant move everything. The intake step narrows the scope to match how reliable the time actually is:

| Tier | Time precision | BaZi | Western astrology | Ziwei |
|:---|:---|:---|:---|:---|
| `Tier A` | Within ±15 minutes, such as a birth certificate | Full four pillars, luck cycles, annual years | Full chart, plus a ±30 minute sign-change sweep | Full twelve palaces and decade cycles |
| `Tier B` | Only a two-hour period is known | Full four pillars, luck cycles, annual years | House-free mode, house fly-stars and annual profections disabled | Full twelve palaces and decade cycles |
| `Tier C` | No birth time, triggered by omitting `--time` | First three pillars only | House-free mode | Disabled |

The CLI ships coordinates for close to 40 common cities in English and Chinese, warns about true solar time offsets and hour-boundary crossings, and checks the official 1986 to 1991 mainland China daylight saving windows.

## Accuracy and tests

Three MIT dependencies do the work: `tyme4ts`, `iztro`, and `astronomy-engine`. No Python environment, no compiling `pyswisseph` from C, and no AGPL license to worry about.

Against the Jobs record, checked with Swiss Ephemeris:

| Body / axis | `cantong` result | Swiss Ephemeris reference | Absolute error |
|:---|:---|:---|:---|
| Sun / Moon | `335.748°` / `7.748°` | `335.750°` / `7.750°` | `0.002°` |
| Mercury (retrograde) / Venus | `314.361°` / `291.172°` | `314.367°` / `291.167°` | `0.006°` / `0.005°` |
| Mars / Jupiter (retrograde) / Saturn | `29.090°` / `110.507°` / `231.163°` | `29.083°` / `110.500°` / `231.167°` | `≤ 0.007°` |
| Ascendant / Midheaven | `172.291°` / `81.315°` | `172.283°` / `81.317°` | `0.008°` / `0.002°` |

```bash
npm test              # 13 tests, all passing
npm run privacy-check
```

The suite covers this benchmark, the J2000 Sun position, the 2024 LiChun year-pillar switch, the 1986 to 1991 daylight saving windows, all 24 hourly `timeIndex` mappings, and hard-conflict detection with slice isolation.

## Repository layout

```text
cantong/
├── assets/             # Logo, Chinese and English architecture diagrams, six-step path (SVG)
├── framework/          # Six method documents, from the boundary statement to the six-step guide
├── knowledge/          # On-demand library, three documents per system
│   ├── bazi/           #   Ten gods, hidden combines, voids, climate tables, shensha, A+B mapping
│   ├── astro/          #   Dignities and Sect, orb standards, twelve nodal-axis A+B mappings
│   └── ziwei/          #   Fourteen major stars, transformation schools, core/outer A+B mapping
├── skills/cantong/     # Agent skill, three blind-read prompts, anti-Barnum rubric, four templates
├── prompts/            # Four copy-paste prompts for browser models
├── examples/           # End-to-end Jobs walkthrough from public records, no private data
├── src/                # TypeScript chart CLI, three engines, conflict detector
├── tests/              # Accuracy benchmarks and boundary tests (node:test)
├── scripts/            # Privacy self-check script
└── .github/            # Contribution guide and issue templates
```

## Community and disclaimer

Share redacted blind-read reviews and annual-year conflict notes in Issues or Discussions. Templates live in `.github/ISSUE_TEMPLATE/`, and the suggested split is in [DISCUSSIONS.md](./.github/DISCUSSIONS.md). Strip real names and full birth times before posting.

A chart is a structural hypothesis, not a fixed fate. When three systems agree, it means three rule sets happen to point the same way, not that anything is proven. When they disagree, there is nothing to smooth over, because the conflict is where each rule set shows its blind spot. If the words for malefic stars or clashes are already causing lasting anxiety, stop the reading and go back to the people and help around you. This project is not for medical or psychological diagnosis, and it does not replace professional advice.

Code, documents, and knowledge files are released under the **MIT license**. Classical references are limited to works that entered the public domain before 1912.
