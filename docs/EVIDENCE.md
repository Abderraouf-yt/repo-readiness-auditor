# Evidence — repo-readiness-auditor v2.0.0

**Run date:** 2026-12-17 · **Tool:** `repo-readiness-auditor` v2.0.0 (`bin/rra.mjs`, `main` @ `52644da`) · **Runtime:** Node v22.23.5 · **Sample:** 35 public GitHub repositories

## Method

The point of this run is to show what the v2.0.0 CLI actually says about real, widely-used repositories — including where it is wrong. Nothing below is hand-picked from a corpus we control: every repository was fetched from GitHub on 2026-12-17 and audited unmodified.

**Sample selection.** 44 candidate repositories were checked through the GitHub REST API (`GET /repos/{owner}/{repo}`); candidates whose `size` (KB) was over ~20 000 KB were dropped so tarballs stay small, which is why very large but obvious targets (`block/goose`, `langchain-ai/langchainjs`, `fastapi/fastapi`, `modelcontextprotocol/servers` at 37 MB, `github/github-mcp-server` at 58 MB) are absent. 35 repositories were kept and all 35 scanned successfully (0 download failures, 0 skipped, 0 non-zero exits):

- **AI / agent tooling & MCP servers (12):** `vercel-labs/agent-skills`, `microsoft/markitdown`, `microsoft/playwright-mcp`, `oraios/serena`, `stripe/agent-toolkit`, `jina-ai/reader`, `modelcontextprotocol/quickstart-resources`, `sooperset/mcp-atlassian`, `supabase/mcp`, `exa-labs/exa-mcp-server`, `nickclyde/duckduckgo-mcp-server`, `cloudflare/workers-mcp`
- **Developer / CLI tools (11):** `BurntSushi/ripgrep`, `junegunn/fzf`, `lycheeverse/lychee`, `pre-commit/pre-commit`, `semantic-release/semantic-release`, `changesets/changesets`, `oclif/oclif`, `sindresorhus/execa`, `tj/commander.js`, `yargs/yargs`, `lint-staged/lint-staged`
- **JS / TS libraries (8):** `honojs/hono`, `expressjs/express`, `fastify/fastify`, `sindresorhus/got`, `chalk/chalk`, `node-fetch/node-fetch`, `koajs/koa`, `sindresorhus/type-fest`
- **Python (3):** `psf/requests`, `encode/httpx`, `tiangolo/typer`
- **Go (1):** `charmbracelet/bubbletea`

Stars, default branch and repository size were read from the API on 2026-12-17 (stars range 648 – 202 361; API `size` 145 KB – 19 828 KB).

**Exact commands, per repository** (the token was passed in a header for the API call and in the clone URL for git; it is never printed or persisted in this repo):

```sh
# 1. metadata: stars, default branch, size (KB)  → filter: size <= 20000
curl -s -H "Authorization: Bearer $TOKEN" https://api.github.com/repos/psf/requests

# 2. default-branch tarball, extracted as a plain tree (no .git)
curl -sSL --fail -H "Authorization: Bearer $TOKEN" \
  -o psf__requests.tar.gz \
  https://codeload.github.com/psf/requests/tar.gz/refs/heads/main
mkdir -p repos/psf__requests
tar -xzf psf__requests.tar.gz -C repos/psf__requests --strip-components=1

# 3. audit
node bin/rra.mjs repos/psf__requests --format json --fail-on never > out/psf__requests.json
```

`--fail-on never` was used so that a repo with errors still yields a report and exit code 0. Each report's `summary.grade`, `summary.score`, `summary.counts.{error,warning,info}` and `findings[]` were extracted with a small Python script (no post-processing of severity or scores). Grades and counts in the table are the tool's own; nothing was re-weighted by hand.

**What was not scanned (limits).**

