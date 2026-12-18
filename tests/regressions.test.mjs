import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { runAudit } from '../src/index.mjs';
import { parseFrontmatter } from '../src/frontmatter.mjs';

function makeRepo(files) {
  const dir = mkdtempSync(join(tmpdir(), 'rra-reg-'));
  for (const [p, content] of Object.entries(files)) {
    const abs = join(dir, p);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
  return dir;
}

const CLEAN = {
  'README.md': '# demo\n',
  LICENSE: 'MIT',
  '.gitignore': 'node_modules/\n.env\n',
  'package.json': '{"name":"demo"}',
};

test('regression: LICENSE-APACHE / license-mit variants are accepted', () => {
  const dir = makeRepo({ 'README.md': '# x', '.gitignore': '.env\n', 'LICENSE-APACHE': 'Apache' });
  const r = runAudit(dir);
  assert.equal(r.findings.filter((f) => f.id === 'docs.license').length, 0);
  const dir2 = makeRepo({ 'README.md': '# x', '.gitignore': '.env\n', 'license-mit': 'MIT' });
  const r2 = runAudit(dir2);
  assert.equal(r2.findings.filter((f) => f.id === 'docs.license').length, 0);
  rmSync(dir, { recursive: true, force: true });
  rmSync(dir2, { recursive: true, force: true });
});

test('regression: env.example (no dot) satisfies the MCP env-example check', () => {
  const dir = makeRepo({
    ...CLEAN,
    'package.json': '{"name":"m","dependencies":{"@modelcontextprotocol/sdk":"^1.0.0"}}',
    'env.example': 'API_KEY=\n',
  });
  const r = runAudit(dir);
  assert.equal(r.findings.filter((f) => f.id === 'mcp.missing-env-example').length, 0);
  rmSync(dir, { recursive: true, force: true });
});

test('regression: skill references with #anchor and glob do not warn', () => {
  const dir = makeRepo({
    ...CLEAN,
    'SKILL.md': '---\nname: demo\ndescription: demo skill\n---\n\nSee [patterns](references/patterns.md#layout) and `references/*.md`.\n',
    'references/patterns.md': '# patterns\n',
  });
  const r = runAudit(dir);
  assert.equal(r.findings.filter((f) => f.id === 'skills.missing-reference').length, 0);
  rmSync(dir, { recursive: true, force: true });
});

test('regression: _authToken=${VAR} interpolation is not an npm token', () => {
  const dir = makeRepo({
    ...CLEAN,
    '.github/workflows/publish.yml': 'on: push\njobs:\n  a:\n    runs-on: ubuntu-latest\n    permissions:\n      contents: read\n    steps:\n      - run: echo "//registry/:_authToken=${DF_FIREWALL_TOKEN}"\n',
  });
  const r = runAudit(dir);
  assert.equal(r.findings.filter((f) => f.id === 'secrets.npm-token').length, 0);
  rmSync(dir, { recursive: true, force: true });
});

test('regression: PGP public key and public certificate are info, not error', () => {
  const dir = makeRepo({
    ...CLEAN,
    'test/release.key': '-----BEGIN PGP PUBLIC KEY BLOCK-----\n\nabc\n-----END PGP PUBLIC KEY BLOCK-----\n',
    'tests/cert.pem': '-----BEGIN CERTIFICATE-----\nMIIB\n-----END CERTIFICATE-----\n',
  });
  const r = runAudit(dir);
  for (const f of r.findings.filter((x) => x.id === 'hygiene.private-key-committed')) {
    assert.equal(f.severity, 'info', `${f.path} should be info`);
  }
  rmSync(dir, { recursive: true, force: true });
});

test('regression: private key inside test paths is warning, not error', () => {
  const dir = makeRepo({
    ...CLEAN,
    'tests/keys/key.pem': '-----BEGIN PRIVATE KEY-----\nMIIE\n-----END PRIVATE KEY-----\n',
  });
  const r = runAudit(dir);
  const hits = r.findings.filter((f) => f.id === 'hygiene.private-key-committed');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].severity, 'warning');
  rmSync(dir, { recursive: true, force: true });
});

test('regression: *.test.ts files downgrade secret hits to warning', () => {
  const fake = ['AKIA', 'Z7Q2XLMN4PRTBV9K'].join('');
  const dir = makeRepo({ ...CLEAN, 'src/jwt.test.ts': `const k = "${fake}";\n` });
  const r = runAudit(dir);
  const hits = r.findings.filter((f) => f.id === 'secrets.aws-access-key-id');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].severity, 'warning');
  rmSync(dir, { recursive: true, force: true });
});

test('regression: harmless .env is a warning, credential-bearing .env is an error', () => {
  const dir = makeRepo({ ...CLEAN, '.env': 'TERMINAL_WIDTH=3000\n' });
  const r = runAudit(dir);
  const hit = r.findings.find((f) => f.id === 'hygiene.env-committed');
  assert.equal(hit.severity, 'warning');
  const dir2 = makeRepo({ ...CLEAN, '.env': 'OPENAI_API_KEY=sk-live-abcdefabcdefabcdef123456\n' });
  const r2 = runAudit(dir2);
  assert.equal(r2.findings.find((f) => f.id === 'hygiene.env-committed').severity, 'error');
  rmSync(dir, { recursive: true, force: true });
  rmSync(dir2, { recursive: true, force: true });
});

test('regression: escaped quotes in a quoted description do not inflate its length', () => {
  const plain = 'A description with a "quoted" tag ' + 'x'.repeat(20);
  const raw = plain.replaceAll('"', '\\"');
  const r = parseFrontmatter(`---\nname: demo\ndescription: "${raw}"\n---\n# x\n`);
  assert.equal(r.ok, true);
  assert.equal(r.data.description, plain);
  assert.equal(r.data.description.length, plain.length);
});
