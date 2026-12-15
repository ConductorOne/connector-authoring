# Production-only testing

**Not recommended.** Draft code runs with production access. A write test can
change real access or leave an account behind. Prefer [separate testing
credentials](./testing-and-production.md). Never put production credentials in
the testing slot to bypass a decision.

## Save and consent are separate actions

1. Only if the person explicitly chooses production-only development, save any
   missing production credentials in the secure connector form
   (`config_target: production`). Wait for `CREDENTIALS_ENTERED` in hosted chat
   and refresh state. Reuse a valid production set.
2. Open a separate decision (`purpose: single_set_acceptance`). With an external
   agent, direct the person to **Review production testing** on the connector
   authoring page. The person must review and check the disclaimer in their own
   signed-in session. A save, chat reply, agent call or previous PASS is not
   acceptance. Wait for the decision, not another credential-save event. If they
   decline, stop or use a sandbox.
3. For **reads only**, no write targets are needed. For **writes**, the person
   names the test user, entitlement, entitlement resource and disposable account
   email domain. Use verified provider IDs for the user and resource, not C1
   links or display names. Changing targets requires new acceptance. This
   decision is neither activation nor a requirement for ordinary production
   final validation with the two-set flow.

## Resume from the installed connector

On edits, including older connectors, read `test_credential_mode` from
`get_revision_summary`. Use the current value, not a remembered decision.
The table omits the `TEST_CREDENTIAL_MODE_` prefix.

| Mode | Next step |
| --- | --- |
| `UNSPECIFIED` | Provision or resolve unavailable state. Do not infer consent. |
| `NONE` | Request a sandbox first. If the person insists on production, follow the decision above. |
| `ACCEPTANCE_LAPSED` | Explain that the old decision no longer applies; follow `NONE`. |
| `TESTING` | Use the [testing flow](./testing-and-production.md). Writes select the testing set. |
| `PRODUCTION_ACCEPTED_READ_ONLY` | Use production for reads only. For writes, request a sandbox or a fresh human write decision. |
| `PRODUCTION_ACCEPTED` | Identify production use. Writes are bound to the accepted targets. |

Replacing production credentials or storing testing credentials invalidates
previous acceptance. Recheck the mode after changes.

## Test and validate

For accepted production development reads, run `run_draft_test_sync` with
`credentials: production` and `final_validation: false`. The human-decision
step is the hosted workflow; do not assume the API rejects all production reads
without it. For declared writes, `run_draft_write_test` chooses the set. Without
testing credentials it requires valid production **write** acceptance. Request
the forward operation and its inverse together. Never work around a refusal by
switching targets or credentials.

[Inspect evidence and complete production final validation](./testing-and-production.md#read-the-result-of-each-test)
even though both reads use the same credentials. The final read uses
`final_validation: true`; the owner still decides whether to activate.
