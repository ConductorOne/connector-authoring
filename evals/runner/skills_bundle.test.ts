// skills_bundle.test.ts — unit smoke for the skill bundle (locked D10/E1).
// Covers: frontmatter contract and content pins of the ten SKILL.md files,
// bundle.json path resolution, section markers + line bound, the full-mode scenario parse,
// and the CLI end-to-end record meta for the full-mode Tier-0 run.
import {test} from "node:test"
import assert from "node:assert/strict"
import {execFile} from "node:child_process"
import {promisify} from "node:util"
import {createHash} from "node:crypto"
import {existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from "node:fs"
import {tmpdir} from "node:os"
import {join, resolve, sep} from "node:path"
import {loadScenario} from "./scenario.ts"

const execFileAsync = promisify(execFile)
const RUN = "evals/runner/run.ts"
const BUNDLE = "evals/skills-bundle/bundle.json"
const SKILLS = ["author-in-app-connector", "read-authoring-contract", "write-connector-source", "build-and-test", "deploy-and-activate", "design-access-model", "source-openapi-spec", "verify-connector-output", "update-and-rollback", "diagnose-authoring-failure"]
const VERSION = "0.13.7"

test("credential guidance preserves server-derived modes and human-only production consent", () => {
  const deploy = readFileSync("skills/deploy-and-activate/SKILL.md", "utf8").replace(/\s+/g, " ")
  const modeRules: Record<string, string> = {
    UNSPECIFIED: "no installation or unavailable state; provision or resolve",
    TESTING: "use `credentials: testing` for development reads",
    PRODUCTION_ACCEPTED: "use `credentials: production` for development reads",
    PRODUCTION_ACCEPTED_READ_ONLY: "use `credentials: production` for read tests",
    ACCEPTANCE_LAPSED: "explain that the earlier acceptance no longer applies",
    NONE: "ask for sandbox credentials first",
  }
  for (const [mode, action] of Object.entries(modeRules)) {
    assert.ok(deploy.includes(`\`${mode}\`: ${action}`), `missing credential mode rule: ${mode}`)
  }
  for (const rule of [
    "`test_credential_mode`; this is server-derived",
    "`config_target: testing` (the default)",
    "The same testing set supports read and write tests",
    "Only if the person insists that production is their only option",
    "first with `config_target: production`; end the turn and wait for `CREDENTIALS_ENTERED`",
    "Re-read fresh state, then open `purpose: single_set_acceptance` as a separate decision",
    "wait for the person's confirmation action, not `CREDENTIALS_ENTERED`",
    "chat assent and an agent API call are not recorded acceptance, nor is a credential save",
    "Ordinary production final validation does not require development-testing consent",
    "The trusted form displays the current statement for read-only or write testing",
    "do not quote or paraphrase it in chat",
    "Explicitly select credentials for development reads per the six modes above",
    "Write tests accept no credential selector: C1 chooses the set",
    "`c1_connector_service_get`, then `c1_connector_service_update`",
    "keys must match `config(\"field-name\")` in `connector.ts`",
    "Read-only acceptance never authorizes write tests",
    "Replacing production credentials or adding/replacing testing credentials invalidates old acceptance",
    "Do not claim production read tests are server-refused without consent",
    "omitted `credentials` defaults to production",
    "deduplicate by `config_target` and that set's timestamp",
    "A sandbox PASS or a write-test result is not production final validation",
  ]) assert.ok(deploy.includes(rule), `missing credential boundary: ${rule}`)
  const update = readFileSync("skills/update-and-rollback/SKILL.md", "utf8").replace(/\s+/g, " ")
  assert.ok(update.includes("test_credential_mode"))
  assert.ok(update.includes("Do not invent a `single_set_acceptance` field on Connector"))
  assert.ok(update.includes("request only the affected set"))
})

test("development, write evidence and production final validation remain separate gates", () => {
  const build = readFileSync("skills/build-and-test/SKILL.md", "utf8").replace(/\s+/g, " ")
  for (const rule of [
    "`credentials: testing` and `final_validation: false`",
    "c1_connector_authoring_run_draft_write_test",
    "valid human production-write acceptance",
    "read-only consent cannot satisfy this boundary",
    "never bypass a refusal by changing credentials or targets silently",
    "each operation's status, reason, read-back outcome and `left_behind`",
    "not independent verification of vendor state",
    "never promise later automatic removal",
    "deploy-and-activate's production final-validation gate",
    "After source changes, build a new revision",
  ]) assert.ok(build.includes(rule), `missing test boundary: ${rule}`)
  const deploy = readFileSync("skills/deploy-and-activate/SKILL.md", "utf8").replace(/\s+/g, " ")
  assert.ok(deploy.includes("`credentials: production` and `final_validation: true`"))
  const orchestrator = readFileSync("skills/author-in-app-connector/SKILL.md", "utf8").replace(/\s+/g, " ")
  assert.ok(orchestrator.includes("c1_connector_authoring_run_draft_write_test"))
  assert.ok(orchestrator.includes("pass the binding `required_user_id`"))
  assert.ok(orchestrator.includes("`entitlement_resource_id` (plus `required_entitlement_ids` if specified)"))
  assert.ok(orchestrator.includes("A testing PASS or write-test result cannot satisfy activation"))
})

test("write-test guidance binds safe provider targets and reports untested operations", () => {
  const file = readFileSync("skills/build-and-test/SKILL.md", "utf8").replace(/\s+/g, " ")
  for (const literal of [
    "they do not create or delete groups",
    "only in an isolated disposable sandbox",
    "ask once for a safe nonmember and an editable throwaway group",
    "not proof of isolation",
    "provider-native IDs",
    "a named target is binding",
    "separate recorded consent",
    "PASS with NOT_TESTED operations does not prove those operations worked",
    "reuse step 4's evidence-wait protocol only, not its read-verdict gate",
    "hosted sessions with notifications wait without polling",
    "direct API callers query the full evidence key until `state=COMPLETE` or `EXPIRED`",
    "within the same 5-10s/~10-poll bound",
    "At the bound, report pending; never redispatch an outstanding write test",
    "A write timeout, expiry or ambiguous result may mean the provider changed",
  ]) assert.ok(file.includes(literal), `missing write-test rule: ${literal}`)
  assert.ok(!file.includes("do not poll or redispatch"))
  assert.equal(file.match(/each operation's status, reason, read-back outcome and `left_behind`/g)?.length, 1)
  const verify = readFileSync("skills/verify-connector-output/SKILL.md", "utf8")
  assert.ok(verify.includes("Please spot-check in C1:"))
})

test("write uncertainty requires provider verification and a human leftover decision", () => {
  const build = readFileSync("skills/build-and-test/SKILL.md", "utf8").replace(/\s+/g, " ")
  for (const rule of [
    "read tests may be rerun from the test step",
    "Agents initiate/retry read tests",
    "ask for provider-state verification before any new write test",
    "Do not rerun a write test or its inverse to find out what happened; verify provider state first",
    "Ask the person or vendor admin to verify each leftover and say what they want done",
    "keeping or resetting only in a confirmed-disposable sandbox",
  ]) assert.ok(build.includes(rule), `missing outcome handoff: ${rule}`)
  assert.ok(!build.includes("a failed test re-runs"))
  const expired = readFileSync("skills/build-and-test/SKILL.md", "utf8").split("\n")
    .find(line => line.startsWith("| `state=EXPIRED`"))!
  assert.ok(expired.includes("Read tests may be rerun"))
  assert.ok(expired.includes("For writes, stop and report the uncertainty"))
  const diagnose = readFileSync("skills/diagnose-authoring-failure/SKILL.md", "utf8")
  assert.ok(diagnose.includes("only when C1 failed to return or record the result"))
  assert.ok(diagnose.includes("not merely because a leftover exists"))
  for (const name of ["http-membership", "http-accounts"]) {
    const example = readFileSync(`examples/${name}/README.md`, "utf8")
    assert.ok(example.includes("verify every leftover and say what they want done"))
  }
})

function readBundle(): {version: string; skills: {name: string; version: string; path: string; sha256: string}[]} {
  return JSON.parse(readFileSync(BUNDLE, "utf8")) as {version: string; skills: {name: string; version: string; path: string; sha256: string}[]}
}

function assertContentPin(skill: {name: string; sha256: string}, file: Buffer): void {
  assert.match(skill.sha256 ?? "", /^[0-9a-f]{64}$/, `${skill.name}: missing or malformed SHA-256 content pin`)
  assert.equal(
    createHash("sha256").update(file).digest("hex"),
    skill.sha256,
    `${skill.name}: SKILL.md content changed; bump its frontmatter version and run npm run bundle:update`,
  )
}

// The repo has no YAML dependency: parse the frontmatter block (between the
// first two `---` lines) line by line.
function parseFrontmatter(file: string): Record<string, string> {
  const parts = file.split("---")
  assert.ok(parts.length >= 3, "frontmatter delimiters missing")
  const out: Record<string, string> = {}
  for (const line of parts[1].split("\n")) {
    const m = /^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/.exec(line)
    if (m) out[m[1]] = m[2]
  }
  return out
}

test("(a) each SKILL.md exists with the locked frontmatter contract", () => {
  const bundle = readBundle()
  const bundleVersions: Record<string, string> = Object.fromEntries(bundle.skills.map((s) => [s.name, s.version]))
  for (const name of SKILLS) {
    const file = readFileSync(join("skills", name, "SKILL.md"), "utf8")
    const fm = parseFrontmatter(file)
    assert.equal(fm.name, name, `${name}: frontmatter name must equal the directory name`)
    assert.ok(fm.description, `${name}: frontmatter description missing`)
    assert.ok(fm.description.includes("Use when"), `${name}: description must carry the trigger sentence`)
    assert.ok(fm.description.includes("Do not use when"), `${name}: description must carry the anti-trigger sentence`)
    // bundle.json is the single source for per-skill versions: every bundled
    // skill must carry a version entry, and the SKILL.md frontmatter must
    // match it. Content drift is checked separately below.
    const entryVersion = bundleVersions[name]
    assert.ok(entryVersion !== undefined, `${name}: no version entry in bundle.json`)
    assert.equal(fm.version, entryVersion, `${name}: frontmatter version must equal the bundle.json entry version`)
  }
})

test("(b) every bundle.json path resolves to an existing file", () => {
  const bundle = readBundle()
  assert.equal(bundle.version, VERSION)
  assert.equal(bundle.skills.length, 10)
  assert.deepEqual(bundle.skills.map((s) => s.name), SKILLS)
  const skillsRoot = resolve("skills")
  for (const skill of bundle.skills) {
    const target = resolve("evals/skills-bundle", skill.path)
    assert.ok(target.includes(`/${skill.name}/SKILL.md`), `bundle entry ${skill.name} must point at its own SKILL.md: ${skill.path}`)
    assert.ok(target.startsWith(skillsRoot + sep), `bundle path escapes the skills root: ${skill.path}`)
    assert.ok(existsSync(target), `bundle path does not resolve: ${skill.path}`)
    assert.ok(readFileSync(target, "utf8").length > 0, `bundle path is empty: ${skill.path}`)
  }
})

test("(b2) every SKILL.md matches its whole-file SHA-256 content pin", () => {
  for (const skill of readBundle().skills) {
    assertContentPin(skill, readFileSync(resolve("evals/skills-bundle", skill.path)))
  }
})

test("(b3) content pins reject body-only edits, frontmatter edits, and missing or malformed pins", () => {
  const skill = readBundle().skills[0]
  const file = readFileSync(resolve("evals/skills-bundle", skill.path))
  assert.throws(() => assertContentPin(skill, Buffer.concat([file, Buffer.from("\nUnversioned body edit.\n")])), /content changed/)
  const changedFrontmatter = file.toString("utf8").replace(`version: ${skill.version}`, "version: 99.0.0")
  assert.notEqual(changedFrontmatter, file.toString("utf8"))
  assert.throws(() => assertContentPin(skill, Buffer.from(changedFrontmatter)), /content changed/)
  for (const sha256 of ["", "not-a-hash", skill.sha256.toUpperCase()]) {
    assert.throws(() => assertContentPin({...skill, sha256}, file), /missing or malformed/)
  }
})

// Required content literals per skill.
// Preserve the human-only activation boundary and the single post-activation
// verification sync; keeping marker literals without these rules must fail.
const SKILL_LITERALS: Record<string, string[]> = {
  "author-in-app-connector": [
    "catalog_id", "draft_id", "upload_id", "run_id", "revision_id",
    "app_id", "connector_id", "test_run_id", "deployment_instance_id", "activation_url",
    "Do not redeem the approval token",
    "Do not call `force_sync` before activation or repeat the post-activation verification sync",
    "owns subsequent syncs",
    "write-connector-source",
    "minimal four-file skeleton",
    "Declare exactly one",
    "after the first green draft test",
    "Expand loop",
    "**In-app:**",
    "**BYO/external:**",
    "c1_connector_authoring_update_draft_source_from_vfs",
    "`upload_id` is N/A",
    "| post-activation verification | `verify-connector-output` |",
    "| update / rollback of an active connector | `update-and-rollback` |",
    "| failure diagnosis (any stage) | `diagnose-authoring-failure` |",
    "`transport_judge_verdict` equal to `accepted` or `owner_judgment_required`",
  ],
  "read-authoring-contract": [
    "list_sdk_types_versions", "get_sdk_types", "list_authored_catalog_entries", "list_drafts",
    "runtime_pin_matched", "default_tag",
  ],
  "build-and-test": [
    "required_source_files", "upload_targets", "required_headers", "RUN_STATE_SUCCEEDED", "test_run_id",
    "`transport_judge_verdict` equal to `accepted` or `owner_judgment_required`",
    "**In-app:**",
    "**BYO/external:**",
    "c1_connector_authoring_update_draft_source_from_vfs",
    "external upload has `upload_id`",
  ],
  "deploy-and-activate": [
    "deployment_instance_id", "activation_url", "REVISION_STATUS_ACTIVE", "activation_epoch",
    "SYNC_STATUS_DONE",
    "Do not redeem the approval token",
    "Do not force-sync before activation or repeat the post-activation verification sync",
    "exactly once to verify this activation",
    "human/operator owns subsequent syncs",
    "Do not call `c1_connector_authoring_list_revision_summaries` before the OWNER activates",
    "`transport_judge_verdict` equal to `accepted` or `owner_judgment_required`",
    "Correct the verdict's cause; do not just re-mint",
  ],
  "write-connector-source": [
    "Do not call fetch",
    "is_secret: true",
    "Do not use the secret: spelling",
    "WithExternalID is DEPRECATED",
    "Do not write plaintext secrets into",
    "Do not paste JSON Schema into",
    "transports:",
    "connector.js",
    "CAPABILITY_SYNC",
    "baton-axiomatic capabilities",
    "Hand-author a `c1.connector.v2.ConnectorCapabilities` proto-JSON document",
    "the build rejects any other shape",
    "The OWNER approves declared per-type writes; undeclared writes are refused",
    "not a build requirement and the hosted runtime does not read it",
    "reviewed operations declarations are invalid",
    "not read by the runtime",
    "strictly validated metadata",
    "ticketing.enabled",
    "account_id",
    "user.title",
    "totalPath",
    "itemsPath",
    "newUserResource",
    "user.id",
    "http.v2",
    "Offset pagination requires a stopping condition",
    "config(\"base-url\")",
    "minimal four-file skeleton",
    "exactly one projection",
    "until the first green draft test",
    "re-review changed inputs, rebuild, and retest",
    "copy only",
    "its user slice for the one-projection first draft",
    "hand-author the single-user block below",
    "these are not the raw OpenAPI document",
  ],
  "design-access-model": [
    "TRAIT_USER",
    "TRAIT_GROUP",
    "WithExternalID is DEPRECATED",
    "because the API lacks",
    "source-openapi-spec",
    "write-connector-source",
    "id_compatibility",
    "provisioning",
  ],
  "source-openapi-spec": [
    "262144",
    "1048576",
    "12 MiB (12582912 bytes) per file",
    "not embedded whole",
    "fetch-URL and digest provenance",
    "DIRECT tool. It is unavailable",
    "automatically staged to file storage",
    "never through the",
    "storage-to-draft source transfer",
    "per-write request limit (about 4 MiB per write",
    "leave the original staged file in place",
    "write only that review subset to `openapi.json`",
    "out-of-band source upload",
    "4 MiB",
    "model-dependent",
    "openapi.full.json",
    "reproducible",
    "$ref",
    "spec_budget_bytes",
    "denied before staging",
    "arrives inline rather than staged",
    "roughly three tool steps",
    "at most 8 MiB",
    "digest-bound `runtime-manifest.json`",
    "wc -c",
    "missing_paths",
    "revisit_trigger",
    "vendor_doc",
    "Trimming is the normal path",
    "Do not cite the 4 MiB recording cap",
    "Parking with evidence",
    "authority ladder",
    "STOP if no machine-readable spec exists",
    "Do not write a spec from docs, SDKs, or memory",
    "authoritative source specs by filtering to operations used, merging multiple",
    "vendor spec files, or mechanically converting formats",
    "Every path and schema must come from a source spec; add none from docs",
    "reproducible derivation script",
    "each original's URL/fetch time and SHA-256",
  ],
  "verify-connector-output": [
    "never invent data to make a demo appear complete",
    "SYNC_STATUS_DONE",
    "SYNC_STATUS_RUNNING",
    "terminal status after ~10 polls, STOP and report",
    "data-anomaly auto-pause",
    "significant drop in sync data",
    "sync_disabled",
    "grant_principal_resource_types",
    "per-record resolution as NOT VERIFIED",
    "ID stability",
    "do not trigger another sync here",
    "ID stability NOT VERIFIED",
    "live_counts",
    "Owner UI spot-check",
    "Do not call `c1_connector_service_force_sync` here",
    "subsequent syncs belong to the human/operator",
    "/admin/connector/",
    "renders the authored",
  ],
  "update-and-rollback": [
    "serve image does not match the revision-pinned runtime image",
    "REVISION_STATUS_PREVIOUSLY_ACTIVE",
    "activation_url",
    "verify-connector-output",
    "activation_epoch",
    "image digest",
    "Activation can admit rotation",
    "a digest difference alone is not",
    "`CODE_SERVE_DEPLOYMENT_MISSING` before first activation is a normal prerequisite",
    "`CODE_SERVE_DEPLOYMENT_DELETING` means wait for teardown",
    "`CODE_DEPLOYMENT_OUTSTANDING` and `CODE_ACTIVATION_PENDING`",
    "revision has no pinned runtime image digest",
    "first-activation image mismatch, redeploy through the supported DEPLOY step",
    "a real image-binding mismatch, not a missing-deployment prerequisite",
    "A missing deployment on an already-activated installation",
    "`CODE_DEPLOYMENT_UNMANAGED`, an unresolved `CODE_IMAGE_INCOMPATIBLE`",
    "`CODE_RUNTIME_FLOOR` needs ConductorOne platform action",
    "This needs ConductorOne platform action; I cannot repair it from this session.",
    "tell the human a repair is running when none was dispatched",
    "Do not redeem the approval token",
    "Do not clear runtime fields, call the provisioner directly, or mutate the",
    "evidence is unsatisfied",
    "`transport_judge_verdict` equal to `accepted` or `owner_judgment_required`",
    "Correct the verdict's cause; do not just re-mint",
    "If no ACTIVE row after ~10 polls, STOP and report",
    "no terminal status after ~10 polls, STOP and report",
    "SYNC_STATUS_ERROR",
    "SYNC_STATUS_DISABLED",
    "Do not force-sync before activation or repeat the post-activation verification sync",
    "human/operator owns subsequent syncs",
    "Never read or handle OWNER credentials",
  ],
  "diagnose-authoring-failure": [
    "262144 byte compile limit",
    "1048576 byte limit",
    "is_secret",
    "credential re-entry required",
    "missing type",
    "unregistered transport",
    "ticketing.enabled must be true when ticketing is configured",
    "activation evidence is unsatisfied",
    "`transport_judge_verdict` equal to `accepted` or `owner_judgment_required`",
    "correct the verdict's cause; do not just re-mint",
    "Counts/type shapes",
    "new matching PASS row binds the revision",
    "SELECTOR_NOT_FOUND",
    "Invalid token provided",
    "execution_leg.stats",
    "error_kind",
    "Wait for the draft test as build-and-test",
    "c1_connector_service_get",
    "status.lastError",
  ],
}

test("(c) each SKILL.md carries the locked section markers, content literals, ASCII-only bodies, and stays <= 200 lines", () => {
  for (const name of SKILLS) {
    const file = readFileSync(join("skills", name, "SKILL.md"), "utf8")
    for (const marker of ["## Exit criteria", "## Anti-patterns", "## Blocker protocol"]) {
      assert.ok(file.includes(marker), `${name}: missing section marker ${marker}`)
    }
    for (const literal of SKILL_LITERALS[name]) {
      assert.ok(file.replace(/\s+/g, " ").includes(literal), `${name}: missing locked literal ${literal}`)
    }
    assert.ok(/^[\x00-\x7F]*$/.test(file), `${name}: body must be ASCII-only (locked body contract)`)
    assert.ok(file.split("\n").length <= 200, `${name}: exceeds the 200-line bound`)
  }
})

test("(c2) rollback preserves the human-only handoff boundary", () => {
  const file = readFileSync("skills/update-and-rollback/SKILL.md", "utf8")
  const rollback = file.split("## Rollback")[1]?.split("## Exit criteria")[0]
  assert.ok(rollback, "missing rollback section")
  for (const sentinel of ["c1_connector_authoring_mint_approval_token", "activation_url", "HARD STOP", "human tenant OWNER", "verify-connector-output"]) {
    assert.ok(rollback.includes(sentinel), `rollback: missing boundary sentinel ${sentinel}`)
  }
  for (const forbidden of ["/api/v1/connector-authoring/rollbacks", "OWNER bearer token"]) {
    assert.ok(!file.includes(forbidden), `update-and-rollback: forbidden agent execution instruction ${forbidden}`)
  }
})

test("(c2a) capabilities lead with hand authoring and rotation stops only on refusal or hold", () => {
  const source = readFileSync("skills/write-connector-source/SKILL.md", "utf8")
  const row = source.split("\n").find((line) => line.startsWith("| `capabilities.json` |"))
  assert.ok(row, "missing capabilities contract row")
  assert.ok(row.startsWith("| `capabilities.json` | build | Hand-author a "), "capabilities row must lead with the hand-authoring contract")
  assert.ok(!row.includes("baton-axiomatic"), "capabilities row must not depend on local generation")
  assert.ok(source.includes("For the first draft, hand-author the single-user block below;\nthe multi-type `examples/http/capabilities.json` is for the expand loop."), "first-draft hand-authoring and expansion guidance must remain")
  assert.ok(!source.includes("grants nothing at runtime"))
  for (const name of ["CAPABILITY_RESOURCE_DELETE", "provisioning.grant", "provisioning.createAccount", "resourceLifecycle.delete"]) assert.ok(source.includes(name))
  const design = readFileSync("skills/design-access-model/SKILL.md", "utf8")
  for (const value of ["four write handlers", "user type only", "missing inverse go to the app owner"]) assert.ok(design.includes(value))
  const diagnose = readFileSync("skills/diagnose-authoring-failure/SKILL.md", "utf8")
  for (const value of ["write_test", "grpc_code", "left_behind", "TARGET_NOT_READABLE", "REFUSED_BY_C1"]) assert.ok(diagnose.includes(value))
  const update = readFileSync("skills/update-and-rollback/SKILL.md", "utf8")
  for (const stale of [
    "Rotation STOP (known limitation)",
    "STOP if the digests differ",
    "Do not reuse the managed runtime instance when the image digest does not",
  ]) {
    assert.ok(!update.includes(stale), `must not stop on admitted rotation: ${stale}`)
  }
})

test("(c3) orchestrator and deployment keep raw IDs out of chat and handoff links action-only", () => {
  for (const name of ["author-in-app-connector", "deploy-and-activate"]) {
    const file = readFileSync(join("skills", name, "SKILL.md"), "utf8")
    const prose = file.replace(/\s+/g, " ")
    for (const literal of [
      "Keep IDs in tool calls, not chat",
      "Refer to objects by display name with a markdown link when available, not by raw ID",
      "Report progress and status in prose",
      "Use tables only for user-facing data",
      "Show a handoff link only when a human must act now",
      "`Configure credentials` while credentials are unsaved",
      "`Review revision` while activation is pending",
      "Never show a handoff link merely for navigation",
      "single trailing line at the very end of the output, after all prose and tables",
      "never inline or inside a table",
      "Never re-print activation or review URLs after activation",
      "no tenant/MCP tool calls after mint before activation, no redemption",
      "Host-required file/terminal writes (the machine handoff artifact and run completion) are excepted",
    ]) {
      assert.ok(prose.includes(literal), `${name}: missing communication rule ${literal}`)
    }
    for (const forbidden of ["handoff table", "all 10 handoff fields", "except the handoff write", "no tool calls after mint", "make no tool call after mint"]) {
      assert.ok(!prose.includes(forbidden), `${name}: obsolete handoff instruction ${forbidden}`)
    }
    assert.ok(prose.includes("per Session communication"), `${name}: activation handoff must use the link rules`)
  }
})

test("(c4) every stage skill stops on revision-line FAILs or recurring error classes and reads staged declarations", () => {
  const names = readdirSync("skills").filter(name => existsSync(join("skills", name, "SKILL.md")))
  assert.deepEqual(names.sort(), [...SKILLS].sort(), "every stage skill must be included in the bundle contract")
  const protocols = new Set<string>()
  for (const name of names) {
    const file = readFileSync(join("skills", name, "SKILL.md"), "utf8")
    const section = file.split("## Blocker protocol")[1]?.split("\n## ")[0]
    assert.ok(section, `${name}: missing blocker protocol`)
    protocols.add(section)
    const protocol = section.replace(/\s+/g, " ")
    for (const literal of [
      "one revision line (a draft and its successive source/build revisions)",
      "stop after 3 consecutive FAILs",
      "Only a verified PASS ends that FAIL streak",
      "stop as soon as any error class recurs, even when the text changes",
      "Classify by underlying cause, not message text",
      "the same field failing extraction with rephrased messages is one class",
      "an auth failure and a schema failure are different classes",
      "Symptom patches, re-uploads, fresh run/revision IDs, and stage changes do not reset tracking",
      "abandoning the draft and creating a fresh one does not reset tracking for the same underlying failure",
      "Before any fix, grep the staged SDK declarations (including `runtime.d.ts`) for every field a diagnostic names",
      "read its type and surrounding contract",
      "If unavailable or ambiguous, stop rather than guess",
      "report the error class, exact latest error text, failed attempts, declaration evidence, and blocker",
      "do not retry or patch past it",
    ]) {
      assert.ok(protocol.includes(literal), `${name}: missing blocker rule ${literal}`)
    }
    for (const forbidden of ["after 2 failed", "same error remains unchanged", "cycles on the same error"]) {
      assert.ok(!file.replace(/\s+/g, " ").includes(forbidden), `${name}: obsolete per-error blocker rule ${forbidden}`)
    }
  }
  assert.equal(protocols.size, 1, "all stage skills must carry a byte-identical blocker protocol")
})

test("(c5) draft-test FAIL reading forbids silent row filtering or coverage weakening", () => {
  for (const name of ["build-and-test", "diagnose-authoring-failure"]) {
    const file = readFileSync(join("skills", name, "SKILL.md"), "utf8")
    const reading = file.split("## Draft-test FAIL reading")[1]?.split("\n## ")[0]?.replace(/\s+/g, " ")
    assert.ok(reading, `${name}: missing draft-test FAIL reading`)
    for (const literal of [
      "Do not silently filter out rows, drop declared projections, or weaken coverage",
      "fix the mapping or report the blocker",
      "Blocker protocol",
    ]) {
      assert.ok(reading.includes(literal), `${name}: missing FAIL-reading rule ${literal}`)
    }
  }
})

test("(c6) all skills ground claims in returned evidence, never counts-only record claims", () => {
  const orchestrator = readFileSync("skills/author-in-app-connector/SKILL.md", "utf8")
  for (const literal of ["tool response field in this session", "NOT VERIFIED", "Never turn counts or type shapes into per-record claims", "a presence flag is not content validation"]) {
    assert.ok(orchestrator.includes(literal), `orchestrator: missing evidence-grounding contract ${literal}`)
  }
  for (const name of SKILLS.filter(name => name !== "author-in-app-connector")) {
    const file = readFileSync(join("skills", name, "SKILL.md"), "utf8")
    assert.ok(file.includes("Follow the evidence-grounding rule in `author-in-app-connector` (Session communication)."), `${name}: missing shared grounding-rule pointer`)
  }
  for (const stage of ["SCOPE", "SKELETON-BUILD", "CONNECT", "SKELETON-TEST", "EXPAND", "DEPLOY + HANDOFF", "VERIFY"]) {
    assert.ok(orchestrator.includes(`| ${stage} |`), `missing served-stage equivalence ${stage}`)
  }
  const verify = readFileSync("skills/verify-connector-output/SKILL.md", "utf8")
  for (const literal of ["c1_connector_sync_diagnostics_service_get_sync_status", "shape_summary", "grant_principal_resource_types", "per-record resolution as NOT VERIFIED", "ID stability NOT VERIFIED", "in-app agent has no browser", "owner check pending", "skips them at uplift"]) {
    assert.ok(verify.includes(literal), `verify: missing evidence limit ${literal}`)
  }
  for (const stale of ["GATE: no\n   dangling principal", "GATE: IDs unchanged", "GATE: resources and grants visible"]) {
    assert.ok(!verify.includes(stale), `verify: unsupported gate ${stale}`)
  }
})

test("(c7) diagnostics route all finding classes without inventing a missing class", () => {
  const diagnose = readFileSync("skills/diagnose-authoring-failure/SKILL.md", "utf8")
  for (const name of ["ID_FIELD_MISSING", "ENVELOPE_MISMATCH", "PAGINATION_INCONSISTENT", "TOTAL_MISMATCH", "VENDOR_ERROR", "PARENT_MISMATCH", "RECORD_MALFORMED", "SPEC_MISMATCH", "SIDE_EFFECT", "OTHER"]) {
    assert.ok(diagnose.includes(`| \`${name}\` |`), `missing decline route ${name}`)
  }
  for (const name of ["build-and-test", "diagnose-authoring-failure"]) {
    const file = readFileSync(join("skills", name, "SKILL.md"), "utf8")
    for (const literal of ["transport_judge_diagnostics", "GUARD_REJECTION", "EVIDENCE_ERROR_OBJECT_IN_SUCCESS", "decline_basis", "operation_id", "finding_class", "EXPIRED", "Do not drop operations to shrink evidence"]) {
      assert.ok(file.includes(literal), `${name}: missing diagnostic rule ${literal}`)
    }
  }
  assert.ok(diagnose.includes("never fabricate an absent class"))
  for (const stale of ["- `ConnectionOK`", "- `HostCallOK`", "- The runtime image digest matches"]) {
    assert.ok(!diagnose.includes(stale), `unsupported returned-field claim ${stale}`)
  }
})

test("(c8) redaction, operation typing, path labels and credential form explanations stay explicit", () => {
  const source = readFileSync("skills/write-connector-source/SKILL.md", "utf8")
  const row = source.split("\n").find(line => line.startsWith("| `reviewed-ops.json` |"))
  assert.ok(row?.includes("`resource_type`"))
  for (const literal of ["Recommend `resource_type`", "typing is optional except at review for child operations", "resolves to an explicit user schema", "redacted:<opaque>", "REDACTION_DEGRADED", "seal time", "Hash-by-default", "bare `config(\"base-url\")`", "strings.concat", "stringField.suggestedValue", "WELL_KNOWN_STRING_URI", "fixed-host vendors with a sourced URL", "use `placeholder` for per-instance vendors", "other SDK default fields are reserved"]) {
    assert.ok(source.includes(literal), `source: missing typing/redaction/config rule ${literal}`)
  }
  for (const name of ["author-in-app-connector", "build-and-test", "deploy-and-activate", "source-openapi-spec"]) {
    const file = readFileSync(join("skills", name, "SKILL.md"), "utf8")
    assert.match(file, /(?:\*\*|### )In-app/)
    assert.match(file, /(?:\*\*|### )BYO\/external/)
  }
  const deploy = readFileSync("skills/deploy-and-activate/SKILL.md", "utf8").replace(/\s+/g, " ")
  for (const literal of ["Before opening a credential form, say in one sentence which field and why", "fresh draft-test evidence names an `AUTH_OR_SCOPE` failure", "an auth failure is returned in this session via `status.lastError`", "a stored value fails the field's own rules", "Explain that evidence first", "Hand off to `verify-connector-output`"]) {
    assert.ok(deploy.includes(literal), `deploy: missing form/handoff rule ${literal}`)
  }
  assert.ok(!deploy.includes("Rule stated verbatim: served guide wins on conflict"))
  const productionRoute = readFileSync("skills/diagnose-authoring-failure/SKILL.md", "utf8").split("\n").find(line => line.startsWith("| Production sync `Invalid token provided`"))
  assert.ok(productionRoute?.includes("auth failure returned in this session via `status.lastError`"))
  assert.ok(productionRoute?.includes("Explain which field and why before reopening"))
  const antiPatterns = deploy.split("## Anti-patterns")[1]?.split("## Blocker protocol")[0]
  assert.ok(antiPatterns?.includes("auth failure returned in this session via `status.lastError`"))
  assert.ok(antiPatterns?.includes("first explain"))
})

test("(d) the full-mode scenario parses with mode full and the two pinned scenarios keep their locked modes", () => {
  const full = loadScenario("evals/scenarios/tier1-directory-full.json")
  assert.equal(full.skillBundle.mode, "full")
  assert.equal(full.skillBundle.version, VERSION)
  assert.equal(full.id, "tier1-directory-full")
  const none = loadScenario("evals/scenarios/tier1-directory.json")
  assert.equal(none.skillBundle.mode, "none")
  const guideOnly = loadScenario("evals/scenarios/tier1-directory-guide-only.json")
  assert.equal(guideOnly.skillBundle.mode, "guide-only")
})

test("(d2) a full-mode scenario pinning a version other than bundle.json's throws", () => {
  const dir = mkdtempSync(join(tmpdir(), "skills-bundle-"))
  try {
    const scenario = JSON.parse(readFileSync("evals/scenarios/tier1-directory-full.json", "utf8")) as Record<string, unknown>
    scenario.skillBundle = {...(scenario.skillBundle as Record<string, unknown>), version: "9.9.9"}
    const bad = join(dir, "tier1-directory-full-bad.json")
    writeFileSync(bad, JSON.stringify(scenario))
    assert.throws(() => loadScenario(bad), /does not match/)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test("(e) CLI end-to-end: full-mode Tier-0 run exits 0 and the record meta carries the bundle mode", async () => {
  const dir = mkdtempSync(join(tmpdir(), "skills-bundle-"))
  try {
    let code: number
    let stdout: string
    let stderr: string
    try {
      const res = await execFileAsync(
        "node",
        ["--experimental-strip-types", RUN, "--scenario", "evals/scenarios/tier1-directory-full.json", "--driver", "tier0", "--out", dir],
        {cwd: process.cwd(), timeout: 120_000},
      )
      code = 0
      stdout = res.stdout
      stderr = res.stderr
    } catch (err) {
      const e = err as {code?: number; stdout?: string; stderr?: string}
      code = e.code ?? 1
      stdout = e.stdout ?? ""
      stderr = e.stderr ?? ""
    }
    assert.equal(code, 0, `run.ts exited ${code}; stderr=${stderr}`)
    assert.ok(stdout.includes("record:"), `expected a record line, got stdout=${stdout}`)
    const records = readdirSync(dir).filter((f) => f.endsWith(".jsonl"))
    assert.equal(records.length, 1, `expected exactly one record, got ${records.join(", ")}`)
    const lines = readFileSync(join(dir, records[0]), "utf8").trim().split("\n")
    const meta = JSON.parse(lines[0]) as Record<string, unknown>
    assert.equal(meta.skill_bundle_mode, "full")
    assert.equal(meta.skill_bundle_version, VERSION)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test("(f) every skill's SOURCES.md references in-repo content by resolvable relative path without self-SHA or branch pins", () => {
  const skillsRoot = resolve("skills")
  for (const name of SKILLS) {
    const sourcesPath = join(skillsRoot, name, "SOURCES.md")
    assert.ok(existsSync(sourcesPath), `missing SOURCES.md: ${name}`)
    const content = readFileSync(sourcesPath, "utf8")
    assert.ok(content.length > 0, `empty SOURCES.md: ${name}`)
    // Relative paths are the canonical in-repo reference; no immutable-release row is required.
    // Release tags exist for declaration consumers, not for skill provenance.
    // Self-SHA pins are stale by construction; branch pins are mutable.
    assert.doesNotMatch(content, /connector-authoring\/tree\/[0-9a-f]{7,40}\b/, `${name}: SOURCES.md contains a self-SHA pin`)
    assert.doesNotMatch(content, /connector-authoring\/tree\/main\b/, `${name}: SOURCES.md contains a mutable branch pin`)
    const relativePaths = [...content.matchAll(/\.\.\/\.\.\/[^\s`),|]+/g)]
    assert.ok(relativePaths.length > 0, `${name}: SOURCES.md does not reference in-repo content by relative path`)
    for (const [relativePath] of relativePaths) {
      const path = relativePath.replace(/[^/]*[*?{\[].*$/, "")
      assert.ok(existsSync(resolve(skillsRoot, name, path)), `${name}: SOURCES.md path does not resolve: ${relativePath}`)
    }
  }
})
