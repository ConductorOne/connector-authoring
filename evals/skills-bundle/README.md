# Skill bundle

This directory is the skill-bundle mount point for the eval harness.

## v0.13.7 - write-outcome verification and human handoff

Read tests may be rerun; write timeout, expiry or ambiguous outcomes require
provider-state verification before another write test or inverse. Report
leftovers, ask the person or vendor admin to verify each one and say what they
want done, and discuss keep/reset only for confirmed-disposable sandboxes.
A leftover is not itself a platform failure; missing or unrecorded results are
the separate platform-outcome gap. Build/test and diagnosis skills, examples,
content pins and contract regressions advance together.

## v0.13.6 - form-owned consent and fixture contract precision

The deployment skill defers statement wording to the trusted form instead of
duplicating consent copy in chat. Diagnosis distinguishes declared-scope refusals
from write-request limits. The fixture documents authenticated write operations
and required path parameters; regressions cover those contracts and explicit
retry suppression. The local executor's intentionally limited scope is documented.

## v0.13.5 - worked writes and per-type approval

The write examples and local fixture exercise object-shaped write responses,
membership read-back, all four writes and failure/cleanup reporting.
Design, source, diagnosis, orchestration, testing, deployment and update skills
advance: four supported handlers, user-only account handlers, approved per-type
capabilities, explicit write dispatch, credential warnings and rollback scope.
The write-candidate eval accepts reviewed agent-authored source plus a structured
failed-write report; CI exercises deterministic positive and negative candidates.
This is local graph/fixture proof, not a hosted build or independent vendor check.

## v0.13.4 - safe write-test targets and completion

`build-and-test` advances to `0.3.13`: group membership tests do not create
groups; shared or unclear sites require safe provider-native targets.
Hosted writes wait for notifications; direct API callers use the existing
bounded evidence-wait protocol without redispatching outstanding writes.
Consolidated reporting covers per-operation outcomes, targets, read-back,
untested operations and cleanup limits. `verify-connector-output` advances to
`0.1.10` with a C1-branded spot-check example. Contract tests and pins advance
together; these checks do not establish live provider behavior.

## v0.13.3 - credential-save and consent boundaries

`deploy-and-activate` advances to `0.3.17`: save missing production credentials
and wait for `CREDENTIALS_ENTERED` before opening the separate production-testing
decision; acceptance waits for the person's confirmation instead. Ordinary
production final validation needs no development-testing consent. Explicit
credential selection is for development reads; C1 selects write-test credentials.
Restore the external get/update tool names and source configuration-key mapping.
Contract regressions and bundle/scenario pins advance together.

## v0.13.2 - catch up merged C1 credential and write-test guidance

Import the tenant-served guide and binding write-target constraints into the
canonical skills.
Sandbox credentials support development reads and writes; production credentials
are used for final validation and activation. Production-only development needs
a separate human-recorded decision, not chat assent or a credential save.
All six server-derived `test_credential_mode` values have explicit routes,
including read-only acceptance and lapsed acceptance. Report per-operation write
evidence and leftovers without claiming independent verification or later cleanup.

The orchestrator, build/test, deployment and update skills advance one patch;
content pins, scenarios and tests advance together. Contract tests prove shipped
guidance and the Tier-0 fixture, not live provider writes or model compliance.

## v0.13.1 - source-spec derivation only

`source-openapi-spec` advances to `0.1.10`: stop and report when no
machine-readable spec exists; do not author one from docs, SDKs, or memory.
Filtering used operations, merging vendor spec files, and mechanical format
conversion are allowed only from authoritative source specs, with each original's
URL and digest and a reproducible derivation script. Paths and schemas cannot be
added from docs. Bundle, scenario, and test pins advance; runtime behavior and
the tenant-served guide are unchanged.

## v0.13.0 - evidence-grounded authoring and OAuth example

All ten skill versions advance. Claims must be grounded in returned response
fields; counts and principal type shapes cannot prove per-record resolution or
stable IDs. Verification names count diagnostics and requests owner spot-checks
instead of inventing inaccessible record/browser evidence. Declines route through
all ten finding classes and guard/basis diagnostics. Source guidance explains
seal-time redaction, explicit child-user typing, URL metadata, and one-base-URL
OAuth expressions. Hosted/BYO paths, credential-form explanations, stage naming
and owner-only rollback are explicit. Scenario versions and whole-file content
pins advance with the guidance and example contract tests.

## v0.12.16 - runtime readiness remedies

