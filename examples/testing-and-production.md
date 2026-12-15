# Testing and production

Use a sandbox for development, even for a sync-only connector. For example,
use `https://sandbox.directory.example` for testing and `https://directory.example`
for production. Both use the [HTTP directory](./http/) form, but each has its
own account and API token. A testing slot does not make an account safe:
**draft code can use the permissions of the credentials you supply.**

## Develop with testing credentials

1. Confirm operations, authentication and permissions. Build the first revision
   and provision the connector before collecting credentials. Use least privilege.
2. At connection time, have the person enter sandbox credentials in the secure
   connector form (`config_target: testing`). This saves `testing_config`, not
   production `config`. Never put secrets in chat, source or tool arguments.
   In hosted chat, wait for `CREDENTIALS_ENTERED` for the requested set and
   refresh state. Opening the form is not a save. Missing production credentials
   at this stage are expected.
3. Run `run_draft_test_sync` with `credentials: testing` and
   `final_validation: false`. Always specify the set: omission selects production.
   Check the returned evidence for the reads you expect. For the HTTP directory,
   include users, groups and at least one membership. Repeat as you expand scope.
4. **Only for declared writes**, run `run_draft_write_test` separately. It has no
   credential selector: C1 uses stored testing credentials first. Confirm the
   site and disposable targets before dispatch. On a shared or uncertain site,
   never leave target selection to C1. A read PASS does not exercise writes.

## Read the result of each test

Keep the `test_run_id`. In a hosted session, wait for completion without polling.
Without notifications, query `get_test_run_evidence` with `catalog_id`,
`revision_id` and `test_run_id` every 5–10 seconds for up to 10 checks.
Stop on `COMPLETE` or `EXPIRED`; at the limit report pending. Do not redispatch
an outstanding test or treat expired evidence as a result.

For writes, inspect `write_test.operations` by resource type: target IDs, status,
reason, read-back and any failure code and message. `CONFIRMED_BY_CONNECTOR`
is a connector report, not independent verification. A run can PASS with
`NOT_TESTED` or `ACCEPTED_NOT_CONFIRMED`. Report each gap and every item in
`write_test.left_behind`, including what the person must check or remove in
the provider. Do not assume cleanup will run later.

## Validate and activate

1. When the full scope is ready, reuse valid production credentials. If missing
   or invalid, request the secure form with `config_target: production`. This
   save is not consent to develop on production.
2. Run `run_draft_test_sync` with `credentials: production` and
   `final_validation: true`. This is a read, not a second write test. Testing
   credentials are rejected for final validation. Require PASS for the same
   revision and installation with `accepted` or `owner_judgment_required`
   (the latter is not model-judged). Neither sandbox PASS nor write evidence
   replaces this step.
3. For writes, also require matching evidence covering every declared operation
   on each type. Missing operations and failures block approval. Unconfirmed or
   untested operations and leftovers must be disclosed; they do not by themselves
   block approval. After a source change, rebuild and repeat the applicable tests
   and final validation for the new revision.
4. Deploy and mint the approval link for the signed-in tenant owner. Activation
   approves the entire revision, including writes not confirmed. To omit a write,
   remove it and rebuild. After activation, check the first production sync and
   ask the owner to spot-check resources, memberships and representative IDs in C1.

No sandbox? See [production-only testing](./production-only-testing.md).
