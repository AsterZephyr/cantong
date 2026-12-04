# Cantong (参同)

> **Three independent symbolic systems. One counter-inertia model (`A -> A + B`). Zero flattering AI overfitting.**
>
> An open-source, MIT-licensed methodology framework, structured reference knowledge base, AI Agent Skill, and zero-compile TypeScript CLI for cross-validating **Chinese BaZi (Four Pillars)**, **Western Natal Astrology**, and **Ziwei Doushu (Purple Star Astrology)** under strict blind-test isolation.

[中文主站 (Full Chinese Documentation)](./README.md) · [6-Step Guide (ZH)](./framework/05-newbie-6-step-guide.md) · [Knowledge Base (ZH)](./knowledge/README.md) · [Steve Jobs Case Study](./examples/steve-jobs-1955/README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node >= 20](https://img.shields.io/badge/Node-%3E%3D20-339933.svg)](https://nodejs.org/)

---

## Why Cantong Exists

When you paste your birth chart into a normal AI chat window, you almost always get a remarkably flattering reading. Three mechanisms guarantee overfitting:

1. **High-degree-of-freedom symbols**: Every planet, stem, and star carries 5 to 10 loosely overlapping meanings.
2. **Context label leakage**: LLMs pull your job, relationship history, and anxieties from prior chats or account Memory and reverse-fit them onto the chart.
3. **Cross-system contamination**: Dumping BaZi, Western Astrology, and Ziwei into one prompt causes the model to copy conclusions between systems and fabricate false consensus.

*Cantong* (borrowed from the classical *Zhouyi Cantong Qi*, meaning "three traditions examined side by side") treats **epistemic rigor and framework design** as the core product, while keeping the TypeScript CLI lean as a deterministic anti-hallucination engine.

## Core Design: Triple Cross-Validation

1. **Intra-Chart Verification (`framework/02`)**: Never trust a single label (Sun sign, Day Master, or main star). Verify against deep structural probes: exact-to-second solar terms, hidden combines, voids, Sect (day/night chart), Placidus vs. Whole Sign house shifts, dispositor trees & mutual reception, unaspected planets, dual-standard aspect pattern audits (strict vs. loose app orbs), and Ziwei core-4 vs. outer-8 palace distribution.
2. **Back-to-Back Cross-System Triangulation (`framework/03`)**: Run `cantong chart --split` to physically split the chart into `slices/bazi.json`, `slices/astro.json`, and `slices/ziwei.json` with zero cross-system fields. Three isolated agents (or three clean Temporary Chats) run independent blind readings using only their matching `knowledge/<system>/` folder. A fourth synthesis pass compiles:
   - **`A -> A + B` Counter-Inertia Map** (overused default system `A` balanced by scarce patch `B`, honestly labeled as a modern cross-domain self-reflection model);
   - **Explicit Hard Conflicts** (solar-term month vs. lunar month, distinct `Minggong` formulas, DaYun vs. DaXian transition offsets, `±30 min` Ascendant sensitivity asymmetry, and opposite annual forecasts kept as A/B falsification tests).
3. **Out-of-Sample Reality Audit & Exit (`framework/04`)**: Score frozen blind readings against real events never shown to the model, explicitly recording **misses and overfit corrections**. Lock falsifiable criteria for future windows, then strip away all metaphysical jargon into plain personal operating rules.

## Quick Start

```bash
npm install
npm run build
npm test            # 13/13 passing (includes Swiss Ephemeris benchmarks)
npm run privacy-check
```

Generate a unified chart plus three physically isolated blind-test slices (stored inside gitignored `workspace/`):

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

- **Confidence Tier Gating**: `A` (±15 min verified time, full suite), `B` (2-hour window, disables Western astro houses/fly-stars/profections automatically), `C` (unknown hour, 3-pillar BaZi only, disables Ziwei and astro houses).
- **100% MIT, Zero C Compilation**: Built on `tyme4ts` (MIT), `iztro` (MIT), and `astronomy-engine` (MIT). No Python `pyswisseph` build chain and no AGPL viral licensing.
- **Verified Precision**: On Steve Jobs's public Astro-Databank Rodden AA record (`1955-02-24 19:15 PST, San Francisco`), all major planetary longitudes match Swiss Ephemeris within **`<= 0.007°`** (`Sun/Moon 0.002°`), Ascendant within **`0.008°`**, and Midheaven within **`0.002°`**.

## Repository Map

- `framework/`: 6 core methodology manuals (boundary rules, `A -> A + B`, 3 validation layers, 6-step beginner guide)
- `knowledge/`: 10 concise, on-demand structured reference tables (original MIT + pre-1912 public-domain classics, zero restricted modern texts)
- `skills/cantong/`: Ready-to-use Agent Skill (`SKILL.md`), isolated blind prompts, anti-Barnum rubric, and blank templates
- `prompts/`: Copy-paste 4-stage prompt pack for zero-code web chat users (Temporary Chat / Memory off)
- `examples/steve-jobs-1955/`: Complete 6-step walkthrough with real CLI JSON output and 3 documented misses
- `src/` & `tests/`: Deterministic TypeScript engines, input gate, hard-conflict auditor, and `node:test` suite

## Disclaimer & License

Released under the [MIT License](./LICENSE). Symbolic charts are used strictly as structured hypotheses for self-reflection, never as medical, financial, legal, or psychological advice.
