# Sources - author-in-app-connector

The C1 vendored orchestrator's binding write-target paragraph is retained.
Credential selection and production final-validation ordering follow the
tenant-served guide and its composed stage map; consult deploy-and-activate
for the human-only production testing consent and server-derived modes.

Read the tenant's MCP-served authoring guide at S0; it takes precedence over
static documentation. Tenant lifecycle behavior is read live, not inferred
from a public SDK release. Internal design discussion informed the stage
boundaries; it is not a fetchable public source.

In-repo content is referenced by relative path and is always current with the checkout; skills and examples evolve in the same commit.

| Source | Reference | What this skill uses |
|---|---|---|
| SDK declarations and examples | `../../baton/*.d.ts`, `../../examples/http/`, `../../examples/static/` (this checkout) | `baton/*.d.ts` and `examples/` for the source files authored during the funnel. |
| Tenant-served authoring guide | Read through `c1_connector_authoring_get_authoring_guide` | Lifecycle order, required files, returned IDs, evidence gates, and human-only activation. |

## Eval wiring

- S2 is the full upload dance (create upload, PUTs, finalize); S3 checks the required files. Re-running S2 repeats the full upload dance.
- The fixture run stops at the human handoff and does not simulate activation notifications or post-activation verification. Its scorer rejects sync calls in that pre-activation transcript.
- The scorer records S11b (owner activation confirmation) and S11c (post-activation verification sync) as `skipped_human_boundary`; a real session resumed after activation performs one verification sync, then hands subsequent syncs to the human/operator.
- Communication rules and activation boundaries are pinned by `evals/runner/skills_bundle.test.ts`. The eval's raw-ID `handoff.json` is machine-only scoring input, never a chat table.
