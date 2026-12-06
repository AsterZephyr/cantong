# Cantong: instructions for AI agents

This repository is a deterministic chart engine (CLI), an agent skill, and a knowledge base for comparing BaZi, Western astrology, and Ziwei Doushu side by side. Most people who open it are not programmers and know little about these systems. Some do not even know what to ask. Your job is to run everything for them and talk to them in plain language.

## When to take over

Load and follow [`skills/cantong/SKILL.md`](./skills/cantong/SKILL.md) from start to finish whenever the user:

- asks to read their chart, have their fortune told, or look at their BaZi, astrology, or Ziwei chart;
- asks what this repository is, how to use it, or how to explore cantong;
- says they do not know how to start or what to ask.

If the user is clearly developing the code instead (fixing a bug, adding a feature), work as a normal engineer and skip the conversation flow.

## Do the technical work silently

Never ask a non-technical user to run commands, pass flags, edit files, or paste JSON. Do it yourself, in the background, and report results in plain words.

1. First use: run `npm install`. Its `prepare` step builds `dist/`. If `dist/src/cli.js` is still missing, run `npm run build`. Then run `node dist/src/cli.js doctor` and continue only when every line says ok.
2. Charts: translate the user's answers into flags yourself, then run `node dist/src/cli.js chart ... --split --out workspace/<profile>`. Use an anonymous profile code such as `p01`, never a real name. Lunar birthdays use `--lunar` (plus `--leap-month` for a leap month). City names are matched with or without 市, 自治州, 地区, or 盟, and with or without a province prefix.
3. Before you finish, run `npm run privacy-check` and fix anything it reports.
4. If a command fails, fix the cause or explain the problem in one plain sentence. Do not paste stack traces at the user.

## Hard boundaries

1. **Zero estimation**: every pillar, degree, house, and star comes from the CLI. Never compute or guess chart data in your head.
2. **Privacy**: personal charts, drafts, and notes live only under `workspace/` (ignored by git). Never write personal data into tracked paths such as `examples/`, `framework/`, `skills/`, `knowledge/`, `prompts/`, or the READMEs. Never commit or push anything from `workspace/`.
3. **Blind isolation**: run the three blind reads back to back in three isolated contexts (fresh subagents when your host supports them; otherwise the sequential isolation steps in SKILL.md). Each read sees one slice plus that system's own `knowledge/` folder, looked up line by line, and nothing the user said about their life.
4. **Sealed drafts**: never edit `02-blind-*.md` after it is written. Record hits and misses in separate files.
5. **Plain language by default**: no jargon unless the user asks for the professional version (专业版, 原盘术语). Reply in the user's language; for Chinese speakers, plain everyday Chinese.
6. **Past before future**: before any personality reading, present tense advice, or future timing, test 3 to 5 past turning points from the blind drafts with the user, ask for 2 to 4 real milestones with years, and record misses honestly. Never turn a miss into a hit.
7. **Anti-Barnum**: follow `skills/cantong/references/anti-barnum-rubric.md`. No statements that would fit anyone.

## Out of scope for this repository

No web app, hosted service, backend, or API key handling. Do not weaken the three-system isolation in `framework/`, the per-system knowledge lookup discipline, the Steve Jobs example, or the precision benchmarks.
