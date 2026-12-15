# Group membership provisioning

This fictional Directory API extends the [sync-only example](../http/) with
**grant and revoke**, not group creation or deletion. Use the six files here
together. No server or credentials are included.

Local regression coverage executes these handlers against the isolated HTTP
fixture with parsed object responses, read-back and a failed inverse:
`npm run eval:test`. This is not a hosted-runtime or live-provider test.

## Contract

Use the [directory's basic auth, page envelope and three GETs](../http/README.md).
The account also needs permission to edit memberships. IDs are nonempty strings
of letters, digits, `_` or `-`. For group `g-lab` and user `u-test`:

| Request | Expected HTTP 200 JSON |
| --- | --- |
| `PUT /v1/groups/g-lab/members/u-test` | `{"member":true}` |
| `DELETE /v1/groups/g-lab/members/u-test` | `{"member":false}` |

Both requests are bodyless and idempotent. The service returns the requested
state even if nothing changed. It rejects unknown users, missing groups and
forbidden edits. The next members GET must reflect the change.

- [Capabilities](./capabilities.json) declare `CAPABILITY_PROVISION` on the
  connector and **group** type only. The user is the principal, not the target
  of provisioning.
- [Source](./connector.ts) uses `scope.entitlement` and `scope.principal` for
  grant and `scope.grant` for revoke. The grant response uses the same ID as
  sync. Neither handler parses a grant ID or retries a write.
- [OpenAPI](./openapi.json) documents reads and writes. [Reviewed operations](./reviewed-ops.json)
  describe only the three read projections. Never mark a mutation as a read.

## Test the pair

Follow [testing and production](../testing-and-production.md). Seed users,
an editable throwaway group and an existing membership for read coverage.
Choose a **different**, safe nonmember for the write test. Check admin permissions
and managed-group restrictions once. Only let C1 choose targets in an isolated,
disposable sandbox. In a shared or uncertain environment ask once for both
safe targets and retain any named constraints.

Verify the user and group IDs with supported provider reads. If unresolved,
stop and request provider IDs, not C1 links, object IDs or display names. For
`run_draft_write_test`, add these fields to the draft, catalog and revision IDs:

```json
{
  "operations": ["grant", "revoke"],
  "required_user_id": "u-test",
  "entitlement_resource_id": "g-lab"
}
```

If an entitlement was named, also pass `required_entitlement_ids` with the
exact emitted entitlement ID and its resource ID. Each field binds only itself.
Never substitute targets on refusal. For [production-only testing](../production-only-testing.md),
the person's recorded write scope and targets govern.

Expect the user to appear in the group's grants after grant and disappear
after revoke. Inspect both results, read-backs and `left_behind` even on PASS.
Ask the person or vendor admin to verify every leftover and say what they want done before continuing.
A `NOT_TESTED` result such as `TARGET_NOT_READABLE` is not proof of a write.
Complete production final validation separately before owner approval.

Local typechecking does not execute these requests or establish hosted behavior.
