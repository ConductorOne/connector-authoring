# Sources - design-access-model

The tenant-served guide limits custom writes to grant/revoke and user account
create/delete. Prefer paired directions; missing inverses remain human-owned.

The resource/trait mapping, stable-ID rules, entitlement definitions, grant
source map, provisioning scope, and compatibility table were informed by
internal design discussion. That discussion is not a fetchable public source;
the public declarations and worked examples below ground the SDK shapes.

In-repo content is referenced by relative path and is always current with the checkout; skills and examples evolve in the same commit.

| Source | Reference | What this skill uses |
|---|---|---|
| SDK declarations and examples | `../../baton/types.d.ts`, `../../examples/http/`, `../../examples/static/` (this checkout) | `baton/types.d.ts` trait constants and `examples/{static,http}` resource, entitlement, and grant mappings. |
| Spec-sourcing skill | `../source-openapi-spec/SKILL.md` | IAM go/no-go and park-with-evidence handoff. |
| Tenant-served authoring guide | Read through `c1_connector_authoring_get_authoring_guide` | Current lifecycle requirements and bundle caps. |

## Eval wiring

- The pre-1 eval checks that `id_compatibility` is non-empty and every `provisioning` entry has a non-empty `justification`.