`update-and-rollback` advances to `0.2.10`. Readiness codes and exact diagnostics
distinguish routine pre-activation deploy/wait prerequisites from platform-action
blockers. A missing revision pin requires rebuild and test; a real image-binding
mismatch keeps its meaning, with supported redeploy and re-check before first
activation. Missing deployment on an already-activated installation and unresolved
image/floor or unmanaged-deployment blockers need ConductorOne platform action,
without implying that a repair was routed or dispatched.

This supersedes blanket image/floor escalation wording in earlier bundle versions.
Human OWNER activation, evidence, integrity, credential and runtime safety gates
remain unchanged. Content, scenario, test and mount pins advance together.

## v0.12.15 - owner-judged external evidence

Five skills advance one patch: `author-in-app-connector` (`0.3.13`),
`build-and-test` (`0.3.7`), `deploy-and-activate` (`0.3.11`),
`update-and-rollback` (`0.2.9`), and `diagnose-authoring-failure` (`0.1.7`).

Activation requires matching PASS evidence with verdict `accepted` or
`owner_judgment_required`. The latter means not model-judged: mechanical
checks are not waived, and the OWNER decides at activation. The eval prompt
and its locked gate assertion use the same predicate; source descriptions
and scenario/test pins advance with this bundle release.

This supersedes the terminal `owner_judgment_required` handoff described in
v0.12.1 and the accepted-only activation gate described in v0.12.0 below.
Historical entries remain records of their respective bundle versions.

## v0.12.14 - hand-authored capabilities and admitted rotation

`write-connector-source` (`0.2.11`) leads the capabilities row with the
hand-authored document contract instead of defining the file as a CLI's output.
The strict shape and metadata-only rules remain unchanged; the first-draft
hand-authoring sentence and conditional generation aside stay as on main.

`source-openapi-spec` (`0.1.6`) keeps an oversized fetched original in staged
storage, filters inside the program, and writes only the review subset when
the original exceeds the per-write request limit. `update-and-rollback`
(`0.2.8`) permits admitted runtime rotation and stops only on an image/floor
refusal or hold, preserving human-only activation/rollback and one
verification sync.

Content, scenario, and test pins advance with this single bundle release.
Prompt-contract assertions cover the hand-authoring contract, first-draft
expansion reference, staged-file handling, and conditional rotation stop;
runtime behavior and eval scoring are unchanged.

## v0.12.13 - trimming is the normal path for large specs

`source-openapi-spec` (`0.1.5`) defines `openapi.json` as the review subset
(called paths plus their `$ref` closure) produced by a reproducible filter
script, rather than as a fallback when the original exceeds a budget. A new
section tells the agent to explain trimming to the user by what it kept and
how the subset can be verified, and not to cite the 4 MiB recording cap,
upload caps, or the context budget as the reason. A limit is named only when
the trimmed spec or a fetch is actually blocked. Prompt-contract assertions pin
both literals. Content, scenario, and test pins advance with the bundle; eval
scoring is unchanged.

## v0.12.12 - optional pagination selectors

`diagnose-authoring-failure` routes the draft-test `SELECTOR_NOT_FOUND` failure
at a reviewed pagination selector: the vendor usually omits that value on its
last page, so the fix is an explicit `select` entry with `"optional": true` in
`reviewed-ops.json` (replacing a `cursorPath` shorthand), then rebuild and
retest. `write-connector-source` adds the matching pre-upload checklist item.
A prompt-contract assertion pins the new literal.

Two skills advance one patch: `write-connector-source` (`0.2.10`) and
`diagnose-authoring-failure` (`0.1.6`). Content, scenario, and test pins advance
with the bundle; eval scoring is unchanged.

## v0.12.11 - concrete classes and cross-draft tracking

All ten stage skills give concrete error-class examples: the same field failing
extraction with rephrased messages is one class, while auth and schema failures
are different classes. Abandoning a draft and creating a fresh one explicitly
does not reset tracking for the same underlying failure. The three-consecutive-
FAIL backstop, staged SDK field lookups, and all other stop rules are unchanged.
Prompt-contract assertions pin both clarifications and require byte-identical
blocker sections across all ten skills.

