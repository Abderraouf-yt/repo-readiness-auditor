import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { runAudit } from '../src/index.mjs';
import { parseFrontmatter } from '../src/frontmatter.mjs';
import { exitCodeFor } from '../src/scoring.mjs';

const FAKE_AWS = ['AKIA', 'Z7Q2XLMN4PRTBV9K'].join('');

function makeRepo(files) {
  const dir = mkdtempSync(join(tmpdir(), 'rra-test-'));
  for (const [p, content] of Object.entries(files)) {
    const abs = join(dir, p);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
  return dir;
}

const CLEAN = {
  'README.md': '# demo\n\nA demo repo.\n',
  LICENSE: 'MIT',
  '.gitignore': 'node_modules/\n.env\n',
  'package.json': '{"name":"demo"}',
};

test('clean repository scores A with no errors', () => {
  const dir = makeRepo(CLEAN);
  const r = runAudit(dir);
  assert.equal(r.summary.counts.error, 0);
  assert.equal(r.summary.counts.warning, 0);
  assert.equal(r.summary.grade, 'A');
  assert.deepEqual(r.stacks, ['node']);
  rmSync(dir, { recursive: true, force: true });
});

test('empty repository reports missing README, LICENSE, .gitignore', () => {
  const dir = makeRepo({ 'index.txt': 'hi' });
  const r = runAudit(dir);
  const ids = r.findings.map((f) => f.id);
  assert.ok(ids.includes('docs.readme'));
  assert.ok(ids.includes('docs.license'));
  assert.ok(ids.includes('docs.gitignore'));
  rmSync(dir, { recursive: true, force: true });
});

test('detects an AWS access key and masks the evidence', () => {
  const dir = makeRepo({ ...CLEAN, 'src/app.js': `const k = "${FAKE_AWS}";\n` });
  const r = runAudit(dir);
  const f = r.findings.find((x) => x.id === 'secrets.aws-access-key-id');
  assert.ok(f, 'aws finding present');
  assert.equal(f.severity, 'error');
  assert.equal(f.line, 1);
  assert.ok(!f.evidence.includes(FAKE_AWS), 'evidence must be masked');
  assert.equal(exitCodeFor(r, 'error'), 1);
  rmSync(dir, { recursive: true, force: true });
});

test('placeholder-looking secrets are downgraded to info', () => {
  const dir = makeRepo({ ...CLEAN, 'src/app.js': 'const k = "AKIAIOSFODNN7EXAMPLE"; // example key\n' });
  const r = runAudit(dir);
  const f = r.findings.find((x) => x.id === 'secrets.aws-access-key-id');
  assert.ok(f);
  assert.equal(f.severity, 'info');
  assert.equal(exitCodeFor(r, 'error'), 0);
  rmSync(dir, { recursive: true, force: true });
});

test('committed .env is an error but .env.example is fine', () => {
  const dir = makeRepo({ ...CLEAN, '.env': 'API_KEY=abc', '.env.example': 'API_KEY=' });
  const r = runAudit(dir);
  const hits = r.findings.filter((f) => f.id === 'hygiene.env-committed');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].path, '.env');
  rmSync(dir, { recursive: true, force: true });
});

test('skill frontmatter: missing block, invalid name, long description', () => {
  const bad = makeRepo({ ...CLEAN, 'SKILL.md': '# no frontmatter\n' });
  const r1 = runAudit(bad);
  assert.ok(r1.findings.some((f) => f.id === 'skills.frontmatter' && f.severity === 'error'));

  const longName = makeRepo({ ...CLEAN, 'SKILL.md': '---\nname: Bad_Name\ndescription: hi\n---\n# x\n' });
  const r2 = runAudit(longName);
  assert.ok(r2.findings.some((f) => f.id === 'skills.invalid-name'));

  const longDesc = makeRepo({
    ...CLEAN,
    'SKILL.md': `---\nname: ok-skill\ndescription: ${'a'.repeat(1025)}\n---\n# x\n`,
  });
  const r3 = runAudit(longDesc);
  assert.ok(r3.findings.some((f) => f.id === 'skills.description-too-long'));
  rmSync(bad, { recursive: true, force: true });
  rmSync(longName, { recursive: true, force: true });
  rmSync(longDesc, { recursive: true, force: true });
});

