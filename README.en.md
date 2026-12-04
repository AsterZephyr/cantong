# Cantong (参同)

Cantong is an MIT-licensed framework, structured reference library, AI Agent Skill, and zero-compile TypeScript CLI for cross-validating **Chinese BaZi (Four Pillars)**, **Western Natal Astrology**, and **Ziwei Doushu (Purple Star Astrology)** under isolated blind-test conditions.

The name comes from the classical text *Zhouyi Cantong Qi* ("three traditions examined side by side").

[中文文档](./README.md) · [6-Step Guide (ZH)](./framework/05-newbie-6-step-guide.md) · [Knowledge Base (ZH)](./knowledge/README.md) · [Steve Jobs Case Study](./examples/steve-jobs-1955/README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node >= 20](https://img.shields.io/badge/Node-%3E%3D20-339933.svg)](https://nodejs.org/)

## Why normal AI chart readings overfit

Pasting a birth date into a regular AI chat window usually produces a flattering reading for three concrete reasons. Each planet, stem, and star carries five to ten overlapping meanings, leaving plenty of room to cherry-pick. Most chat apps expose your prior conversations or account Memory, so the model fits your known job and worries back onto the chart. Putting BaZi, Western Astrology, and Ziwei into the same prompt lets the model copy phrasing across systems and manufacture agreement where none exists.

Cantong focuses on the audit protocol. The TypeScript CLI calculates deterministic numbers, splits the data into isolated files, and flags structural disagreements so you can test claims against real records instead of post-hoc storytelling.

## Triple cross-validation and the A -> A + B model

Linking BaZi useful elements (`喜用神`), evolutionary astrology lunar nodes, and Ziwei core-vs-outer palace balance is a modern cross-domain hypothesis inspired by balancing excess habits (from default system `A` to `A + B`), not classical dogma. Each run checks that hypothesis at three levels:

![Cantong triple cross-validation architecture](./assets/architecture-en.svg)

1. **Intra-chart checks (`framework/02`)**: Replace single-label readings with structural probes, including exact-to-second solar terms, hidden combines, voids, day/night Sect, Placidus vs. Whole Sign house shifts, dispositor trees, mutual reception, unaspected planets, dual-standard aspect pattern orbs (strict vs. loose app orbs), and Ziwei core-4 vs. outer-8 palace distribution.
2. **Back-to-back cross-system synthesis (`framework/03`)**: `cantong chart --split` writes `slices/bazi.json`, `slices/astro.json`, and `slices/ziwei.json` with zero cross-system keys. Three isolated agents (or three clean Temporary Chats with Memory off) read only their matching `knowledge/<system>/` directory. A fourth synthesis pass compiles shared `A -> A + B` axes and explicit hard conflicts without editing the frozen blind drafts.
3. **Out-of-sample audit and exit (`framework/04`)**: Score the frozen blind reads against life logs or milestones never shown to the model, keeping a mandatory column for misses and overfit corrections. Lock falsifiable criteria for upcoming dates, then strip out all chart jargon and keep plain rules for finance, relationships, and work.

## Quick start

```bash
git clone https://github.com/AsterZephyr/cantong.git
cd cantong
npm install
npm run build
npm test            # 4 suites / 13 tests passing
npm run privacy-check
```

Generate a unified chart plus three isolated slices inside gitignored `workspace/`:

```bash
node dist/src/cli.js chart \
  --date 1955-02-24 \
  --time 19:15 \
  --tz -08:00 \
  --city "San Francisco" \
  --gender male \
  --confidence A \
  --years 1976-2011 \
  --split \
  --out workspace/jobs-demo
```

- **Automatic confidence downgrade**: `A` (±15 min verified time, full suite), `B` (2-hour window, disables Western astro houses, fly-stars, and profections), `C` (unknown time when `--time` is omitted, 3-pillar BaZi only, disables Ziwei and astro houses).
- **China DST and true solar time**: Includes ~35 built-in cities, true solar time offset checks with 2-hour branch boundary alerts, and official 1986-1991 China Mainland DST detection.
- **MIT-only stack, no C compiler**: Built on `tyme4ts`, `iztro`, and `astronomy-engine`. No Python `pyswisseph` build step and no AGPL license requirement.
- **Checked against Swiss Ephemeris**: On Steve Jobs's public Astro-Databank Rodden AA record (`1955-02-24 19:15 -08:00, San Francisco`), planetary longitudes match within `<= 0.007°` (`Sun` and `Moon` at `0.002°`), Ascendant within `0.008°`, and Midheaven within `0.002°`.

## Repository layout

- `assets/`: SVG architecture and workflow diagrams used in the docs
- `framework/`: 6 methodology manuals (boundaries, `A -> A + B`, 3 validation layers, 6-step guide)
- `knowledge/`: 10 concise, on-demand reference tables (original MIT text plus pre-1912 public-domain classical baselines)
- `skills/cantong/`: Agent Skill (`SKILL.md`), isolated blind prompts, anti-Barnum rubric, and blank templates
- `prompts/`: Copy-paste 4-stage prompt pack for web chat users
- `examples/steve-jobs-1955/`: Full 6-step walkthrough with real CLI output and 3 documented misses (with a disclosure noting that famous historical figures do not replace unseen blind tests)
- `src/` and `tests/`: TypeScript engines, input gate, conflict detector, and `node:test` suite
- `scripts/privacy-check.sh`: Scans for tracked `workspace/` files, local home paths, and restricted references

## License and disclaimer

Released under the [MIT License](./LICENSE). Chart outputs are structured hypotheses for self-reflection and decision review, not medical, financial, legal, or psychological advice.
