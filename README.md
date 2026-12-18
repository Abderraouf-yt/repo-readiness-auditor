# Repo Readiness Auditor

[![CI](https://github.com/Abderraouf-yt/repo-readiness-auditor/actions/workflows/ci.yml/badge.svg)](https://github.com/Abderraouf-yt/repo-readiness-auditor/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/repo-readiness-auditor.svg)](https://www.npmjs.com/package/repo-readiness-auditor)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](package.json)

**The deterministic readiness audit for AI-era repositories.**
Zero-dependency CLI + GitHub Action + agent skill. It catches leaked secrets, unsafe
GitHub Actions, broken `.gitignore` coverage — and the files nobody else linters:
`AGENTS.md`, MCP server configs, and AI-skill repos.

```bash
npx repo-readiness-auditor .
```

> Not on npm yet? Run it straight from GitHub:
> ```bash
> npx github:Abderraouf-yt/repo-readiness-auditor .
> ```

```text
🛡  Repo Readiness Audit — my-app
   Grade B · 82/100 · ✖ 0 error(s) · ⚠ 3 warning(s) · ℹ 2 note(s)
   Stacks: node, docker

WARNINGS (3)
  ⚠ [workflows.missing-permissions] Workflow has no explicit permissions: .github/workflows/ci.yml
      fix: Add a top-level `permissions: contents: read` and grant extra scopes per job only.
  …
```

## What it checks

| Check | Finds |
|---|---|
| `secrets` | 14 high-signal patterns (AWS, GitHub, Google, Stripe, OpenAI, Anthropic, Slack, DB DSN, private keys). Values masked in the report. |
| `docs` | README / LICENSE / .gitignore, plus optional community files |
| `hygiene` | committed `.env`, keys, `credentials.json`, `node_modules/`, `.pyc` |
| `gitignore` | stack-aware coverage (node, python, next, rust, java, dotnet, php, dart) |
| `workflows` | missing `permissions:`, `write-all`, `pull_request_target` + checkout, unpinned actions |
| `agent` | `AGENTS.md` / `CLAUDE.md` over 300 lines, committed local AI configs (`.mcp.json`, `.claude/*.local.md`, `skills-lock.json`) |
| `skills` | SKILL.md frontmatter (name, description ≤1024), >500 lines, missing referenced files, skill dirs without SKILL.md |
| `mcp` | MCP servers without `.env.example`, committed MCP client configs |

Grades: **A** ≥90 · **B** ≥80 · **C** ≥70 · **D** ≥60 · **F** <60 (error −25, warning −5).

## CLI

```bash
npx repo-readiness-auditor [target] [options]

  -f, --format <pretty|json|markdown>   output format (default: pretty)
  -o, --output <file>                   write the formatted report to a file
      --json-output <file>              write the machine-readable JSON report here
      --fail-on <error|warning|never>   exit 1 threshold (default: error)
      --only <checks>                   only run these checks (comma separated)
      --ignore <ids>                    ignore findings by id prefix or check name
  -q, --quiet                           do not print the report to stdout
  -h, --help / -v, --version
```

**Exit codes:** `0` clean · `1` findings at/above threshold · `2` usage error.

**False positive?** add `rra-ignore` to the line (or `rra-ignore-file` at the top of the file), or use `--ignore <id>`.

## GitHub Action

Posts (or updates) one PR comment, writes the report to the job summary, and fails the
step when findings reach `fail-on`:

```yaml
name: Repo Readiness
on: [pull_request]
permissions:
  contents: read
  pull-requests: write
jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: Abderraouf-yt/repo-readiness-auditor@v2
        with:
          fail-on: error        # error | warning | never
          comment: 'true'       # upsert the PR comment
```

Outputs: `exit_code`, `score`, `grade`.

## Use as an agent skill

```bash
npx skills add Abderraouf-yt/repo-readiness-auditor
```

`SKILL.md` is the agent-facing entrypoint — it tells the agent to **run the CLI** instead of
eyeballing files. The skill bundles the CLI (`bin/` + `src/`), so it works even before the npm
package is published. You can also copy this repo into your agent's skills folder (e.g.
`.agents/skills/repo-readiness-auditor`); the host only needs `node`.

Deep context lives in `references/` and is loaded on demand: `secret-patterns.md`,
`gitignore-patterns.md`, `project-structures.md`, `mcp-standards.md`, `skill-standards.md`,
`remediation-guide.md`, `templates/`.

## Evidence

We ran v2.0.0 across 35 real public repositories (then re-ran the v2.0.1 false-positive fixes) and published the catch table, with an
honest false-positive review: **[docs/EVIDENCE.md](docs/EVIDENCE.md)**. Live results on small GitHub Trending repos: **[docs/SHOWCASE.md](docs/SHOWCASE.md)**.

## Development

```bash
node --test tests/*.test.mjs     # 11 tests
node bin/rra.mjs .               # self-audit
npm pack --dry-run               # package contents
```

## License

MIT © Abderraouf Yacine Toumi — un produit Findiacs.
