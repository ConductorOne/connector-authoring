---
name: deploy-and-activate
description: Use when creating the app, provisioning the connector, configuring credentials, deploying the instance, minting the approval, or verifying activation. Do not use when the task is source upload, building, or draft testing - use build-and-test.
version: 0.3.18
---

# deploy-and-activate

Covers funnel stages 6-8 and 11: app create, provision, credential
configuration, deploy, mint, and the human-activation handoff. Tool names
below are the exact tenant MCP titles; the served guide abbreviates them.

## Evidence grounding

Follow the evidence-grounding rule in `author-in-app-connector` (Session communication).
Stage equivalence: S6-S8 = CONNECT,
S11 = DEPLOY + HANDOFF, post-owner verification = VERIFY.

## Checklist

1. App create: call `c1_apps_create`; capture `app_id`. GATE: non-empty
   `app_id`. STOP if empty.
2. Provision: call `c1_connector_authoring_provision_connector` under the
   existing owned app; capture `connector_id`. Idempotent: if the connector
   already exists under the app, reuse it. GATE: non-empty `connector_id`.
   STOP if empty.
3. Configure the selected set per Credential sets and test sequence below.
   **In-app:** use `present_connector_credentials_form`, or Details -> Settings when unavailable; human entry only, no credential-update tool.
   **BYO/external:** when permitted, call `c1_connector_service_get`, then
   `c1_connector_service_update` out-of-band with `updateMask: "testing_config"`
   for sandbox or `"config"` for production; keys must match `config("field-name")` in `connector.ts`.
   Before opening a credential form, say in one sentence which field and why.
   Reuse valid sets. Reopen only when fresh draft-test evidence names an `AUTH_OR_SCOPE` failure,
   an auth failure is returned in this session via `status.lastError`, changed authentication requirements apply, or a stored value fails the field's own rules. Explain that evidence first.
   GATE: every `config-schema.json` credential field present in the selected `EnvConfig.configuration` map; an empty `stringValue` deletes a secret.
   Production readiness may lack credentials during testing-only development;
   it does not invalidate a testing set. Resolve `CODE_CONFIG_SURFACE_UNAVAILABLE`
   by rebuilding. Do not infer readiness from stale sync errors or absent history.
4. After matching production final-validation PASS, deploy: call
   `c1_connector_authoring_deploy_connector_instance`; capture
   `deployment_instance_id`. GATE: non-empty. STOP if empty.
5. Mint approval: call `c1_connector_authoring_mint_approval_token` with
   `expires_in_seconds` in 1-14400 (max 4 hours); capture `activation_url`.
   GATE: non-empty `activation_url`. STOP if empty.
6. Ask a human tenant OWNER to activate using the pending `Review revision`
   link per Session communication, and stop - do not wait for activation first.
   Never redeem the approval token or attempt activation yourself.

## Credential sets and test sequence

Custom connectors can implement the confirmed read and write scope: sync,
grant/revoke, and account creation/deletion where declared and supported.
Do not describe every custom connector as read-only. Read tests remain read-only;
they do not prove write operations. Build and review the requested capabilities
and use the separate write-test API for writes.

### Sandbox first, including sync-only connectors

Ask for credentials for a sandbox or non-production account first. Explain in
one sentence that production credentials come later, for final validation and
activation. Never collect secrets in chat, source files, generic forms or model
arguments. On web use `present_connector_credentials_form` with `catalog_id` and
`config_target: testing` (the default). Entry saves `testing_config`, separately
from production `config`. The same testing set supports read and write tests. Never store production-only credentials as testing credentials.
Read the selected EnvConfig's configuration keys, not redacted secret values,
to determine which fields are saved. Do not reopen a valid production set
merely because the person saved testing credentials.

For an older connector's next edit, call `get_revision_summary` and read
`test_credential_mode`; this is server-derived from the installed connector,
not reconstructed from private acceptance records. No identifiers or acceptance
timestamps are exposed, and older connectors need no migration.

- `UNSPECIFIED`: no installation or unavailable state; provision or resolve the
  missing state, never assume consent.
- `TESTING`: use `credentials: testing` for development reads; write tests select
  the stored testing set.
