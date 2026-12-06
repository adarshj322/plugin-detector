# plugin-detector

**Find the few tools genuinely worth installing for your workflow — on your machine, with the evidence, and never without your approval.**

`plugin-detector` is a local-first discovery and decision engine for agent-harness
artifacts: skills, plugins, MCP servers, hooks, commands, agents, and a curated
set of host CLIs. It inventories what you already have in OpenCode, Claude Code,
Codex, and Cursor, compares candidates against your declared use case, and
returns a short, explained recommendation set instead of a star-count dump.

> **Status: 0.1.0 alpha.** The CLI, adapters, consent gate, and recommendation
> benchmark are implemented and tested. The bundled registry snapshot was
> refreshed and reviewed on **2026-12-06** (171 evidence-backed candidates from
> live public sources, including **17 verified official publisher skills**), but
> it remains a seed for v1.0: most candidates are community/unverified, license
> and maintenance coverage are partial, and some profiles still return
> `no-good-candidates`. See
> [Registry snapshot status](#registry-snapshot-status),
> [the review record](docs/registry-review-2026-12-06.md), and
> [CHANGELOG.md](CHANGELOG.md#unresolved-v10-gates).

- Node.js **>= 22**
- License: **MIT**
- No hosted service, account, telemetry backend, or LLM call in the CLI.

## Quick start

```bash
# What is installed on this machine?
npx plugin-detector inventory

# What should I add for a workflow?
npx plugin-detector recommend --use-case software-development --signal tsconfig

# Include upstream version evidence for installed artifacts.
# This is the only recommend path that uses the network.
npx plugin-detector recommend --use-case software-development --check-updates

# Custom workflow not covered by a built-in profile?
npx plugin-detector profiles list
npx plugin-detector profiles init my-workflow.yaml
npx plugin-detector profiles validate my-workflow.yaml
npx plugin-detector recommend --profile my-workflow.yaml --signal project-readme

# Why did a candidate receive that verdict?
npx plugin-detector explain CANDIDATE_ID

# Produce an install plan for a candidate you accepted (no writes)
npx plugin-detector plan --candidate CANDIDATE_ID --harness opencode --out plan.json

# Approve that exact plan. It prints a single-use token once; copy it.
npx plugin-detector approve --candidate CANDIDATE_ID --plan-file plan.json
# Then install with the token the approve step printed.
npx plugin-detector install --plan-file plan.json --candidate CANDIDATE_ID \
  --harness opencode --approval-token TOKEN_FROM_APPROVE

# Undo an applied plan: restores every backed-up preimage
npx plugin-detector rollback --plan-file plan.json

# Optional: install the CLI globally
npm install --global plugin-detector
```

`recommend` emits at most five non-risky candidates and a set-level verdict:
`required`, `useful-optional`, `redundant`, or `no-good-candidates`. `risky`
is a per-candidate verdict; risky candidates are shown as such by `explain` and
are excluded from the returned top set. Every recommendation carries its
evidence pointers, confidence, score, overlap, compatibility, pinned ref,
license, and reasoning. Risk, audit status, and maintenance are candidate
fields (shown by `explain`), not top-level recommendation fields. A
`no-good-candidates` answer is a valid, expected result.

`profiles list` shows the built-in use cases. For anything else, `profiles init`
scaffolds a custom profile; edit its canonical capabilities and signals, then
pass the file to `recommend --profile <file>` or `registry refresh --profile
<file>`. A custom profile uses its own `id` and `requiredThreshold`, wins over a
built-in profile with the same id, and never changes trust or install policy.
See [docs/profile-schema.md](docs/profile-schema.md#custom-profiles).

The bundled snapshot is still a seed/placeholder, so a fresh install can
legitimately return `no-good-candidates` until a reviewed refresh is committed
(see [Registry snapshot status](#registry-snapshot-status)).

### Four-harness support

| Harness | Detection & inventory | Automatic install (v0.1) | Notes |
| --- | --- | --- | --- |
| **OpenCode** | Yes | Verified candidates only; tested writer | Skills via the documented skills CLI; plugins/MCP through a JSON config merge. A JSONC config is recipe-only so comments are never destroyed. |
| **Claude Code** | Yes | Skills/project MCP only; tested writer | Skills and project MCP servers. Plugins are **recipe-only**: Claude's marketplace flow is required, and writing `enabledPlugins` alone does not install a plugin. |
| **Codex** | Yes | **Recipe-only** — no automatic writes | Full research/inventory; `applyPlan` refuses until live verification flips `installVerified`. |
| **Cursor** | Yes | **Recipe-only** — no automatic writes | Full research/inventory; MCP is the documented path, while skills/rules/commands are experimental; `applyPlan` refuses. |

Lifecycle (`keep` / `upgrade` / `replace` / `review`) works for every detected
harness's inventory. External CLIs are host-wide and not attributed to one
harness. All lifecycle plans are print-only in v0.1; only the consent-gated
`install` path writes.

"Tested writer" means the mutation path is covered by fixture and rollback tests,
not that every upstream harness release is permanently verified. Upstream formats
drift; see [docs/adapters.md](docs/adapters.md) for the exact artifact support,
config paths, and verification status.

The same quick start works for each harness because detection is automatic. You
can pin it explicitly:

```bash
npx plugin-detector recommend --use-case research-writing --harness claude-code
npx plugin-detector recommend --use-case devops-infrastructure --harness codex
npx plugin-detector recommend --use-case design-frontend --harness cursor
```

## Safety model: read first, install only on explicit consent

- `inventory`, `recommend`, `explain`, `plan`, `registry review`,
  `profiles list`, and `profiles validate` are **read-only** by default. They
  never write harness config or install anything. `recommend` lifecycle
  `upgrade`/`replace` recipes are printed, never executed. `plan --out <file>`
  writes only the plan file you explicitly request; `registry review --out
  <file>` writes only the review report.
- The commands that write are `profiles init` (the starter profile file you
  requested), `registry refresh` (cache/snapshot update), `registry review
  --out` (explicit report file), `approve` (the one-shot token store), a
  consented `install`, and `rollback` (restores the exact preimages a plan
  recorded). `install` refuses unless the
  plan re-derives exactly from the registry snapshot, the candidate's artifact
  was actually probed, and a valid one-shot token or interactive TTY
  confirmation is present.
- `approve` prints the token **once** so it can be handed to `install`. The token
  is candidate-scoped and bound to the `sha256` of the **complete** plan
  (candidate, harness, operations, backup refs, and rollback operations),
  single-use, and short-lived (default 10 minutes, maximum 30).
- **Unverified candidates never auto-install.** `plan` prints a manual recipe
  with the exact commands, files, permissions, side effects, and rollback steps
  instead of a write plan. The plan/consent surface prints the source, canonical
  URL, artifact type, pinned ref, license, trust evidence, permission and
  environment-variable names, and expected side effects; metadata the registry
  does not collect is printed as explicit `unknown`.
- Secrets are represented by environment-variable **name only**. Values are never
  read, written, or logged.
- Every managed write backs up the preimage, validates after writing, and restores
  on failure. Rollback instructions ship with the plan.
- The CLI never executes candidate code, never calls an LLM, and sends no
  telemetry. Discovery network access happens only on explicit `registry
  refresh` or `--check-updates`; an approved install may invoke the harness's
  own installer, which can fetch the artifact from its source.

Read the full [security model](docs/security-model.md) and the
[disclosure policy](SECURITY.md).

## What a recommendation looks like

The CLI separates deterministic `facts`, editorial `estimates`, and untrusted
candidate copy. This is an illustrative shape, not captured output from a real
snapshot:

```text
facts:
  use-case: video-editing (profile-status: match)
  verdict: required
  demo-candidate [required] score=78.4 overlap=1 confidence=high license=MIT pinned=v1.2.3 evidence=https://example.com/source-with-a-pinned-version
estimates:
  demo-candidate: relevance 0.9 · value 0.8 · immediacy 1 · compatibility 1 · overlap 1 · setupCost 0.2 · risk 0.05 → score 78.4; verdict required: fills a profile-domain gap with acceptable risk
```

Scores are **editorial estimates**, not calibrated probabilities. The component
breakdown is printed verbatim so you can disagree with it. Candidate descriptions
are treated as untrusted data and are hidden behind `explain --show-untrusted`.
Adapter compatibility is a real 0–1 factor in the score and zero compatibility
is a hard gate, so an artifact the selected harness cannot install can never be
`required`.

`recommend --json`, `explain --json`, `plan --json`, `inventory --json`,
`approve --json`, and `install --json` emit Zod-validated structures for the
invoking agent. The JSON shape is not yet versioned, so treat it as an unstable
0.x contract.

## Installed lifecycle: keep, upgrade, replace, review

`recommend` also reports a separate `lifecycle` section for what is already
installed. It inventories every artifact kind the detected harnesses expose
(skills, plugins, MCP servers, hooks, commands, agents) plus the curated
host-wide external CLIs (`git`, `gh`, `docker`, `kubectl`, `rg`, `jq`,
`playwright`, `ffmpeg`, `node`, `npm`, `python3`, `uv`). Lifecycle rows never
replace the top recommendation set; they answer a different question: should
this installed artifact stay, update, or give way?

Each row has one action:

- `keep` — no better candidate; unknown or current version; or a candidate
  that adds no capability or would drop one.
- `upgrade` — the same artifact identity has a newer comparable version.
- `replace` — a same-kind candidate is a superset with acceptable evidence, and
  the installed artifact's freshness is proven `outdated`.
- `review` — reserved for a locally modified artifact once a recorded baseline
  exists; manual review before any change.

**Upgrade/replace is narrower than inventory in v1.0.** Inventory covers every
kind; actionable lifecycle needs installed identity and version evidence.

| Artifact kind | Upgrade / replace in v1.0 |
| --- | --- |
| Config-declared plugins with a source and installed version | Yes: same identity with a newer version upgrades; a same-kind superset replaces only when freshness is proven `outdated`. |
| Skills with `metadata.homepage` and `version` | Yes for resolver-backed sources; remove/add pass `-a <harness>` so other harnesses are untouched (`update` has no agent flag). |
| Skills without homepage/version | Inventory-only; stays `keep`. |
| MCP servers | Inventory-only unless a source/version can be established; `sourceRef` is best-effort from `npx <package>` / `npm exec <package>` commands, and installed versions are usually unknown. |
| Agents | Inventory-only unless version metadata exists; agent candidates now parse, but installed agents usually have no version. |
| External CLIs | Inventory-only; always `keep` because no candidate artifact kind is `cli`. |

A newer alternative is never enough by itself. Replacement requires the same
artifact kind, at least one capability the installed artifact lacks and no
installed-only capability lost, a candidate that clears the profile threshold,
and installed freshness proven `outdated`. If the installed version is unknown,
the row stays `keep`; if it is current, churn is not recommended.

`upgrade` and `replace` rows carry a **print-only recipe**: an explicit backup
step naming the config file or installed directory, the documented commands or
config edits, an explicit rollback step naming the same target, and the approval
reminder. CLI-managed updates may also mutate package-manager caches outside
that target; the printed backup names the config or skill directory to restore.
`keep` and `review` rows carry no recipe. Nothing in the lifecycle path writes
files, removes anything, executes a recipe, or consumes an approval token; the
existing `plan` → `approve` → `install` flow remains the only write path.

`review` is reserved. Detecting a local edit requires a recorded baseline, and
v1.0 does not populate one: adapters report `modified: unknown`. A locally
edited artifact is therefore never treated as modified by comparison alone and
is never automatically replaced; an explicit baseline is a future capability.

Version checks are opt-in. Without `--check-updates`, `recommend`, `inventory`,
and `explain` stay offline and report `updateStatus: unknown` rather than
guessing. With the flag, installed versions are compared with npm, PyPI, or
GitHub release/tag evidence where a source mapping exists; PATH-sourced CLIs
stay unknown for manual review. A failed or throttled lookup also stays
unknown, never "outdated".

Known limits: there is no automatic remove or upgrade; recipes are advisory
and may need adaptation for local layouts; lifecycle version/source fields are
best-effort (a missing manifest or config-only install yields `unknown`, never a
guess), and Codex/Cursor inventories may be partial; the curated external CLI
list is fixed; `recommend` probes that list on every run and has no
`--skip-external` flag in v0.1; and the lifecycle JSON shape is still a 0.x
contract.

## Manual install recipes

When automatic install is not safe or not supported, `plan` prints a recipe
instead of a write plan. `recommend` lifecycle rows for `upgrade` and `replace`
use the same print-only convention. These are illustrative shapes, not a
substitute for the plan's exact output:

```bash
# Codex (recipe-only in v0.1): a skill copied into the user skill root
cp -r SKILL_DIR ~/.agents/skills/CANDIDATE_ID
# rollback
rm -rf ~/.agents/skills/CANDIDATE_ID
```

```jsonc
// Cursor (recipe-only in v0.1): add one server to .cursor/mcp.json
{
  "mcpServers": {
    "CANDIDATE_ID": { "command": "SERVER_COMMAND", "env": { "TOKEN_ENV_NAME": "${TOKEN_ENV_NAME}" } }
  }
}
// rollback: remove the "CANDIDATE_ID" entry
```

Recipes name required environment variables but never embed their values. Check
the plan's `backupRefs` and `rollbackOperations` before applying anything manually.

## Install the harness skill

The deterministic CLI is deliberately small. The companion skill owns the
conversation: restating the use case, asking one clarifying question at a time,
presenting the short verdict set, and obtaining explicit approval before install.

The skill ships as `@plugin-detector/skill`. In 0.1.0 it is installed
manually (there is no self-installer):

```bash
git clone https://github.com/adarshj322/plugin-detector.git
# OpenCode
cp -r plugin-detector/packages/skill ~/.config/opencode/skills/plugin-detector
# Claude Code
cp -r plugin-detector/packages/skill ~/.claude/skills/plugin-detector
# Codex
cp -r plugin-detector/packages/skill ~/.agents/skills/plugin-detector
# Cursor (experimental)
cp -r plugin-detector/packages/skill .cursor/skills/plugin-detector
```

The skill requires the `plugin-detector` binary on `PATH` (or resolves it through
`npx`).

## Registry snapshot status

The repository ships a refreshed **seed snapshot** at
`packages/registry/data/registry-snapshot.json`: `schemaVersion: 1`,
`generatedAt: 2026-12-06T11:46:24.588Z`, **171 evidence-backed candidates**.
The unbounded refresh completed in about 65 minutes with sources running
concurrently and probe checkpointing enabled. All four sources were healthy;
171 candidates were probed, 390 listings were unprobed, and 449 were rejected
with recorded reasons. **17** official publisher skills are `verified`; the
other 154 candidates are community/unverified. License coverage is 76/171 and
maintenance evidence is 43/171, so this is progress toward v1.0 rather than a
release corpus. The detailed review is in
[`docs/registry-review-2026-12-06.md`](docs/registry-review-2026-12-06.md).

Mirror records from different listings are kept in the snapshot as source
evidence, but `recommend` and lifecycle candidate selection collapse them to one
record per artifact name and kind. `recommend` can still honestly return
`no-good-candidates` for a profile (currently data-analysis, research-writing,
and devops-infrastructure) rather than inventing output. Live refresh fetches
each listed artifact (SKILL.md /
plugin.json, or npm/PyPI metadata) before accepting it: only candidates with
real artifact evidence enter the snapshot. Sources are refreshed concurrently;
per-source rate limits still apply, and the manifest/snapshot are sorted so a
repeated run is deterministic. Completed probes are checkpointed locally, so a
rerun within 24 hours resumes instead of re-fetching them; `--no-resume` starts
fresh. Listing-only records and probe
failures stay visible in `registry-manifest.json` (`unprobed` and `rejected`)
and can never produce a write plan. A prior probed candidate is preserved when
a transient source failure (network/timeout/5xx) or a partial source query
prevents a fresh probe; a hard artifact rejection removes it instead of
silently surviving. Listing-supplied package names that the probed evidence
cannot confirm are dropped, so they can never become an install source.
The local manifest records intake refusals for the latest refresh run only.

To build a real snapshot:

```bash
npm run registry:refresh   # live public sources; writes the snapshot + local manifest
# Optional discovery boost: --use-case <id> appends that profile's signal terms
# to the skills.sh and GitHub search queries (capped; never evidence).
node packages/cli/dist/src/index.js registry review \
  --cache-dir packages/registry/data --json --out registry-review.json
# Review provenance, trust flags, license, pin, hash, snippets, source health,
# evidence age (preserved markers), and the unprobed/rejected intake entries.
# The report is evidence, not a certification.
# See docs/registry-review.md for the accept/reject criteria.
git diff -- packages/registry/data/registry-snapshot.json
git add packages/registry/data/registry-snapshot.json registry-review.json
git commit -m "data: pin reviewed registry snapshot"
```

**v1.0 gate:** no v1.0 artifact may ship until the refreshed snapshot has been
reviewed, explicitly approved, and committed with its `generatedAt` timestamp.
The release workflow fails `v1.*` tags when the snapshot is empty, still carries
the seed timestamp, or has provenance that does not cover every candidate.

A refresh isolates per-source failures and exits 0 when at least one source
succeeds. A first refresh that yields zero candidates does not write an empty
snapshot over the bundled one; it still writes the manifest so rejected and
unprobed listings remain reviewable. The local `registry-manifest.json` records
which sources failed, which candidates were rejected at intake, and which were
successfully listed but unprobed. Review that manifest; do not approve a
snapshot with unexplained source failures.

## Recommendation benchmark

The release-blocking benchmark covers **30 labeled workflows** across six domains
(software development, video/media, research/writing, data, infrastructure, and
design/frontend). CI scores every candidate through the production scorer and
compares precision@5 against a frozen popularity-only baseline of twelve real,
high-star repositories (owner-reviewed capability labels, stars recorded
2026-11-09):

- mean precision@5 floor: **0.80**
- every workflow must **strictly beat** the baseline (a tie is not a beat)
- any `required` candidate in `unacceptableIds` or without a relevant capability
  fails the gate
- unknown workflow ids are never treated as a pass

```bash
npm run benchmark           # same gate as CI
npx plugin-detector benchmark --fixtures fixtures/benchmark --fail-on-low-value
```

Passing the gate proves only this project's narrow recommendation gate. It does
**not** prove safety, calibration, or that a candidate is trustworthy. See
[docs/benchmark.md](docs/benchmark.md).

## Development

```bash
npm ci
npm run typecheck
npm test
npm run build
npm audit --omit=dev
npm pack --dry-run
npx plugin-detector inventory --json
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the adapter-change rules, snapshot
review protocol, and release checklist.

## Documentation

- [Adapter matrix and verification status](docs/adapters.md)
- [Registry snapshot review workflow](docs/registry-review.md)
- [Security model](docs/security-model.md)
- [Profile schema](docs/profile-schema.md)
- [Benchmark and owner-review protocol](docs/benchmark.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy and disclosure](SECURITY.md)
- [Code of conduct](CODE_OF_CONDUCT.md)
- [Changelog](CHANGELOG.md)

## License

MIT. See [LICENSE](LICENSE).
