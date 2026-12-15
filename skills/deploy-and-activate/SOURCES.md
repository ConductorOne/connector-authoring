# Sources - deploy-and-activate

The "Credential sets and test sequence" guidance is imported from the C1
tenant-served guide: sandbox-first entry, separate recorded production-only
consent, the six server-derived `test_credential_mode` values, and production
final validation. The tenant-served guide supplies the trusted-form handoff
and per-set wake handling; no private consent fields are inferred.
The trusted form owns the current statement presented for the person's acceptance;
the skill does not duplicate that statement as chat copy.
Credential saves wait for `CREDENTIALS_ENTERED`; production-testing acceptance
waits for the person's separate confirmation. The write-test API has no credential
selector; explicit credential selection applies to development reads only.

Read the tenant's MCP-served authoring guide at S0; it takes precedence over
static documentation. Tenant lifecycle behavior is read live, not inferred
from a public SDK release. Internal design discussion informed the human
boundary; it is not a fetchable public source.

In-repo content is referenced by relative path and is always current with the checkout; skills and examples evolve in the same commit.

| Source | Reference | What this skill uses |
|---|---|---|
| SDK declarations and examples | `../../baton/*.d.ts`, `../../examples/http/config-schema.json` (this checkout) | `baton/*.d.ts`, `examples/http/config-schema.json`, and transport config references. |
| Tenant-served authoring guide | Read through `c1_connector_authoring_get_authoring_guide` | Provisioning, credential configuration, approval lifetime, deployment, human-only activation, ACTIVE status, and verification sync. |

## Eval wiring

- The fixture scorer checks the directory example's credentials; other providers use their own `config-schema.json` fields.
- The fixture run ends at the human handoff; its S11 gate rejects tenant/MCP calls after mint while allowing the machine-only `handoff.json` file write and host run completion. That scoring artifact is not chat output. The fixture does not simulate activation notifications or post-activation verification.
- The scorer records S11b (owner activation confirmation) and S11c (post-activation verification sync) as `skipped_human_boundary`; a real session resumed after activation performs one verification sync, then hands subsequent syncs to the human/operator.
- Communication rules and activation boundaries are pinned by `evals/runner/skills_bundle.test.ts`.
