import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  MARKER_FILE,
  findPackageRoot,
  installSkill,
  isCantongSkillDir,
  resolveDestinations,
  skillStatus,
  uninstallSkill,
  type SkillContext,
} from '../src/skill-manager.js';
import { runSkillCommand } from '../src/skill-cli.js';

const PACKAGE_ROOT = findPackageRoot();
const SOURCE_SKILL = join(PACKAGE_ROOT, 'skills', 'cantong', 'SKILL.md');

describe('Skill manager (isolated temp home, never the real one)', () => {
  let home: string;
  let ctx: SkillContext;

  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), 'cantong-skill-test-'));
    ctx = { packageRoot: PACKAGE_ROOT, home };
  });

  afterEach(() => {
    rmSync(home, { recursive: true, force: true });
  });

  it('copies the skill with its references, templates, and a bundled knowledge base', () => {
    const [destination] = resolveDestinations(ctx, 'agents');
    assert.equal(destination.path, join(home, '.agents', 'skills', 'cantong'));

    const result = installSkill(ctx, destination, 'copy');
    assert.equal(result.replaced, false);
    assert.ok(isCantongSkillDir(destination.path));
    assert.ok(existsSync(join(destination.path, 'references', 'blind-bazi-prompt.md')));
    assert.ok(existsSync(join(destination.path, 'templates', 'cantong-synthesis.md')));
    assert.ok(existsSync(join(destination.path, 'knowledge', 'bazi', '01-glossary-ten-gods.md')));
    assert.ok(existsSync(join(destination.path, 'knowledge', 'ziwei', '03-core-outer-ab-map.md')));
    const marker = JSON.parse(readFileSync(join(destination.path, MARKER_FILE), 'utf8')) as { mode: string };
    assert.equal(marker.mode, 'copy');

    const again = installSkill(ctx, destination, 'copy');
    assert.equal(again.replaced, true);
  });

  it('reports status for every standard target', () => {
    installSkill(ctx, resolveDestinations(ctx, 'claude')[0], 'copy');
    const byLabel = new Map(skillStatus(ctx).map((entry) => [entry.label, entry]));
    assert.equal(byLabel.get('claude')?.state, 'copy');
    assert.ok(byLabel.get('claude')?.version);
    assert.equal(byLabel.get('agents')?.state, 'missing');
    assert.equal(byLabel.get('cursor')?.state, 'missing');
    assert.equal(byLabel.get('codex')?.state, 'missing');
  });

  it('target "all" adds only the tools whose home folder exists', () => {
    mkdirSync(join(home, '.claude'));
    const labels = resolveDestinations(ctx, 'all').map((destination) => destination.label);
    assert.deepEqual(labels, ['agents', 'claude']);
  });

  it('uninstalls a verified copy and reports nothing left behind', () => {
    const [destination] = resolveDestinations(ctx, 'codex');
    installSkill(ctx, destination, 'copy');
    assert.equal(uninstallSkill(ctx, destination), true);
    assert.equal(existsSync(destination.path), false);
    assert.equal(uninstallSkill(ctx, destination), false);
  });

  it('refuses to delete or overwrite a folder that is not the cantong skill', () => {
    const foreign = join(home, '.cursor', 'skills', 'cantong');
    mkdirSync(foreign, { recursive: true });
    writeFileSync(join(foreign, 'notes.txt'), 'keep me\n');
    const [destination] = resolveDestinations(ctx, 'cursor');

    assert.throws(() => uninstallSkill(ctx, destination), /does not contain a cantong SKILL.md/);
    assert.throws(() => installSkill(ctx, destination, 'copy'), /does not contain a cantong SKILL.md/);
    assert.equal(readFileSync(join(foreign, 'notes.txt'), 'utf8'), 'keep me\n');

    writeFileSync(join(foreign, 'SKILL.md'), '---\nname: something-else\n---\n');
    assert.throws(() => uninstallSkill(ctx, destination), /does not contain a cantong SKILL.md/);
    assert.ok(existsSync(join(foreign, 'notes.txt')));
  });

  it('refuses to touch the package source folder through --dir', () => {
    const [destination] = resolveDestinations(ctx, 'agents', join(PACKAGE_ROOT, 'skills'));
    assert.throws(() => uninstallSkill(ctx, destination), /package's own/);
    assert.throws(() => installSkill(ctx, destination, 'copy'), /package's own/);
    const [nested] = resolveDestinations(ctx, 'agents', join(PACKAGE_ROOT, 'skills', 'cantong'));
    assert.throws(() => installSkill(ctx, nested, 'copy'), /package's own/);
    assert.ok(existsSync(SOURCE_SKILL));
  });

  it('links instead of copying with --link and unlinks without touching the source', () => {
    const [destination] = resolveDestinations(ctx, 'agents', join(home, 'custom-skills'));
    installSkill(ctx, destination, 'link');
    assert.ok(lstatSync(destination.path).isSymbolicLink());
    const [entry] = skillStatus(ctx, join(home, 'custom-skills'));
    assert.equal(entry.state, 'link');

    installSkill(ctx, destination, 'link');
    assert.equal(uninstallSkill(ctx, destination), true);
    assert.equal(existsSync(destination.path), false);
    assert.ok(existsSync(SOURCE_SKILL));
  });

  it('drives install, status, uninstall, and path through the CLI entry point', () => {
    const lines: string[] = [];
    const io = { out: (line: string) => lines.push(line), err: (line: string) => lines.push(`ERR ${line}`) };
    const dir = join(home, 'cli-skills');

    assert.equal(runSkillCommand(['install', '--dir', dir], ctx, io), 0);
    assert.ok(isCantongSkillDir(join(dir, 'cantong')));
    assert.equal(runSkillCommand(['status', '--dir', dir], ctx, io), 0);
    assert.ok(lines.some((line) => line.includes('copy, version')));
    assert.equal(runSkillCommand(['path'], ctx, io), 0);
    assert.ok(lines.some((line) => line.startsWith('knowledge:')));
    assert.equal(runSkillCommand(['uninstall', '--dir', dir], ctx, io), 0);
    assert.equal(existsSync(join(dir, 'cantong')), false);

    assert.throws(() => runSkillCommand(['install', '--target', 'vim'], ctx, io), /Invalid --target/);
    assert.throws(() => runSkillCommand(['status', '--link'], ctx, io), /--link only applies/);
  });
});