Every skill advances one patch: `author-in-app-connector` (`0.3.12`),
`read-authoring-contract` (`0.2.4`), `write-connector-source` (`0.2.9`),
`build-and-test` (`0.3.6`), `deploy-and-activate` (`0.3.10`),
`design-access-model` (`0.1.3`), `source-openapi-spec` (`0.1.4`),
`verify-connector-output` (`0.1.6`), `update-and-rollback` (`0.2.7`), and
`diagnose-authoring-failure` (`0.1.5`). Content, scenario, and test pins advance
with the bundle; eval scoring is unchanged.

## v0.12.10 - revision-line and error-class blockers

All ten stage skills stop after three consecutive validation/runtime FAILs on
one revision line (a draft and its successive source/build revisions), or as
soon as an underlying error class recurs even when the message text changes.
Symptom patches, fresh run/revision IDs, re-uploads, and stage changes do not
reset tracking; only a verified PASS ends the consecutive-FAIL streak.
Before any fix, every diagnostic-named field must be looked up in the staged
SDK declarations, including `runtime.d.ts`, with its surrounding type/contract.
Missing or ambiguous declarations are blockers, not permission to guess.
At the stop, report the class, latest exact error, attempts, declaration evidence,
and blocker rather than continuing to patch. Both draft-test FAIL-reading
sections also forbid silent row filtering, projection removal, or weakened
coverage to obtain PASS.

Every skill advances one patch: `author-in-app-connector` (`0.3.11`),
`read-authoring-contract` (`0.2.3`), `write-connector-source` (`0.2.8`),
`build-and-test` (`0.3.5`), `deploy-and-activate` (`0.3.9`),
`design-access-model` (`0.1.2`), `source-openapi-spec` (`0.1.3`),
`verify-connector-output` (`0.1.5`), `update-and-rollback` (`0.2.6`), and
`diagnose-authoring-failure` (`0.1.4`). Content, scenario, and test pins advance
with the bundle. Prompt-contract assertions cover every skill directory,
including direct deployment invocation, and reject the obsolete per-error rule.
These checks prove shipped prompt content, not live model compliance or
deployed behavior; eval scoring is unchanged.

## v0.12.9 - distinguish tenant calls from host completion

`author-in-app-connector` (`0.3.10`) and `deploy-and-activate` (`0.3.8`)
prohibit tenant/MCP tool calls after mint and before human activation, not
host-required file/terminal writes. The machine-only handoff artifact and run
completion remain allowed, matching the full-mode eval runner. The human-only
activation boundary, chat ID rules, and one verification sync are unchanged.

## v0.12.8 - prose status and action-only handoffs

`author-in-app-connector` (`0.3.9`) and `deploy-and-activate` (`0.3.7`)
keep raw IDs in tool calls rather than repeated chat tables. Chat refers to
objects by display-name markdown links, reports status in prose, and reserves
tables for user-facing data such as proposed operations or test counts.
Handoff links appear only for pending human action: configuring unsaved
credentials or reviewing a revision awaiting activation. The link occupies
one final line after all prose and tables, never inline or in a table, and
activation/review URLs are not repeated after activation.
The eval retains its machine-only `handoff.json` scoring contract and hard stop.
The new `no_raw_ksuid` parity check rejects standalone 27-character base62 IDs
in S11 assistant chat outside inline Markdown link URL destinations; machine
artifacts and tool payloads are exempt. Source and chat checks now share the
parity verdict, so these records are not comparable with earlier six-source-
check records. The Tier-0 fixture exercises a display-name link split across
text deltas; negative cases cover prose/table leaks and visible link labels.
Prompt-contract tests also pin the communication rules. None of this claims
live model compliance or a deployed authoring run.

## v0.12.7 - skeleton-first authoring

`author-in-app-connector` (`0.3.8`) and `write-connector-source` (`0.2.7`)
start with a minimal four-file skeleton, the frozen spec, and exactly one
declared projection. Remaining confirmed resource types wait for the first green
draft test, then expand incrementally with fresh operation review, builds,
and tests before deployment. The capability example matches the one-type start.
The S2 checklist keeps storage-sourced bytes on the hosted transfer route;
multi-type reference examples are explicitly reserved for expansion.

## v0.12.6 - storage-first sourcing and review budgets

