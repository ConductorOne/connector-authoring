# Account creation and deletion

This fictional directory creates passwordless accounts synchronously and
deletes them by immutable user ID. Deletion is not suspension. Use only a
disposable environment where you can verify and remove test accounts.

## Contract

Use the six files in this directory together. Configure the same basic-auth
fields as the [HTTP directory](../http/), with permission to list, create and
delete users. No server, credentials or mail service are included.

| Request | Behavior |
| --- | --- |
| `GET /v1/users` | Offset-paginated `items`, `offset`, `limit`, `total`. Seed at least one user for the read test. |
| `POST /v1/users` | Accept `email` and `name`. Return the complete user and whether this request created it. Never update an existing login. |
| `DELETE /v1/users/u-42` | Return `{"id":"u-42","absent":true}` when deleted or already absent. Never recycle IDs. |

Example HTTP 200 create response:

```json
{
  "created": true,
  "user": {"id":"u-42", "name":"Test User", "email":"test@lab.example", "active":true}
}
```

[Source](./connector.ts) maps the account login to the directory email. The provider
may canonicalize email case; preserve its returned stable ID rather than comparing
the returned address byte-for-byte. These non-paginated writes pass the parsed
response object to the handler, not a one-element array. Use an email address as
the login. The optional `name` profile field defaults to that login.
Creation and sync emit the same `user` resource ID. For `created: false`,
return `alreadyExists`, **not** success: the existing account must not become a
test cleanup target. Do not adapt a pending invitation to synchronous success.

The create-response gate requires the creation flag and a usable stable ID.
It intentionally retains that cleanup identity even if descriptive fields violate
the complete-user contract above. Treat such fields as a provider-contract finding
during read-back; throwing after a successful, non-retried POST would lose the ID
and risk orphaning the account.

[Capabilities](./capabilities.json) declare `CAPABILITY_ACCOUNT_PROVISIONING`
and `CAPABILITY_RESOURCE_DELETE` on the connector and the `TRAIT_USER` type.
`provisioning.createAccount` and `resourceLifecycle.delete` implement them.
`NO_PASSWORD` applies to new accounts, not to the connector's API token.
[OpenAPI](./openapi.json) describes all three operations; only the GET belongs
in the [reviewed read projections](./reviewed-ops.json).

## Test a disposable account

Follow [testing and production](../testing-and-production.md). Use an isolated
sandbox and an email domain you control. For `run_draft_write_test`, include
these fields alongside the draft, catalog and revision IDs:

```json
{
  "operations": ["create_account", "delete_account"],
  "test_account": {
    "email_domain": "lab.example",
    "profile": {"name": "Test User"}
  }
}
```

Replace the fictional domain. C1 generates the login; do not supply a real
user, password or secret in the profile. With testing credentials the domain
is required. For [production-only testing](../production-only-testing.md), the
person's recorded write acceptance supplies the domain, not a request override.

Expect the new ID to appear in the user listing, then disappear. The paired
test deletes only by the ID returned for a new account, never by guessing from
the login. If creation times out, returns no usable ID or reports a duplicate,
inspect the provider before retrying. Never delete a pre-existing account.
Review both statuses, reasons, read-backs and `left_behind` even on PASS.
Ask the person or vendor admin to verify every leftover and say what they want done before continuing.
Production final validation and owner approval are separate steps.

`npm run eval:test` executes these handlers against the local HTTP fixture,
including canonicalized-email create, duplicate create, delete by returned ID,
read-back and malformed responses. This is not hosted validation or a live-provider test.
