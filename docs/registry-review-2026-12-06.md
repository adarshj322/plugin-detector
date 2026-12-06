# Registry review — 2026-12-06

Reviewed snapshot: `packages/registry/data/registry-snapshot.json`
Generated: `2026-12-06T11:46:24.588Z`
Candidates: **171** (all with probed artifact evidence, **17 verified**)
Review command: `plugin-detector registry review --cache-dir packages/registry/data`

This replaces the 2026-11-22 bounded seed (35 candidates). It is the first
unbounded refresh completed after source processing was made concurrent and
probe checkpoints were added: the run took about 65 minutes, wrote locally as it
went, and removed its checkpoint only after the snapshot and manifest were
written.

## Source health

| Source | Status | Probed |
| --- | --- | --- |
| `skills.sh/api/search` | OK | 139 |
| `api.github.com/search/repositories` | OK | 22 |
| `quemsah/awesome-claude-plugins` (raw README) | OK | 13 |
| `registry.modelcontextprotocol.io/v0/servers` | OK (empty) | 0 |

No source failed. The dead `anthropics/awesome-claude-plugins` URL was replaced
with `quemsah/awesome-claude-plugins` in the previous review.

## Intake

- Listings considered: 1010
- Probed and accepted: 171
- Preserved from the prior snapshot: 0
- Unprobed: 390
- Rejected: 449

Rejections remain in the manifest with their reasons (missing supported
artifact, package/repository mismatch, install hooks that execute publisher
code, reserved prefixes, non-GitHub hosts). Listing-only records never enter
the snapshot.

## Candidate profile

| Dimension | Value |
| --- | --- |
| Types | 145 skill, 17 plugin, 7 tool, 2 mcp-server |
| Capability classified | 171 / 171 |
| License known | 76 / 171 |
| Maintenance known | 43 / 171 (`active`; 128 `unknown`) |
| Trust | **17 verified**, 154 unverified |
| Mutable pins | none |

Verified candidates:

- `anthropics/knowledge-work-plugins/code-review`
- `github/awesome-copilot/chrome-devtools`
- `github/awesome-copilot/java-junit`
- `github/awesome-copilot/java-mcp-server-generator`
- `github/awesome-copilot/playwright-automation-fill-in-form`
- `github/awesome-copilot/playwright-explore-website`
- `github/awesome-copilot/playwright-generate-test`
- `github/awesome-copilot/postgresql-code-review`
- `github/awesome-copilot/python-mcp-server-generator`
- `github/awesome-copilot/sql-code-review`
- `github/awesome-copilot/typescript-mcp-server-generator`
- `github/awesome-copilot/webapp-testing`
- `google/agents-cli/google-agents-cli-deploy`
- `supabase/agent-skills/supabase`
- `supabase/agent-skills/supabase-postgres-best-practices`
- `vercel-labs/agent-browser/agent-browser`
- `vercel-labs/agent-skills/vercel-react-best-practices`

Publisher enrichment filled missing license and activity from the public GitHub
repository endpoint for allowlisted orgs. Remaining unverified candidates are
either community publishers, have an unknown/custom license, or lack activity
evidence.

## Duplicate mirrors

Mirror records from different listings are kept in the snapshot as source
evidence. `recommend` and lifecycle candidate selection collapse them to one
record per artifact name and kind, keeping the best-scored representative. No
duplicate consumed multiple recommendation slots in the profile runs below.

## Profile results with this snapshot

| Profile | Verdict | Top candidates |
| --- | --- | --- |
| software-development | `required` | `anthropics/claude-code/frontend-design`, `anthropics/skills/web-artifacts-builder`, `vercel-labs/agent-skills/vercel-react-best-practices` (verified), plus optional candidates |
| design-frontend | `required` | same frontend trio plus optional design skills |
| video-editing | `required` | `heygen-com/hyperframes`, social-card and Instagram skills |
| data-analysis | `no-good-candidates` | no candidate clears the data threshold |
| research-writing | `no-good-candidates` | no candidate clears the threshold |
| devops-infrastructure | `no-good-candidates` | only `useful-optional` candidates |

The benchmark still passes on its frozen fixtures: mean precision@5 `0.920`,
0 offenders.

## Decision

**Accept as the refreshed seed.** Every accepted candidate has probed artifact
evidence, a license field, an immutable pin, and at least one canonical
capability. Every source is healthy. Seventeen official publisher skills pass
the verified trust gate and can produce a write plan through the consent flow;
the rest are recipe-only.

Remaining v1.0 gaps, deliberately not waived:

- 154/171 candidates remain community/unverified;
- license coverage is 76/171 and maintenance evidence is 43/171;
- data-analysis, research-writing, and devops-infrastructure still return
  `no-good-candidates`;
- 390 listings were unprobed and 449 rejected; the reasons are recorded in
  `registry-review.json` and the manifest.
