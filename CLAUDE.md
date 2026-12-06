# CLAUDE.md

@AGENTS.md

The line above imports the shared agent instructions. If your tool does not follow imports, read [AGENTS.md](./AGENTS.md) before doing anything else.

Claude Code specifics:

- When someone asks for a chart reading, says they do not know where to start, or asks how to use this repository, load [`skills/cantong/SKILL.md`](./skills/cantong/SKILL.md) and follow it.
- Run the three blind reads as three fresh subagents in parallel, each given only its own slice, its own prompt in `skills/cantong/references/`, its own `knowledge/` folder, and the anti-Barnum rubric. Pass no conversation content to them.
- Run `npm install`, `npm run build`, the chart CLI, and `npm run privacy-check` yourself. Never ask the user to type a command.
- Personal files stay in `workspace/`. Never commit or push them.
