# AGENTS.md — Repo Readiness Auditor

Guidance for coding agents working on this repository.

## Layout

| Path | Role |
|---|---|
| `bin/rra.mjs` | CLI entrypoint (`npx repo-readiness-auditor`) |
| `src/checks/*.mjs` | One module per check: `docs`, `hygiene`, `secrets`, `gitignore`, `workflows`, `agent`, `skills`, `mcp` |
| `src/rules/secret-patterns.mjs` | Secret regexes |
| `src/detect.mjs` | Stack / MCP / skill detection |
| `src/report.mjs` | Pretty, Markdown and JSON renderers |
| `src/scoring.mjs` | Grade + exit code |
| `tests/` | `node:test` suite |
| `SKILL.md` | Agent-facing skill (short — it tells the agent to run the CLI) |
| `references/` | Deep docs loaded on demand |

## Commands

```bash
node --test tests/*.test.mjs   # tests (13)
node bin/rra.mjs .              # self-audit
npm pack --dry-run              # package contents
```

## Rules

1. **GitHub Flow**: never commit to `main` — use `feat/*`, `fix/*`, `docs/*` branches and a PR.
2. **Conventional Commits** for every commit (`feat:`, `fix:`, `docs:`, `test:` …).
3. Adding a secret pattern → `src/rules/secret-patterns.mjs` + a test.
4. Adding a stack → `src/detect.mjs`, `src/checks/gitignore.mjs`, `references/project-structures.md`.
5. Keep `SKILL.md` short (≤150 lines): detail goes to `references/`.
6. Run the tests and the self-audit before opening a PR.
