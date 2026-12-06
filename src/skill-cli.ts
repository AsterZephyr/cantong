/**
 * Argument parsing and terminal output for `cantong skill ...`.
 * All file system work lives in skill-manager.ts.
 */

import {
  SKILL_TARGETS,
  defaultContext,
  installSkill,
  packageVersion,
  resolveDestinations,
  skillStatus,
  sourcePaths,
  uninstallSkill,
  type InstallMode,
  type SkillContext,
  type SkillTargetOption,
  type StatusEntry,
} from './skill-manager.js';

const SUBCOMMANDS = ['install', 'status', 'uninstall', 'path'] as const;
type Subcommand = (typeof SUBCOMMANDS)[number];

interface SkillArgs {
  subcommand: Subcommand;
  target: SkillTargetOption;
  dir: string | undefined;
  link: boolean;
}

interface Output {
  out: (line: string) => void;
  err: (line: string) => void;
}

const STDIO: Output = {
  out: (line) => process.stdout.write(`${line}\n`),
  err: (line) => process.stderr.write(`${line}\n`),
};

const SKILL_USAGE = `Usage
  cantong skill install   [--target agents|claude|cursor|codex|all] [--dir PATH] [--link]
  cantong skill status    [--dir PATH]
  cantong skill uninstall [--target agents|claude|cursor|codex|all] [--dir PATH]
  cantong skill path`;

function isSubcommand(value: string | undefined): value is Subcommand {
  return value !== undefined && (SUBCOMMANDS as readonly string[]).includes(value);
}

function isTarget(value: string): value is SkillTargetOption {
  return value === 'all' || (SKILL_TARGETS as readonly string[]).includes(value);
}

export function parseSkillArgs(argv: string[]): SkillArgs {
  const [subcommand, ...rest] = argv;
  if (!isSubcommand(subcommand)) {
    throw new Error(`Unknown skill command "${subcommand ?? ''}"\n\n${SKILL_USAGE}`);
  }
  const parsed: SkillArgs = { subcommand, target: 'agents', dir: undefined, link: false };
  for (let index = 0; index < rest.length; index += 1) {
    const flag = rest[index];
    if (flag === '--link') {
      parsed.link = true;
      continue;
    }
    const value = rest[index + 1];
    if ((flag === '--target' || flag === '--dir') && (value === undefined || value.startsWith('--'))) {
      throw new Error(`Flag ${flag} requires a value`);
    }
    if (flag === '--target') {
      if (!isTarget(value)) {
        throw new Error(`Invalid --target "${value}" (expected ${[...SKILL_TARGETS, 'all'].join(', ')})`);
      }
      parsed.target = value;
    } else if (flag === '--dir') {
      parsed.dir = value;
    } else {
      throw new Error(`Unexpected argument "${flag}"\n\n${SKILL_USAGE}`);
    }
    index += 1;
  }
  if (parsed.link && parsed.subcommand !== 'install') {
    throw new Error('--link only applies to "cantong skill install"');
  }
  return parsed;
}

function describeStatus(entry: StatusEntry): string {
  switch (entry.state) {
    case 'missing':
      return 'not installed';
    case 'copy':
      return `copy, version ${entry.version ?? 'unknown'}, installed ${entry.installedAt ?? 'unknown'}`;
    case 'link':
      return `link -> ${entry.linkTarget ?? '?'}, version ${entry.version ?? 'unknown'}`;
    case 'broken-link':
      return 'broken link (points nowhere or not at a cantong skill); remove it by hand';
    case 'unverified':
      return 'cantong skill present but installed by another tool (no install marker)';
    case 'foreign':
      return 'occupied by something that is not the cantong skill; left untouched';
  }
}

function runInstall(ctx: SkillContext, args: SkillArgs, io: Output): number {
  const mode: InstallMode = args.link ? 'link' : 'copy';
  for (const destination of resolveDestinations(ctx, args.target, args.dir)) {
    const result = installSkill(ctx, destination, mode);
    io.out(`${result.replaced ? 'updated' : 'installed'} (${result.mode}) ${result.label}: ${result.path}`);
  }
  io.out('');
  io.out('Next: open your AI tool and say "用参同帮我看看，先拿我的过去大事印证，全程说人话".');
  return 0;
}

function runUninstall(ctx: SkillContext, args: SkillArgs, io: Output): number {
  let failures = 0;
  for (const destination of resolveDestinations(ctx, args.target, args.dir)) {
    try {
      const removed = uninstallSkill(ctx, destination);
      io.out(`${removed ? 'removed' : 'not installed'} ${destination.label}: ${destination.path}`);
    } catch (error) {
      failures += 1;
      io.err(`skipped ${destination.label}: ${(error as Error).message}`);
    }
  }
  return failures === 0 ? 0 : 1;
}

function runStatus(ctx: SkillContext, args: SkillArgs, io: Output): number {
  io.out(`cantong package ${packageVersion(ctx.packageRoot)} at ${ctx.packageRoot}`);
  for (const entry of skillStatus(ctx, args.dir)) {
    io.out(`${entry.label.padEnd(7)} ${entry.path}`);
    io.out(`        ${describeStatus(entry)}`);
  }
  return 0;
}

function runPath(ctx: SkillContext, io: Output): number {
  const paths = sourcePaths(ctx);
  io.out(`package root: ${ctx.packageRoot}`);
  io.out(`skill:        ${paths.skillFile}`);
  io.out(`knowledge:    ${paths.knowledgeDir}`);
  io.out(`cli:          node ${ctx.packageRoot}/dist/src/cli.js`);
  return 0;
}

/** Entry point used by cli.ts. Context and output are injectable for tests. */
export function runSkillCommand(argv: string[], ctx: SkillContext = defaultContext(), io: Output = STDIO): number {
  const args = parseSkillArgs(argv);
  switch (args.subcommand) {
    case 'install':
      return runInstall(ctx, args, io);
    case 'uninstall':
      return runUninstall(ctx, args, io);
    case 'status':
      return runStatus(ctx, args, io);
    case 'path':
      return runPath(ctx, io);
  }
}
