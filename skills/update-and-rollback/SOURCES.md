# Sources - update-and-rollback

On-update credential posture follows the tenant-served guide's
`get_revision_summary.test_credential_mode` rules:
reuse valid sets, never reconstruct private consent, and repeat production
final validation after source changes. Rollback restores the target revision's
approved write scope, not a new approval inferred from the source.

Read the tenant's MCP-served authoring guide at S0; it takes precedence over
static documentation. Internal design discussion informed the update and
rollback boundaries; it is not a fetchable public source.

In-repo content is referenced by relative path and is always current with the checkout; skills and examples evolve in the same commit.

| Source | Reference | What this skill uses |
|---|---|---|
| SDK declarations and examples | `../../baton/*.d.ts`, `../../examples/http/`, `../../examples/static/` (this checkout) | The `baton/*.d.ts` module surface used to author a replacement revision. |
| Tenant-served authoring guide and connector status | Read the guide and `c1_connector_service_get` | Admitted runtime rotation, readiness-code deployment/wait prerequisites, diagnostic-specific rebuild/redeploy, platform-action blockers, fresh matching PASS evidence (verdict `accepted` or `owner_judgment_required`), human-only activation, activation epoch, one verification sync, and OWNER-gated REST rollback. |

## Eval wiring

- Rotation errors, rollback request fields, activation evidence, terminal sync statuses, and the single verification-sync policy are enforced by `evals/runner/skills_bundle.test.ts`.