`source-openapi-spec` (`0.1.2`) distinguishes source upload admission
(12 MiB/file), recorded artifacts (4 MiB), and model-dependent review/evidence
context (on the order of 1 MB total), not the compiled connector bundle limit.
Direct `web_request` results flow through automatically staged file storage,
byte extraction and hashing, then storage-to-draft transfer without conversation
transit. Permitted out-of-band uploads remain the external-agent fallback.
Preserve `openapi.full.json` and generate review-sized `openapi.json` using a
reproducible filter with transitive references and retained fetch/digest provenance.
P3 requires `spec_budget_bytes` and checks the review-ready spec against its
allocation AND the 4 MiB recording cap. The fixture reserves 512 KiB for the spec;
records are not comparable with the earlier size-only sourcing check.
`build-and-test` (`0.3.4`) carries the hosted storage-transfer path through S2,
including its exit gate; presigned PUTs remain the external/BYO path. Sourcing
also covers denied or inline fetches, the 8 MiB response ceiling, the three-step
tool budget, and digest-bound provenance in `runtime-manifest.json`.

## v0.12.5 - human-only rollback handoff

`update-and-rollback` (`0.2.5`) now follows the activation handoff pattern:
confirm the rollback target, mint an approval URL, and stop for a human tenant
OWNER. The assistant never executes rollback or handles OWNER credentials.
After human completion, it confirms the target is ACTIVE and verifies output.

## v0.12.4 - the itemsPath release

This patch teaches and scores the connector-side page-envelope contract:

- `write-connector-source` adds a checklist item: with `pagination` set, every
  enveloped list request declares `itemsPath` matching its reviewed-ops
  `output_slice`; `result()` receives each page's records array, never the
  envelope.
- The static parity rubric gains a sixth literal check, `itemsPath`, so run
  records from this bundle are not comparable with earlier five-check records.

One body-changed skill advances one patch: `write-connector-source` (`0.2.6`).

## v0.12.3 - the content-pin gate

Each manifest entry now pins the SHA-256 of its entire SKILL.md file. The local
eval gate detects content drift even when the frontmatter and manifest versions
still agree. This closes the gap found reviewing #19, where unbumped body changes
passed all checks. No skill content changed in this release, so all skill
versions remain unchanged.

## v0.12.2 - the typed Output Contract release

This patch narrows two skill bodies to what the scorer and declarations
enforce (CXF-274):

- `source-openapi-spec` types every Output Contract field: `authority_rung`
  is a string naming the rung, `spec_version_checked` is the bare version,
  and `missing_paths` is a non-empty array of literal path templates.
- `write-connector-source` names the `Grant` trap: `provisioningResponse.grant`
  takes the `@baton/types` `Grant` (no `"@type"`), not the proto-shaped
  `sdk-types` one.

Two body-changed skills advance one patch: `source-openapi-spec` (`0.1.1`)
and `write-connector-source` (`0.2.5`).

## v0.12.1 - the docs-alignment release

This patch aligns the existing skill bodies with the current authoring contract:

- Credential gates derive required fields from `config-schema.json`.
- `owner_judgment_required` is a terminal outcome requiring a human handoff.
- The single post-activation verification sync is the ID-stability baseline;
  `verify-connector-output` waits for the next human-run sync or reports pending.
- SOURCES.md uses checkout-relative references without self-SHA, branch pins,
  or historical SDK baseline rows.
- The HTTP example uses `http.v2` with an explicit pagination stopping condition.

Eight body-changed skills advance one patch: `author-in-app-connector` (`0.3.7`),
`read-authoring-contract` (`0.2.2`), `write-connector-source` (`0.2.4`),
`build-and-test` (`0.3.3`), `deploy-and-activate` (`0.3.6`),
`verify-connector-output` (`0.1.4`), `update-and-rollback` (`0.2.4`), and
`diagnose-authoring-failure` (`0.1.3`). `design-access-model` and
`source-openapi-spec` retain their versions because only SOURCES.md changed.

## v0.12.0 - current authoring contract

The current bundle targets the 26-tool tenant MCP surface and teaches four
build-required files plus two test-required frozen files (`openapi.json`,
`reviewed-ops.json`). This supersedes the tool-count and source-file contract
descriptions in the earlier bundle-version entries below.

- Draft testing requires a top-level `connect` entry naming the registered
  HTTP transport (a C1 probe/serve contract, not a runtime directive) and
  typed reviewed operations with `output_slice` on every projection.
- Activation, update, and failure diagnosis require matching PASS evidence
  with `transport_judge_verdict == "accepted"`; non-accepted or missing
  verdicts follow the build-and-test stop rules rather than just re-minting.
- Hosted-only operation review is an S3b step; without review reads are
  GET-only, and source edits invalidate review.
- Credential configuration distinguishes the external API path from the
  human UI path required by the hosted C1AI specialist.