- **Private repositories** — none; every repo is public. GitHub-side settings (branch protection, secret scanning, Dependabot alerts, token scopes) are not read at all.
- **Git history** — only the default-branch HEAD tree. Secrets deleted from HEAD but still in history are invisible to this run, and the remediation text ("purge it from git history") is never verified. Release tags, other branches, forks and submodules are not scanned either.
- **Dependency and build directories** — the directory walker skips `node_modules`, `.venv`, `venv`, `__pycache__`, `.next`, `.nuxt`, `.turbo`, `coverage`, `.mypy_cache`, `.pytest_cache`; lockfiles (`package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `Cargo.lock`, …), minified bundles and `.map` files are skipped by the secrets check.
- **Binary and oversized files** — content checks only read text-like extensions (`.js .ts .mjs .py .go .rs .yml .json .toml .ini .sh …`), skip files containing NUL bytes, and cap reads at 512 KiB (secrets check: 1 MiB). A checked-in binary dump or a 5 MB config file is not inspected.
- **No dynamic analysis** — no dependency/CVE audit, no build, no test run, no liveness of secrets (a leaked key is not validated against the provider). Findings are static heuristics on file names, file paths and single lines of text.
- **Tarball snapshots, not git checkouts** — extracted trees have no `.git`, so `listFiles()` falls back from `git ls-files` to its directory walk. Tracked-but-ignored files (committed despite `.gitignore`) therefore cannot be distinguished in this run.
- **Sampling bias** — the sample is hand-picked (not random), skewed to English-language, high-star OSS, heavily weighted toward agent/MCP repos, and capped at 20 MB per repo. It is a demonstration of behaviour, not a benchmark of the wider ecosystem.

## Catch table

35 repositories, sorted worst score first. ★ = GitHub `stargazers_count` on 2026-12-17. "Example finding" is the highest-severity finding for that repository (first by rule id among ties), shown with its location where the finding carries one.

| Repository | ★ | Grade | ✖ err | ⚠ warn | ℹ info | Example finding |
| --- | ---: | :---: | ---: | ---: | ---: | --- |
| [psf/requests](https://github.com/psf/requests) | 54,868 | F | 7 | 2 | 1 | `hygiene.private-key-committed` — Key or credential file committed: tests/certs/expired/ca/ca-private.key |
| [oclif/oclif](https://github.com/oclif/oclif) | 9,618 | F | 1 | 24 | 2 | `hygiene.private-key-committed` — Key or credential file committed: test/release.key |
| [sooperset/mcp-atlassian](https://github.com/sooperset/mcp-atlassian) | 6,222 | F | 0 | 88 | 3 | `secrets.generic-assignment` — Hardcoded secret-like assignment found (tests/unit/auth/test_authentication.py:33) |
| [lycheeverse/lychee](https://github.com/lycheeverse/lychee) | 4,211 | F | 0 | 21 | 4 | `docs.license` — Missing LICENSE |
| [encode/httpx](https://github.com/encode/httpx) | 16,027 | F | 3 | 3 | 3 | `hygiene.private-key-committed` — Key or credential file committed: tests/fixtures/.netrc |
| [sindresorhus/got](https://github.com/sindresorhus/got) | 14,971 | F | 2 | 7 | 4 | `hygiene.private-key-committed` — Key or credential file committed: test/fixtures/expired-certificate-key.pem |
| [supabase/mcp](https://github.com/supabase/mcp) | 3,061 | F | 2 | 4 | 2 | `secrets.npm-token` — npm auth token found (.github/workflows/publish-preview.yml:38) |
| [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | 41,141 | F | 2 | 2 | 4 | `hygiene.private-key-committed` — Key or credential file committed: tests/testserver/cert.pem |
| [changesets/changesets](https://github.com/changesets/changesets) | 12,622 | F | 2 | 1 | 5 | `secrets.npm-token` — npm auth token found (scripts/e2e/e2e-utils.ts:313) |
| [honojs/hono](https://github.com/honojs/hono) | 33,402 | F | 2 | 1 | 5 | `secrets.private-key-block` — Private key block found (src/utils/jwt/jwt.test.ts:1637) |
| [charmbracelet/bubbletea](https://github.com/charmbracelet/bubbletea) | 46,105 | F | 0 | 11 | 5 | `workflows.missing-permissions` — Workflow has no explicit permissions: .github/workflows/build.yml |
| [BurntSushi/ripgrep](https://github.com/BurntSushi/ripgrep) | 71,052 | D | 0 | 8 | 5 | `workflows.unpinned-action` — Action pinned to a moving ref: dtolnay/rust-toolchain@master (.github/workflows/ci.yml:138) |
| [oraios/serena](https://github.com/oraios/serena) | 32,303 | C | 1 | 1 | 4 | `secrets.db-connection-string` — Database connection string with password found (test/resources/repos/toml/test_repo/config.toml:19) |
| [tiangolo/typer](https://github.com/tiangolo/typer) | 20,596 | C | 1 | 1 | 6 | `hygiene.env-committed` — Environment file committed: .env |
| [node-fetch/node-fetch](https://github.com/node-fetch/node-fetch) | 8,844 | C | 0 | 5 | 1 | `gitignore.stack-pattern` — .gitignore missing pattern for node: .env |
| [pre-commit/pre-commit](https://github.com/pre-commit/pre-commit) | 15,737 | C | 0 | 5 | 5 | `gitignore.stack-pattern` — .gitignore missing pattern for python: __pycache__ |
| [fastify/fastify](https://github.com/fastify/fastify) | 37,522 | B | 0 | 4 | 3 | `secrets.generic-assignment` — Hardcoded secret-like assignment found (test/schema-serialization.test.js:1233) |
| [sindresorhus/type-fest](https://github.com/sindresorhus/type-fest) | 17,580 | B | 0 | 4 | 3 | `docs.license` — Missing LICENSE |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | 36,012 | B | 0 | 4 | 7 | `docs.license` — Missing LICENSE |
| [nickclyde/duckduckgo-mcp-server](https://github.com/nickclyde/duckduckgo-mcp-server) | 1,610 | B | 0 | 3 | 7 | `mcp.missing-env-example` — MCP server without .env.example |
| [stripe/agent-toolkit](https://github.com/stripe/agent-toolkit) | 2,138 | B | 0 | 3 | 3 | `skills.missing-reference` — SKILL.md references a missing file: references/*.md (skills/stripe-apps/SKILL.md) |
| [chalk/chalk](https://github.com/chalk/chalk) | 23,344 | A | 0 | 2 | 5 | `gitignore.stack-pattern` — .gitignore missing pattern for node: .env |
| [exa-labs/exa-mcp-server](https://github.com/exa-labs/exa-mcp-server) | 5,343 | A | 0 | 2 | 8 | `mcp.config-committed` — MCP client config committed: mcp.json |
| [sindresorhus/execa](https://github.com/sindresorhus/execa) | 7,728 | A | 0 | 2 | 6 | `gitignore.stack-pattern` — .gitignore missing pattern for node: .env |
| [cloudflare/workers-mcp](https://github.com/cloudflare/workers-mcp) | 648 | A | 0 | 1 | 9 | `mcp.missing-env-example` — MCP server without .env.example |
| [expressjs/express](https://github.com/expressjs/express) | 69,736 | A | 0 | 1 | 6 | `gitignore.stack-pattern` — .gitignore missing pattern for node: .env |
| [junegunn/fzf](https://github.com/junegunn/fzf) | 84,926 | A | 0 | 1 | 3 | `workflows.missing-permissions` — Workflow has no explicit permissions: .github/workflows/typos.yml |
| [koajs/koa](https://github.com/koajs/koa) | 35,667 | A | 0 | 1 | 5 | `gitignore.stack-pattern` — .gitignore missing pattern for node: .env |
| [lint-staged/lint-staged](https://github.com/lint-staged/lint-staged) | 14,767 | A | 0 | 1 | 5 | `gitignore.stack-pattern` — .gitignore missing pattern for node: .env |
| [microsoft/markitdown](https://github.com/microsoft/markitdown) | 202,361 | A | 0 | 1 | 4 | `workflows.missing-permissions` — Workflow has no explicit permissions: .github/workflows/pre-commit.yml |
| [tj/commander.js](https://github.com/tj/commander.js) | 28,469 | A | 0 | 1 | 3 | `gitignore.stack-pattern` — .gitignore missing pattern for node: .env |
| [yargs/yargs](https://github.com/yargs/yargs) | 11,511 | A | 0 | 1 | 3 | `gitignore.stack-pattern` — .gitignore missing pattern for node: .env |
| [jina-ai/reader](https://github.com/jina-ai/reader) | 12,337 | A | 0 | 0 | 5 | `docs.community` — Optional community file missing: SECURITY.md |
| [modelcontextprotocol/quickstart-resources](https://github.com/modelcontextprotocol/quickstart-resources) | 1,254 | A | 0 | 0 | 5 | `docs.community` — Optional community file missing: CONTRIBUTING.md |
| [semantic-release/semantic-release](https://github.com/semantic-release/semantic-release) | 24,236 | A | 0 | 0 | 4 | `docs.community` — Optional community file missing: SECURITY.md |
## What the scan found

- **Grades split wide, and the bottom is error-driven.** 35 repositories: **14 A, 5 B, 4 C, 1 D, 11 F**; median score 80, mean 66.3, range 0–100. 10 of 35 repos (29%) carried at least one error-level finding. Totals across the sample: **23 errors, 216 warnings, 153 info**.
- **The most common error is a file name, not a secret.** `hygiene.private-key-committed` accounts for **13 of the 23 errors (57%)** across 5 repos (`psf/requests` 7, `sindresorhus/got` 2, `microsoft/playwright-mcp` 2, `encode/httpx` 1, `oclif/oclif` 1). Every one of the 13 is a test fixture or key store under `tests/` or `test/` (reviewed below) — the top error rule produced **no confirmed real leak** in this sample. The remaining errors: `secrets.npm-token` 4 (2 repos), `secrets.db-connection-string` 3 (2 repos), `secrets.private-key-block` 2 (`honojs/hono`, one test file), `hygiene.env-committed` 1 (`tiangolo/typer`, the only error I would call real, and its `.env` holds `TERMINAL_WIDTH=3000`).
- **One test-heavy repo out-warns everyone else.** `secrets.generic-assignment` is the most frequent warning — 101 of 216 (47%) — but **85 of them sit in a single repository**, `sooperset/mcp-atlassian`, all under `tests/` (`access_token="expired-access-token"`, `client_secret="test-client-secret"`). That repo earned grade F (score 0) with **zero errors and 88 warnings**, 85 of which are placeholders.
- **CI hygiene is the most widespread gap.** 17 of 35 repos (49%) have at least one workflow with no explicit `permissions:` block (37 findings), and 5 repos call actions by moving ref (`@main`, `@master`, `@stable`, `@nextest`) — 45 findings, concentrated in `oclif/oclif` (17), `lycheeverse/lychee` (12), `BurntSushi/ripgrep` (8), `charmbracelet/bubbletea` (7), `nickclyde/duckduckgo-mcp-server` (1). These are the findings I'd act on first.
- **`.gitignore` advice is common and shallow.** 16 of 35 repos (46%) got `gitignore.stack-pattern` (21 findings); 20 of the 21 are the same sentence — "detected stack `node`/`python`… does not ignore `.env`" — and stack detection is marker-file based (`package.json` ⇒ node, `pyproject.toml` ⇒ python), so `lycheeverse/lychee`, a Rust repo that keeps a `pyproject.toml` for tooling config, is told to add `__pycache__`, `.env` and `.venv`.
- **The agent-era checks that v2.0 is sold on are nearly silent.** `skills.missing-reference` fired 4 times in 2 repos (`vercel-labs/agent-skills`, `stripe/agent-toolkit`) and all 4 were wrong; `mcp.missing-env-example` fired on 4 MCP repos, one of which ships `env.example`; `agent.missing-agents-md` fired on 4 repos that ship skill/MCP files without an `AGENTS.md` (`cloudflare/workers-mcp`, `exa-labs/exa-mcp-server`, `nickclyde/duckduckgo-mcp-server`, `stripe/agent-toolkit`) — those four are fair. Meanwhile **148 of the 153 info findings are the `docs.community` checklist** (SECURITY.md, CONTRIBUTING.md, CODE_OF_CONDUCT.md, CODEOWNERS, PR/issue templates), which every one of the 35 repos received 1–7 of; as scored, it is uniform noise.

## False positives & caveats

Every error-level finding (23) and roughly 30 warning-level findings were opened in the downloaded tree — file, line and surrounding context — and judged as below. "FP" = false positive, "noise" = technically matched but not worth a human's time.

| Repository | Finding | Verdict | Evidence |
| --- | --- | --- | --- |
| psf/requests | `hygiene.private-key-committed` ×7 — `tests/certs/{expired,mtls,valid}/**` | **FP** | `tests/certs/README.md`: "This is a collection of certificates useful for testing…"; certs are generated by the Makefiles there and consumed by `tests/test_requests.py` (expired-cert, mTLS, valid-cert tests). |
| encode/httpx | `hygiene.private-key-committed` — `tests/fixtures/.netrc` | **FP** | Fixture body is `machine netrcexample.org` / `login example-username` / `password example-password`. |
| encode/httpx | `secrets.db-connection-string` ×2 — `tests/models/whatwg.json:7406,7408` | **FP** | That file is the WHATWG URL parsing test corpus; the line is `"input": "redis://foo:bar@somehost:6379/0?baz=bam&qux=baz"`. |
| sindresorhus/got | `hygiene.private-key-committed` ×2 — `test/fixtures/expired-certificate{,-key}.pem` | **FP** | Self-signed *expired* test certificate + its key, loaded by `test/https.ts:1813-1815`; the `.pem` itself is a public `BEGIN CERTIFICATE`. |
| microsoft/playwright-mcp | `hygiene.private-key-committed` ×2 — `tests/testserver/cert.pem`, `key.pem` | **FP** | Local HTTPS test server fixtures (`tests/testserver/index.ts:47-48`); `cert.pem` is a public certificate. |
| oclif/oclif | `hygiene.private-key-committed` — `test/release.key` | **FP** | The 14-line file is `-----BEGIN PGP PUBLIC KEY BLOCK-----` … `END PGP PUBLIC KEY BLOCK`; the rule keys off the `.key` extension only, never the content. |
| honojs/hono | `secrets.private-key-block` ×2 — `src/utils/jwt/jwt.test.ts:1637,1870` | **FP** | `-----BEGIN PRIVATE KEY-----` is concatenated with a key generated at runtime by `crypto.subtle.exportKey('pkcs8', …)` and base64-encoded in the test helper; no key material is stored. |
| changesets/changesets | `secrets.npm-token` ×2 — `scripts/e2e/e2e-utils.ts:313,342` | **FP** | Builds an ephemeral `.npmrc` line `` `//${registry.host}/:_authToken=${registry.authToken}` `` from a runtime object; no literal token. |
| supabase/mcp | `secrets.npm-token` ×2 — `.github/workflows/publish-preview.yml:38`, `release.yml:102` | **FP** | `echo "//firewall.depthfirst.com/npm/:_authToken=${DF_FIREWALL_TOKEN}"` writes a GitHub Actions secret into `~/.npmrc`; the regex `_authToken\s*=\s*\S{20,}` matches the 22-character `${DF_FIREWALL_TOKEN}` expression. |
| oraios/serena | `secrets.db-connection-string` — `test/resources/repos/toml/test_repo/config.toml:19` | **FP** | TOML fixture with `postgresql://user:password@localhost:5432/mydb?`; the word `password` is not in the placeholder list, so the error stands. |
| tiangolo/typer | `hygiene.env-committed` — `.env` | **True, low risk** | `.env` really is tracked, but its content is `# Environment variables automatically read by VS Code…` + `TERMINAL_WIDTH=3000`. No credential; still costs 1 error and pulls the grade to C (70). |
| sooperset/mcp-atlassian | `secrets.generic-assignment` ×85 — `tests/**` | **FP / noise** | Sampled lines: `access_token="expired-access-token"`, `client_secret="test-client-secret"`, `client_id="test-client-id"`. Warning-level rule, so the placeholder downgrade never applies. |
| fastify/fastify | `secrets.generic-assignment` ×4 — `test/schema-serialization.test.js:1233,1269,1305,1378` | **FP / noise** | `reply.send({ public: 'ok', secret: 'SHOULD_BE_STRIPPED' })` — test placeholders. |
| honojs/hono | `secrets.generic-assignment` — `src/middleware/jwt/jwt.ts:43` | **FP** | A JSDoc usage example (`*     secret: …`) inside a comment. |
| stripe/agent-toolkit | `skills.missing-reference` ×2 — `skills/stripe-apps/SKILL.md`, `skills/stripe-bfcm-dashboard/SKILL.md` | **FP** | Both mention the prose glob "the `` `references/*.md` `` files are bundled with this skill"; both `references/` dirs exist (12 and 3 `.md` files). The resolver does not expand globs. |
| vercel-labs/agent-skills | `skills.missing-reference` ×2 — `skills/react-view-transitions/SKILL.md` | **FP** | Markdown links `references/patterns.md#layout-displacement-morph` and `references/css-recipes.md#reduced-motion`. Both files exist and both headings exist (`patterns.md:168` `## Layout Displacement Morph`, `css-recipes.md:301` `## Reduced Motion`). The `#fragment` is kept in the path being tested. |
| lycheeverse/lychee | `docs.license` — "No LICENSE file found" | **FP** | Root has `LICENSE-APACHE` and `LICENSE-MIT`; the rule accepts only `LICENSE`, `LICENSE.<word>`, `LICENCE`, `COPYING` — hyphenated names miss. |
| sindresorhus/type-fest | `docs.license` — "No LICENSE file found" | **FP** | Repo ships lowercase `license-mit` and `license-cc0`. |
| vercel-labs/agent-skills | `docs.license` — "No LICENSE file found" | **True positive** | No license file and no `license` field in `package.json`. |
| exa-labs/exa-mcp-server | `mcp.missing-env-example` | **FP** | Repo ships `env.example` (no leading dot) containing `EXA_API_KEY=`; the check only accepts `.env.example` / `.env.sample` / `.env.template`. |
| exa-labs/exa-mcp-server | `mcp.config-committed` — `mcp.json` | **Noise** | The committed `mcp.json` points at `https://mcp.exa.ai/mcp` with no token and no local path; the warning text is generic. |
| microsoft/playwright-mcp, nickclyde/duckduckgo-mcp-server | `mcp.missing-env-example` | **Noise** | No env example exists, but neither server needs an API token, so there is nothing to document. (`cloudflare/workers-mcp` also has none and is the one case where the advice plausibly applies.) |
| lycheeverse/lychee | `gitignore.stack-pattern` ×3 — python: `__pycache__`, `.env`, `.venv` | **Noise** | Rust workspace; the `python` stack comes from a `pyproject.toml` kept for tooling config. |
| pre-commit/pre-commit | `gitignore.stack-pattern` — python: `__pycache__` | **Borderline** | `.gitignore` has `*.py[co]`, which already ignores the compiled files; the check is a literal pattern-presence test, not a coverage evaluation. |
| oclif/oclif, lycheeverse/lychee, BurntSushi/ripgrep, charmbracelet/bubbletea | `workflows.unpinned-action` (44 findings), `workflows.missing-permissions` | **True** | e.g. `salesforcecli/github-workflows/.github/workflows/test.yml@main`, `dtolnay/rust-toolchain@stable`, `charmbracelet/meta/.github/workflows/build.yml@main`; real supply-chain/least-privilege gaps. |

**Review tally.** Every one of the 23 error-level findings was opened at the referenced file/line (for repeated hits from one fixture directory or one helper I opened a representative line plus the surrounding file and checked the pattern holds for the others): **22 of 23 are false positives**, the exception being `tiangolo/typer`'s tracked `.env`, which is real but harmless. On the warning side, all 4 `skills.missing-reference`, 2 of 3 `docs.license`, 3 of 4 `mcp.missing-env-example`, all 12 `secrets.generic-assignment` lines I sampled across the 7 repos that produced them, and 4 sampled `gitignore.stack-pattern` findings were false positives or noise; the workflow rules (`workflows.unpinned-action`, `workflows.missing-permissions`) held up on every spot-check.

**How the scanner downgrades placeholders (and why it often didn't).** `src/checks/secrets.mjs:27` is the entire mechanism:

```js
let severity = pattern.severity;
if (severity === 'error' && PLACEHOLDER_RE.test(line)) severity = 'info';
```

with `PLACEHOLDER_RE = /(your[_\-\s]|xxx+|placeholder|example|dummy|sample|fake|changeme|change-me|redacted|test[_-]?key|mock|faker)/i` (`src/rules/secret-patterns.mjs:107`). What that means in practice, as seen in this run:

1. **One-way and error-only.** `secrets.generic-assignment` is declared at `warning`, so its 101 hits can never be downgraded — even when the line reads `client_secret="test-client-secret"`.
2. **Line text only, no path awareness.** The placeholder test never looks at the path, so `tests/`, `test/`, `fixtures/`, `examples/` get no special treatment. Conversely, the word `example` anywhere on a line (even in a comment) silently demotes an error to info.
3. **Word-list gaps.** `password` is not in the list, so `postgresql://user:password@localhost:5432/mydb` (`oraios/serena`) stays an error; `SHOULD_BE_STRIPPED` (`fastify`) is absent too, though that rule is warning-level anyway.
4. **Interpolation is invisible.** `${VAR}` inside an `_authToken=` assignment counts as a credential (`_authToken\s*=\s*\S{20,}` matched both `${registry.authToken}` and `${DF_FIREWALL_TOKEN}`).
5. **File-name rules have no content check at all.** `hygiene.private-key-committed` fires on `\.(pem|key|p12|pfx|jks|keystore)$`, `id_rsa`, `id_ed25519`, `.netrc` — that is why a PGP *public* key (`oclif`'s `test/release.key`) and public certificates (`*.pem`) are reported as "looks like a private key or credential store".
6. **Opt-outs exist but were not used:** `rra-ignore` on the line or the line above it, or `rra-ignore-file` in the first five lines of a file. The tarballs here were unmodified, so no repo was suppressing anything.

**Grade impact.** Of the 11 F grades, 7 (`psf/requests`, `encode/httpx`, `sindresorhus/got`, `supabase/mcp`, `microsoft/playwright-mcp`, `honojs/hono`, `changesets/changesets`) contain **no error-level finding other than the ones judged false positives above**; an eighth, `sooperset/mcp-atlassian` (0 errors, 88 warnings), is 85/88 placeholder noise. `oclif/oclif` is mixed — its only error is the mislabelled PGP public key, but it also carries 24 legitimate workflow/gitignore warnings. `lycheeverse/lychee` (0 errors, 21 warnings) mixes 4 false-positive/noise items with 17 real workflow findings, and `charmbracelet/bubbletea` (11 warnings) is the one F grade I'd call entirely fair. The same effect shows up in the middles: `oraios/serena` is C (70) because of one TOML fixture, `tiangolo/typer` is C (70) because of a `.env` holding a terminal-width setting.

**Limits of this review.** It is one reader's pass, not a second tool: I verified that files exist and read the referenced lines, but I did not prove that any flagged key is dead or live, and I trusted the tool's reported line numbers. Judge severities are the tool's own and were not re-scored here. Finally, the sample is 35 hand-picked, mostly high-star, mostly English-language repositories capped at 20 MB — treat the percentages as a description of this run, not of GitHub.

## Reproduce

From a clone of this repository (needs `git`, `curl`, `tar`, `awk` and Node ≥ 18; tested 2026-12-17 with Node 22.23.5). One repository, end to end:

```sh
git clone -q https://github.com/Abderraouf-yt/repo-readiness-auditor.git && cd repo-readiness-auditor && \
r=chalk/chalk && d=${r%%/*}__${r##*/} && \
b=$(git ls-remote --symref https://github.com/$r.git HEAD | awk '/^ref:/{sub("refs/heads/","",$2);print $2}') && \
mkdir -p /tmp/rra-demo/$d && curl -sSL --fail https://codeload.github.com/$r/tar.gz/refs/heads/$b \
  | tar -xz -C /tmp/rra-demo/$d --strip-components=1 && \
node bin/rra.mjs /tmp/rra-demo/$d --format json --fail-on never
```

That prints `"score": 90, "grade": "A", "counts": {"error": 0, "warning": 2, "info": 5}` for `chalk/chalk` — the same numbers as the table above.

The whole 35-repo sample in one loop (writes untracked `repos/` and `out/` inside the clone; add `-H "Authorization: Bearer $TOKEN"` to the API calls only if you hit anonymous rate limits — the tarball endpoint above needs no auth):

```sh
git clone -q https://github.com/Abderraouf-yt/repo-readiness-auditor.git && cd repo-readiness-auditor && mkdir -p repos out && for r in vercel-labs/agent-skills microsoft/markitdown microsoft/playwright-mcp oraios/serena stripe/agent-toolkit jina-ai/reader modelcontextprotocol/quickstart-resources sooperset/mcp-atlassian supabase/mcp exa-labs/exa-mcp-server nickclyde/duckduckgo-mcp-server cloudflare/workers-mcp BurntSushi/ripgrep junegunn/fzf lycheeverse/lychee pre-commit/pre-commit semantic-release/semantic-release changesets/changesets oclif/oclif sindresorhus/execa tj/commander.js yargs/yargs lint-staged/lint-staged honojs/hono expressjs/express fastify/fastify sindresorhus/got chalk/chalk node-fetch/node-fetch koajs/koa sindresorhus/type-fest psf/requests encode/httpx tiangolo/typer charmbracelet/bubbletea; do d=${r%%/*}__${r##*/}; b=$(git ls-remote --symref https://github.com/$r.git HEAD | awk '/^ref:/{sub("refs/heads/","",$2);print $2}'); mkdir -p repos/$d && curl -sSL --fail https://codeload.github.com/$r/tar.gz/refs/heads/$b | tar -xz -C repos/$d --strip-components=1 && node bin/rra.mjs repos/$d --format json --fail-on never > out/$d.json; done
```

To reproduce the ★ column, `GET https://api.github.com/repos/{owner}/{repo}` and read `stargazers_count`, `default_branch` and `size` (kilobytes); repositories over 20 000 KB were excluded from the sample. Stars change over time — the numbers in the table are a 2026-12-17 snapshot.

## Follow-up — v2.0.1 false-positive fixes (re-scan, same 35 repositories)

The v2.0.0 run above was used as a feedback loop. The false positives it identified were fixed in v2.0.1 and the same 35 cached trees were re-scanned with the same command (`node bin/rra.mjs <dir> --format json --fail-on never`):

| Metric | v2.0.0 | v2.0.1 |
| --- | ---: | ---: |
| Error-level findings | 23 | **0** |
| Warning-level findings | 216 | 123 |
| Info-level findings | 153 | 145 |
| Grade A | 14 | 21 |
| Grade B | 5 | 6 |
| Grade C | 4 | 4 |
| Grade D | 1 | 1 |
| Grade F | 11 | 3 |

The 3 remaining F grades (`charmbracelet/bubbletea`, `lycheeverse/lychee`, `oclif/oclif`) and the 1 D (`BurntSushi/ripgrep`) are driven by real workflow warnings — missing `permissions:` blocks and actions pinned to moving refs (`@main`, `@stable`).

Fixes applied in v2.0.1 (see the CHANGELOG): placeholder downgrade now applies to all severities and to test/fixture paths and `*.test.*` files; `hygiene.private-key-committed` reads the file and treats public certificates / PGP public keys as info; harmless `.env` files become warnings; `_authToken=${VAR}` interpolation is ignored; `skills.missing-reference` strips `#anchors` and handles globs; `LICENSE-*` variants and `env.example` are accepted; `docs.community` is one combined info finding.
