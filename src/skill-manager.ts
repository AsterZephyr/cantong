/**
 * `cantong skill`: install, inspect, and remove the cantong agent skill in the
 * skill folders that local AI tools read.
 *
 * Copy mode (the default) is safe for an ephemeral `npx` cache: it copies
 * skills/cantong/ and bundles knowledge/ inside it, so the installed skill
 * works without a clone. Link mode symlinks the skill folder of a local clone.
 * Removal only touches a path named "cantong" whose SKILL.md declares
 * `name: cantong`, and never touches the package's own source folder.
 */

import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
  type Stats,
} from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SKILL_NAME = 'cantong';
export const MARKER_FILE = '.cantong-install.json';

export type SkillTarget = 'agents' | 'claude' | 'cursor' | 'codex';
export type SkillTargetOption = SkillTarget | 'all';
export type InstallMode = 'copy' | 'link';

export const SKILL_TARGETS: readonly SkillTarget[] = ['agents', 'claude', 'cursor', 'codex'];

const TOOL_HOME: Record<SkillTarget, string> = {
  agents: '.agents',
  claude: '.claude',
  cursor: '.cursor',
  codex: '.codex',
};

export interface SkillContext {
  /** Directory that holds package.json, skills/, and knowledge/. */
  packageRoot: string;
  /** Home directory used to resolve the standard targets. */
  home: string;
}

export interface Destination {
  label: string;
  /** Final skill folder, always ending in /cantong. */
  path: string;
}

export interface InstallResult extends Destination {
  mode: InstallMode;
  replaced: boolean;
}

export type StatusState = 'missing' | 'copy' | 'link' | 'broken-link' | 'unverified' | 'foreign';

export interface StatusEntry extends Destination {
  state: StatusState;
  version: string | null;
  linkTarget: string | null;
  installedAt: string | null;
}

interface Marker {
  name: string;
  version: string;
  mode: InstallMode;
  installedAt: string;
}

/** Walk up from this module until the cantong package.json is found. */
export function findPackageRoot(start: string = dirname(fileURLToPath(import.meta.url))): string {
  let current = resolve(start);
  for (;;) {
    const manifest = join(current, 'package.json');
    if (existsSync(manifest) && readPackageName(manifest) === SKILL_NAME) return current;
    const parent = dirname(current);
    if (parent === current) {
      throw new Error('Cannot locate the cantong package root (no package.json named "cantong" above this module)');
    }
    current = parent;
  }
}

function readPackageName(manifest: string): string | null {
  try {
    return (JSON.parse(readFileSync(manifest, 'utf8')) as { name?: string }).name ?? null;
  } catch {
    return null;
  }
}

