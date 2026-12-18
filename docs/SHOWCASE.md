# Showcase — a live scan of small GitHub Trending repositories

**Run date:** 2026-12-18 · **Tool:** repo-readiness-auditor v2.0.2 · **Source:** GitHub Trending (weekly), small repos only (≤ ~75 MB)

Nothing here is a fixture: each repo was pulled from its default branch tarball on 2026-12-18 and scanned unmodified.

```bash
curl -sL https://codeload.github.com/forcedotcom/sf-skills/tar.gz/refs/heads/main \
  | tar xz -C /tmp/sf-skills --strip-components=1
node bin/rra.mjs /tmp/sf-skills
```

## Results

| Repository | ★ | Grade | ✖ | ⚠ | ℹ | What it caught |
|---|---:|---:|---:|---:|---:|---|
| [forcedotcom/sf-skills](https://github.com/forcedotcom/sf-skills) | 1,760 | **F** 0/100 | 0 | 24 | 4 | 7 SKILL.md >500 lines · 14 references to missing files · 2 workflows without `permissions:` · 1 action pinned to `@main` |
| [MiniMax-AI/minimax-code](https://github.com/MiniMax-AI/minimax-code) | 3,771 | **F** 55/100 | 0 | 9 | 79 | MCP server without `.env.example` · `.gitignore` missing `bin`/`obj` · secret-looking test constants (see FP note) |
| [mksglu/context-mode](https://github.com/mksglu/context-mode) | 42,165 | **B** 85/100 | 0 | 3 | 4 | MCP server without `.env.example` · workflow without `permissions:` · `.gitignore` missing `.env` |
| [KKKKhazix/khazix-skills](https://github.com/KKKKhazix/khazix-skills) | 24,131 | **A** 95/100 | 0 | 1 | 1 | missing `.gitignore` |
| [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | 215,485 | **A** 100/100 | 0 | 0 | 1 | clean |

## What the trending scan shows

- **Even an official vendor skill registry ships spec violations.** `forcedotcom/sf-skills` (Salesforce's curated agent-skills repo) has seven `SKILL.md` files over the 500-line context budget, references to missing files (`references/voice-latency-heuristics.md`, `scripts/org-setup.mjs`, …), two workflows without `permissions:`, and `salesforcecli/github-workflows/.../validatePR.yml@main` pinned to a moving branch.
- **"MCP server without `.env.example`" is the most common AI-era gap**: 2 of the 5 repos hit it.
- **A clean scan is possible** — `DietrichGebert/ponytail` (215k ★) scored A 100/100 with zero warnings.

## False positives in this run (honest note)

The `MiniMax-AI/minimax-code` warnings are mostly non-issues and are *warnings*, not errors:

- `sk-SYNTHETIC…` test constants in `packages/harness/test/helpers/` (the word `synthetic` is not in the placeholder list)
- a gitleaks regex definition in `.gitleaks.toml`
- an `AUTH_METHOD_ID_API_KEY` string constant in `packages/tui/src/acp/agent.ts`

Each is suppressible with `rra-ignore` on the line. The Salesforce findings were verified one by one (line counts, missing files, workflow YAML) and are real.