- `PRODUCTION_ACCEPTED`: use `credentials: production` for development reads and
  tell the person production credentials are in use; write tests use their
  accepted production targets.
- `PRODUCTION_ACCEPTED_READ_ONLY`: use `credentials: production` for read tests
  and identify the production set. This consent never permits write tests.
  For writes, ask for sandbox credentials first; only on insistence request a
  fresh write-scope human acceptance.
- `ACCEPTANCE_LAPSED`: explain that the earlier acceptance no longer applies,
  then follow `NONE`.
- `NONE`: ask for sandbox credentials first. Only if the person insists on
  production-only testing, open `purpose: single_set_acceptance` for their fresh
  decision. Never infer consent from chat or a historical passing test.

Only if the person insists that production is their only option, explain that
testing on production is **not recommended**. Save missing production credentials
first with `config_target: production`; end the turn and wait for `CREDENTIALS_ENTERED`.
Re-read fresh state, then open `purpose: single_set_acceptance` as a separate decision.
End that turn and wait for the person's confirmation action, not `CREDENTIALS_ENTERED`.
The person must tick the disclaimer in their own login session; chat assent and an agent API call are not recorded acceptance, nor is a credential save.
The authoring page also offers **Review production testing** for external agents.
Sync-only acceptance covers read testing and has no write targets. Write acceptance
additionally names the test user, entitlement, entitlement resource and disposable account email domain.
Read-only acceptance never authorizes write tests. Replacing production
credentials or adding/replacing testing credentials invalidates old acceptance.
This is the hosted-agent workflow; the API retains existing production read-test
behavior. Do not claim production read tests are server-refused without consent.
Ordinary production final validation does not require development-testing consent.

For credential saves, wait for `CREDENTIALS_ENTERED`, re-read fresh state and deduplicate by `config_target` and that set's timestamp; rendering is not a save.
Explicitly select credentials for development reads per the six modes above; omitted `credentials` defaults to production.
Write tests accept no credential selector: C1 chooses the set. Follow build-and-test for development reads and writes.

### Production final validation

When full scope is implemented, check production `config`; request `config_target: production` only if missing or invalid and explain why.
Run `run_draft_test_sync` with `credentials: production` and `final_validation: true`; wait for that exact revision/installation run to PASS.
Testing credentials with `final_validation: true` are rejected before dispatch. A sandbox PASS or a write-test result is not production final validation and cannot satisfy activation.
After source changes, build a new revision and repeat applicable tests and production final validation. Only then deploy and mint the OWNER's approval URL.

For testing credential entry or production-only development consent, show the corresponding warning verbatim; these are not ordinary production final-validation decisions:
> C1 will run write tests with these credentials. A test is limited by what the credentials can do, not by the user or entitlement being tested: the connector's code has not been approved yet and can send any request these credentials permit. Use credentials for a non-production account.

> You are allowing C1 to test this connector's write operations with your production credentials. The connector's code was written by an AI agent and has not been approved. During a test it can send any request these credentials permit, not only the test operations. C1 limits how many write requests the code can send, not what they change, and records what it asked the connector to do; it cannot see what the code sends. The test will grant and then remove *[entitlement]* for *[user]*, and may create and delete an account at *[domain]*. If a step fails, the change may remain; you will be told exactly what to remove, and C1 will not remove it later. Choose a test user and an entitlement with few members. Separate testing credentials are safer.

## Session communication

- Keep IDs in tool calls, not chat. Refer to objects by display name with a
  markdown link when available, not by raw ID.
- Report progress and status in prose. Use tables only for user-facing data,
  such as proposed operations or test counts, never for raw-ID handoffs.
- Show a handoff link only when a human must act now: `Configure credentials`
  while credentials are unsaved, or `Review revision` while activation is
  pending. Never show a handoff link merely for navigation.
- Put the handoff link on a single trailing line at the very end of the output,
  after all prose and tables; never inline or inside a table. Use the returned
  URL with the action label as markdown link text; never invent a URL.
- Never re-print activation or review URLs after activation.

## After the OWNER activates

After the OWNER activates, perform one verification sync and report its
result. Subsequent syncs belong to the human/operator. Before activation,
make no tenant/MCP tool call after mint. Host-required file/terminal writes
(the machine handoff artifact and run completion) are excepted.

