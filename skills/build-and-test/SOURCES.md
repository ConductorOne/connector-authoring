# Sources - build-and-test

Read the tenant's MCP-served authoring guide at S0; it takes precedence over
static documentation. Tenant lifecycle behavior is read live, not inferred
from a public SDK release. Internal design discussion informed the evidence
boundaries; it is not a fetchable public source.

In-repo content is referenced by relative path and is always current with the checkout; skills and examples evolve in the same commit.

| Source | Reference | What this skill uses |
|---|---|---|
| SDK declarations and examples | `../../baton/*.d.ts`, `../../examples/http/`, `../../examples/static/` (this checkout) | `baton/*.d.ts` and the source files uploaded for build and test. |
| Tenant-served authoring guide | Read through `c1_connector_authoring_get_authoring_guide` | Upload targets and signed headers, size caps, required files, build state, durable test evidence, operation review, and transport verdicts. |

## C1 credential and write-test catch-up

The credential selector, separate write-test flow, cleanup reporting and
production final-validation gate follow the tenant-served guide's
"Credential sets and test sequence" and composed EXPAND guidance.
Read tests do not attest write behavior or substitute for production validation.
Hosted writes wait for completion notifications; direct API callers use the same
bounded evidence-query protocol as reads, stopping at COMPLETE, EXPIRED or the
pending bound without redispatching an outstanding write. Write reporting is
consolidated after target selection, separate from read-verdict gating.
Read-test reruns are distinct from write uncertainty: timeout, expiry or ambiguous
writes require provider-state verification before another write test. Leftovers
require an explicit human verification/decision ask, not an assumed cleanup plan.

## Eval wiring

- The fixture records the draft-test result as `"PASS"`; the real surface returns `CONNECTOR_TEST_RUN_RESULT_PASS`. The scorer's S10 gate checks the fixture string, not transport judgment or activation eligibility.
- `owner_judgment_required` means not model-judged and satisfies the activation gate only with a matching PASS; the fixture replay does not return a transport verdict.
- Required-file, upload, build, and test literals are enforced by `evals/runner/skills_bundle.test.ts`.
