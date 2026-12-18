# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.2] - 2026-12-18
### Fixed
- `frontmatter`: decode YAML escapes in double-quoted scalars before measuring the description length — escaped quotes (`\"`) inflated the count and produced false `skills.description-too-long` errors (seen on `forcedotcom/sf-skills`).

### Added
- `tests/regressions.test.mjs` — 9 regression tests locking the v2.0.1 false-positive fixes: `LICENSE-APACHE`/`license-mit`, `env.example`, `#anchor` + glob references, `_authToken=${VAR}`, PGP public key / public certificate, `*.test.ts` downgrade, harmless `.env`, quoted-description escapes.
- `docs/SHOWCASE.md` — live scan of 5 small GitHub Trending repos (18.8k–215k ★).

## [2.0.1] - 2026-12-17
### Fixed — false positives found by the v2.0.0 evidence run (`docs/EVIDENCE.md`)
- `secrets`: placeholder downgrade now applies to all severities; findings inside test/fixture paths and `*.test.*` files are downgraded one level; `PLACEHOLDER_RE` adds `password`, `passwd`, `should_be`.
- `secrets.npm-token`: no longer matches `${VAR}` interpolation.
- `hygiene.private-key-committed`: reads file content — public certificates / PGP public keys → info, test fixtures → warning.
- `hygiene.env-committed`: `.env` without credential-looking keys → warning instead of error.
- `skills.missing-reference`: strips `#anchors` and accepts glob references (`references/*.md`).
- `docs.license`: accepts `LICENSE-APACHE`, `license-mit`, `COPYING.*`, `UNLICENSE`.
- `mcp.missing-env-example`: accepts `env.example` (no leading dot).
- `docs.community`: one combined info finding instead of 1–7 per repo.
- 35-repo re-scan: errors 23 → 0, warnings 216 → 123, A grades 14 → 21, F grades 11 → 3 (all remaining are real workflow findings).

## [2.0.0] - 2026-12-17
### Added
- **Deterministic CLI** (`npx repo-readiness-auditor`, zero dependencies, Node ≥18) with 8 checks: `docs`, `hygiene`, `secrets`, `gitignore`, `workflows`, `agent`, `skills`, `mcp`.
- Output formats: pretty console, Markdown, JSON (`--format`, `--output`, `--json-output`); exit codes `0`/`1`/`2` via `--fail-on error|warning|never`; `--only` / `--ignore`.
- `rra-ignore` / `rra-ignore-file` inline suppression for false positives.
- **Composite GitHub Action** (`action.yml`): PR comment upsert (marker-based), job summary, outputs `exit_code`, `score`, `grade`.
- 11-test `node:test` suite + `ci.yml` (tests + action self-test).
- `docs/EVIDENCE.md` — scan across 30+ public repos with false-positive review.

### Changed
- **SKILL.md cut from 485 to 86 lines** — it now tells the agent to run the CLI instead of eyeballing files; deep context stays in `references/`.
- README rewritten around CLI, Action and skill usage.

## [1.2.0] - 2026-12-17
### Added
- **Step 10: CI/CD & Security Operations Audit** — checks GitHub Actions permissions, flags `pull_request_target` + `actions/checkout` risk, and verifies Dependabot/Renovate presence.
- **Step 11: Auto-Remediation (Fix-It Mode)** — scaffolds missing files from `references/templates/` and `scripts/setup-pre-commit.sh`.
- Repository grade (A–F) and "Remediation & Prevention" section in the audit output.
- `references/remediation-guide.md` and `references/mcp-standards.md`.

### Fixed
- Step 11 numbering and ordering.
- Remote tool mapping now covers Steps 8 and 10.
- OIDC workflow template action versions bumped (`actions/checkout@v7`, `aws-actions/configure-aws-credentials@v6`, `google-github-actions/auth@v3`).
- Replaced the reference to the non-existent `github-publish` workflow with plain push/PR handoff guidance.
- Linked the ETH Zurich AGENTS.md research (arXiv:2602.11988).
- README: step count 9 → 11, added the new audit features, removed a stale unrelated badge.

## [1.1.0] - 2026-03-01
### Added
- **Step 9: MCP Server Standards Audit (Conditional)** — Detects Model Context Protocol servers and audits them against 2026 best practices.
- New reference file `references/mcp-standards.md` with transport security, modularity, containerization, and SDK conformance testing standards.
- MCP Server detection via `@modelcontextprotocol/sdk` (Node.js) and `mcp` (Python) in Step 1 tech stack table.
- `🔌 MCP Server Compliance` section added to the audit output template.
- MCP-specific `.gitignore` patterns added to `references/gitignore-patterns.md`.
- MCP remote detection queries added to Remote Audit Mode.
- Ideal MCP server project tree added to `references/mcp-standards.md`.

## [1.0.1] - 2026-02-28
### Added
- `CONTRIBUTING.md` to guide community contributions.
- `CODE_OF_CONDUCT.md` to establish community standards.
- `CHANGELOG.md` to track version history.
- `README.md`, `LICENSE`, and `.gitignore`
- Gemini CLI native `extensions install` instructions to the README.

### Fixed
- Fixed truncated YAML frontmatter trigger phrase that caused validation warnings.
- Added missing reference files (`gitignore-patterns.md`, `project-structures.md`, `secret-patterns.md`) to the public repository to fix automated Vercel Codex Bot audits.

## [1.0.0] - 2026-02-28
### Added
- Initial release of the Repo Readiness Auditor skill.
- Support for 15+ tech stacks and framework detection.
- Deep regex scanning for hardcoded secrets and credentials.
- Remote Github auditing mode powered by `github-mcp-server`.
- Comprehensive reference documents for `.gitignore` patterns, secret definitions, and ideal project structures.