- Verification uses `/admin/connectors/authoring/<catalog_id>`.
- The fictional HTTP example includes the frozen pair; the eval upload and
  evidence instructions match this contract.

Skill versions advance for all seven changed bodies, including the
failure-diagnosis correction. See each skill's SOURCES.md for public sources.

## v0.4.0 - the ten skills

The bundle ships ten skills: the seven prior skills plus three post-funnel
and cross-cutting skills at `0.1.0`:

- `verify-connector-output` - post-11: post-sync verification (counts,
  grant wiring, ID stability against the next human-run sync (or reported pending), UI spot-check).
- `update-and-rollback` - post-activation: same-catalog update flow with
  the image-digest reuse rule, the rotation STOP/escalate limitation, and
  REST-only OWNER-gated rollback.
- `diagnose-authoring-failure` - cross-cutting: symptom -> cause -> fix
  router over the common-failures table, the draft-test FAIL reading, and
  where logs live.

The seven prior skills were unchanged in this release; the bundle version
was `0.4.0`. Each skill's SOURCES.md references in-repo declarations and examples
by checkout-relative path and distinguishes them from tenant-served behavior.

## v0.3.0 — the seven skills

The bundle ships seven skills: the five funnel skills plus two new pre-1
judgment skills at `0.1.0`:

- `design-access-model` — pre-1: access-model design for net-new providers
  (resource types, traits, entitlements, grants, provisioning scope).
- `source-openapi-spec` — pre-1: OpenAPI spec sourcing + the IAM go/no-go
  gate, with park-with-evidence as a success outcome.

The five funnel skills are unchanged; the bundle version is `0.3.0`.

## v0.2.0 — the five funnel skills

The bundle ships five skills, authored against the DSL contract and
the 23-tool tenant MCP surface:

- `author-in-app-connector` — the S0–S11 funnel orchestrator (routing,
  handoff table, human-boundary hard stop).
- `read-authoring-contract` — stage 0: guide read, SDK types, resume check.
- `write-connector-source` — source authoring before S2: the four-file
  source contract (connector.ts, config-schema.json, runtime-schema.json,
  capabilities.json).
- `build-and-test` — stages 2–5, 9–10: upload dance, build, draft test.
- `deploy-and-activate` — stages 6–8, 11: app, provision, configure, deploy,
  mint, handoff.

The funnel skills were grounded in the tenant-served contract and public SDK
declarations. Capability validation is a real metadata contract, not a
presence-only file check; see `write-connector-source/SOURCES.md`.

## Mount contract

`bundle.json` is a **manifest**, not a directory copy: each `skills[]` entry
names a skill and a `path` relative to this directory pointing into
`skills/` (the canonical home). Drivers mount per the manifest -
the manifest indirection is the contract, not a directory copy. The scenario
file selects the bundle via `skillBundle.mode` (`full`) and pins
`skillBundle.version` (`0.13.7`); the runner records both in every run record.

## Content-pin gate and updates

`npm run eval:test` checks every entry's `sha256` against SHA-256 of the **whole
SKILL.md file's raw bytes**, including frontmatter, whitespace, line endings, and
the final newline. There is no decoding or newline normalization before hashing.
This deliberately catches metadata-only edits as well as body edits; SOURCES.md
is not part of this pin. Existing frontmatter/version consistency, content
literals, relative-path resolution, and no self-SHA/branch-pin assertions remain.
These are content digests, not Git commit pins.

After editing a skill, bump its numeric `major.minor.patch` frontmatter version,
then run from the repository root:

```sh
npm run bundle:update
```

The updater refreshes manifest versions and content pins together. For existing
skills, it refuses changed files unless their frontmatter version is greater
than the recorded version. When adding a skill, add the entry with its
frontmatter version and no `sha256`, then run
`npm run bundle:update -- --new <name>` to record and report its first pin.
Repeat `--new <name>` for multiple additions. Missing pins without `--new` are
rejected; the flag declares maintainer intent, not historical provenance.
The updater and eval gate are both git-free.
All entries are validated before writing, and SKILL.md files are left alone.
Unchanged files keep their versions. Also bump the bundle version, update its
scenario/test pins, and add a history entry here as for any bundle release.

The hash is a **drift detector**, not proof of a historical version bump: someone
manually replacing a digest could keep both version strings unchanged. The
guarded updater makes the intended bump-and-pin path the easy path. Unlike a
PR-base diff check, this gate works offline and without Git history in every
local eval run; no fetch depth or pull-request event is required.