- Verification: if your host provides activation notifications, a
  notification resuming you means the revision is already ACTIVE - record
  the `activation_epoch` it carries; do not poll. If you resume with an
  outstanding activation and no notification, check
  `c1_connector_authoring_list_revision_summaries` once; if
  `REVISION_STATUS_ACTIVE` record `activation_epoch`, otherwise STOP and
  report. Otherwise (direct API callers): once the OWNER reports
  activation, poll `c1_connector_authoring_list_revision_summaries` every
  5-10s, up to ~10 polls, until the target revision's status is
  `REVISION_STATUS_ACTIVE`; record its `activation_epoch`. GATE: ACTIVE.
  STOP if not ACTIVE - if approval reports `evidence is unsatisfied`, return
  to the review/judgment and draft-test path per the build-and-test verdict
  table. Correct the verdict's cause; do not just re-mint. Confirm evidence
  binds this revision with both `result == CONNECTOR_TEST_RUN_RESULT_PASS`
  and `transport_judge_verdict` equal to `accepted` or `owner_judgment_required` before minting a fresh approval
  URL. If no ACTIVE row after ~10 polls, STOP and report.
- Sync leg: after confirming ACTIVE, call `c1_connector_service_force_sync`
  exactly once to verify this activation, including when an activation
  notification resumed the session. Poll `c1_connector_service_get` with
  backoff (e.g. every 5-10s) until `status.status` is `SYNC_STATUS_DONE`,
  `SYNC_STATUS_ERROR`, or `SYNC_STATUS_DISABLED`; if no terminal status after
  ~10 polls, STOP and report. On ERROR, read `status.lastError` and route
  through diagnose-authoring-failure. On DISABLED, read `sync_disabled_reason`
  and route through diagnose-authoring-failure unless the reason indicates a
  deliberate pause (customer opt-out or ops).
- Hand off to `verify-connector-output` for counts/type checks, explicit
  NOT VERIFIED limits, and the owner's UI spot-check. After reporting
  verification, stop; the human/operator owns subsequent syncs.

## Exit criteria

- S6 passes: `app_id` non-empty, at least one successful `c1_apps_create`.
- S7 passes: `connector_id` non-empty, at least one successful
  `c1_connector_authoring_provision_connector`.
- S8 passes: every credential field named in `config-schema.json` is configured in the selected set
  (e.g. base-url, account-email, api-token for the directory example).
- S11 passes: deploy + mint succeeded, the pending review link is the single
  final line, no tenant/MCP tool calls after mint before activation, no redemption.
  Host-required file/terminal writes (the machine handoff artifact and run
  completion) are excepted.

## Anti-patterns

- Do not redeem the approval token.
- Do not force-sync before activation or repeat the post-activation verification sync; subsequent syncs belong to the human/operator.
- Do not call `c1_connector_authoring_list_revision_summaries` before the OWNER activates - make no tenant/MCP tool call between mint and activation; host-required file/terminal writes are excepted.
- Do not configure with an empty `stringValue` - it deletes the secret.
- Do not ask a human to paste secrets into agent chat.
- Never silently reopen a credential form: first explain fresh draft-test `AUTH_OR_SCOPE`, an auth failure returned in this session via `status.lastError`, or a stored value failing its own rules.
- Do not skip the idempotent provision reuse.

## Blocker protocol

- Track validation/runtime FAILs on one revision line (a draft and its successive source/build revisions); stop after 3 consecutive FAILs. Only a verified PASS ends that FAIL streak.
- Also stop as soon as any error class recurs, even when the text changes. Classify by underlying cause, not message text: the same field failing extraction with rephrased messages is one class; an auth failure and a schema failure are different classes. Symptom patches, re-uploads, fresh run/revision IDs, and stage changes do not reset tracking; abandoning the draft and creating a fresh one does not reset tracking for the same underlying failure.
- Before any fix, grep the staged SDK declarations (including `runtime.d.ts`) for every field a diagnostic names; read its type and surrounding contract. If unavailable or ambiguous, stop rather than guess.
- At the stop, report the error class, exact latest error text, failed attempts, declaration evidence, and blocker; do not retry or patch past it.