test('parseFrontmatter handles folded block descriptions', () => {
  const text = '---\nname: demo-skill\ndescription: >-\n  Line one here.\n  Line two here.\n---\n# Body\n';
  const r = parseFrontmatter(text);
  assert.equal(r.ok, true);
  assert.equal(r.data.name, 'demo-skill');
  assert.equal(r.data.description, 'Line one here. Line two here.');
});

test('workflow checks: missing permissions, pull_request_target, unpinned action', () => {
  const wf = `name: x\non: pull_request_target\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@main\n`;
  const dir = makeRepo({ ...CLEAN, '.github/workflows/ci.yml': wf });
  const r = runAudit(dir);
  const ids = r.findings.map((f) => f.id);
  assert.ok(ids.includes('workflows.missing-permissions'));
  assert.ok(ids.includes('workflows.pull-request-target'));
  assert.ok(ids.includes('workflows.unpinned-action'));
  rmSync(dir, { recursive: true, force: true });
});

test('gitignore coverage warns for a detected python stack', () => {
  const dir = makeRepo({ 'requirements.txt': 'flask\n', '.gitignore': '.env\n', 'README.md': '# x', LICENSE: 'MIT' });
  const r = runAudit(dir);
  assert.ok(r.findings.some((f) => f.id === 'gitignore.stack-pattern' && /python/.test(f.title)));
  rmSync(dir, { recursive: true, force: true });
});

test('oversized agent config is flagged', () => {
  const big = Array.from({ length: 320 }, (_, i) => `- rule ${i}`).join('\n');
  const dir = makeRepo({ ...CLEAN, 'AGENTS.md': `# AGENTS\n${big}\n` });
  const r = runAudit(dir);
  assert.ok(r.findings.some((f) => f.id === 'agent.config-bloat' && f.severity === 'warning'));
  rmSync(dir, { recursive: true, force: true });
});

test('CLI: exit codes and JSON output', () => {
  const dir = makeRepo({ ...CLEAN, 'src/app.js': `const k = "${FAKE_AWS}";\n` });
  const cli = join(process.cwd(), 'bin', 'rra.mjs');
  const r1 = spawnSync(process.execPath, [cli, dir], { encoding: 'utf8' });
  assert.equal(r1.status, 1);
  assert.match(r1.stdout, /Repo Readiness Audit/);

  const r2 = spawnSync(process.execPath, [cli, dir, '--fail-on', 'never', '--format', 'json'], { encoding: 'utf8' });
  assert.equal(r2.status, 0);
  const parsed = JSON.parse(r2.stdout);
  assert.equal(parsed.schemaVersion, 1);
  assert.equal(parsed.summary.counts.error, 1);

  const r3 = spawnSync(process.execPath, [cli, dir, '--format', 'json', '--quiet'], { encoding: 'utf8' });
  assert.equal(r3.status, 1);
  assert.equal(r3.stdout, '');

  const r4 = spawnSync(process.execPath, [cli, '--version'], { encoding: 'utf8' });
  assert.equal(r4.status, 0);
  assert.match(r4.stdout.trim(), /^\d+\.\d+\.\d+$/);
  rmSync(dir, { recursive: true, force: true });
});

test('rra-ignore suppresses a finding on that line', () => {
  const dir = makeRepo({
    ...CLEAN,
    'src/app.js': `const k = "${FAKE_AWS}"; // rra-ignore\n`,
  });
  const r = runAudit(dir);
  assert.equal(r.findings.filter((f) => f.id === 'secrets.aws-access-key-id').length, 0);
  rmSync(dir, { recursive: true, force: true });
});

test('rra-ignore-file suppresses the whole file', () => {
  const dir = makeRepo({
    ...CLEAN,
    'src/app.js': `// rra-ignore-file\nconst k = "${FAKE_AWS}";\n`,
  });
  const r = runAudit(dir);
  assert.equal(r.findings.filter((f) => f.id === 'secrets.aws-access-key-id').length, 0);
  rmSync(dir, { recursive: true, force: true });
});