export function packageVersion(packageRoot: string): string {
  try {
    const parsed = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as { version?: string };
    return parsed.version ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

export function defaultContext(): SkillContext {
  return { packageRoot: findPackageRoot(), home: homedir() };
}

export function sourcePaths(ctx: SkillContext): { skillDir: string; skillFile: string; knowledgeDir: string } {
  const skillDir = join(ctx.packageRoot, 'skills', SKILL_NAME);
  return { skillDir, skillFile: join(skillDir, 'SKILL.md'), knowledgeDir: join(ctx.packageRoot, 'knowledge') };
}

function targetDestination(ctx: SkillContext, target: SkillTarget): Destination {
  return { label: target, path: join(ctx.home, TOOL_HOME[target], 'skills', SKILL_NAME) };
}

/**
 * Resolve where a command acts. `--dir` wins over `--target`. `all` always
 * includes agents and adds every other tool whose home folder already exists.
 */
export function resolveDestinations(ctx: SkillContext, target: SkillTargetOption, dir?: string): Destination[] {
  if (dir !== undefined) {
    return [{ label: 'dir', path: join(resolve(dir), SKILL_NAME) }];
  }
  if (target !== 'all') return [targetDestination(ctx, target)];
  return SKILL_TARGETS.filter(
    (name) => name === 'agents' || existsSync(join(ctx.home, TOOL_HOME[name])),
  ).map((name) => targetDestination(ctx, name));
}

/** True when the folder holds a SKILL.md whose front matter says `name: cantong`. */
export function isCantongSkillDir(path: string): boolean {
  const skillFile = join(path, 'SKILL.md');
  if (!existsSync(skillFile)) return false;
  const text = readFileSync(skillFile, 'utf8');
  const frontMatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  return frontMatter !== null && /^name:\s*["']?cantong["']?\s*$/m.test(frontMatter[1]);
}

/** Real path of `path`, resolving symlinks in the deepest ancestor that exists. */
function realPathOf(path: string): string {
  const absolute = resolve(path);
  let existing = absolute;
  const rest: string[] = [];
  while (!existsSync(existing)) {
    const parent = dirname(existing);
    if (parent === existing) return absolute;
    rest.unshift(basename(existing));
    existing = parent;
  }
  return join(realpathSync(existing), ...rest);
}

/**
 * Never write into or delete the package's own skill or knowledge folders.
 * For a symlink only its parent is resolved: removing or replacing a link
 * never touches the folder it points to.
 */
function assertNotSource(ctx: SkillContext, path: string): void {
  const stat = lstatOrNull(path);
  const subject =
    stat !== null && stat.isSymbolicLink() ? join(realPathOf(dirname(path)), basename(path)) : realPathOf(path);
  const { skillDir, knowledgeDir } = sourcePaths(ctx);
  for (const protectedDir of [skillDir, knowledgeDir]) {
    const folder = realPathOf(protectedDir);
    if (subject === folder || subject.startsWith(`${folder}${sep}`)) {
      throw new Error(`Refusing to use ${path}: it is inside the package's own ${protectedDir} folder`);
    }
  }
}

function lstatOrNull(path: string): Stats | null {
  try {
    return lstatSync(path);
  } catch {
    return null;
  }
}

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const source = join(from, entry.name);
    const target = join(to, entry.name);
    if (entry.isDirectory()) {
      copyTree(source, target);
    } else if (entry.isFile()) {
      copyFileSync(source, target);
    }
  }
}

/** Remove an existing destination only when it is verifiably a cantong skill. */
function removeVerified(ctx: SkillContext, path: string): boolean {
  const stat = lstatOrNull(path);
  if (stat === null) return false;
  assertNotSource(ctx, path);
  if (!isCantongSkillDir(path)) {
    throw new Error(`Refusing to remove ${path}: it does not contain a cantong SKILL.md`);
  }
  if (stat.isSymbolicLink()) {
    unlinkSync(path);
  } else {
    rmSync(path, { recursive: true, force: false });
  }
  return true;
}

export function installSkill(ctx: SkillContext, destination: Destination, mode: InstallMode): InstallResult {
  const source = sourcePaths(ctx);
  if (!isCantongSkillDir(source.skillDir)) {
    throw new Error(`Skill source is missing or invalid: ${source.skillFile}`);
  }
  assertNotSource(ctx, destination.path);
  const replaced = removeVerified(ctx, destination.path);
  mkdirSync(dirname(destination.path), { recursive: true });

  if (mode === 'link') {
    // Junctions need no admin rights on Windows; elsewhere a plain directory link.
    symlinkSync(source.skillDir, destination.path, process.platform === 'win32' ? 'junction' : 'dir');
    return { ...destination, mode, replaced };
  }

  copyTree(source.skillDir, destination.path);
  if (existsSync(source.knowledgeDir)) {
    copyTree(source.knowledgeDir, join(destination.path, 'knowledge'));
  }
  const marker: Marker = {
    name: SKILL_NAME,
    version: packageVersion(ctx.packageRoot),
    mode,
    installedAt: new Date().toISOString(),
  };
  writeFileSync(join(destination.path, MARKER_FILE), `${JSON.stringify(marker, null, 2)}\n`, 'utf8');
  return { ...destination, mode, replaced };
}

export function uninstallSkill(ctx: SkillContext, destination: Destination): boolean {
  return removeVerified(ctx, destination.path);
}

function readMarker(path: string): Marker | null {
  try {
    return JSON.parse(readFileSync(join(path, MARKER_FILE), 'utf8')) as Marker;
  } catch {
    return null;
  }
}

export function inspectDestination(destination: Destination): StatusEntry {
  const base: StatusEntry = { ...destination, state: 'missing', version: null, linkTarget: null, installedAt: null };
  const stat = lstatOrNull(destination.path);
  if (stat === null) return base;

  if (stat.isSymbolicLink()) {
    const linkTarget = (() => {
      try {
        return realpathSync(destination.path);
      } catch {
        return null;
      }
    })();
    if (linkTarget === null || !isCantongSkillDir(destination.path)) {
      return { ...base, state: 'broken-link', linkTarget };
    }
    return { ...base, state: 'link', linkTarget, version: packageVersion(resolve(linkTarget, '..', '..')) };
  }

  if (!isCantongSkillDir(destination.path)) return { ...base, state: 'foreign' };
  const marker = readMarker(destination.path);
  if (marker === null) return { ...base, state: 'unverified' };
  return { ...base, state: 'copy', version: marker.version, installedAt: marker.installedAt };
}

export function skillStatus(ctx: SkillContext, dir?: string): StatusEntry[] {
  const destinations =
    dir === undefined ? SKILL_TARGETS.map((name) => targetDestination(ctx, name)) : resolveDestinations(ctx, 'all', dir);
  return destinations.map(inspectDestination);
}
