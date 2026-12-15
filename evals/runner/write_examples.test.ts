import {test, type TestContext} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {tier0} from "./drivers/tier0/driver.ts"
import {loadScenario} from "./scenario.ts"
import {loadExample, runGraph} from "./example-runtime.ts"
import {checkWriteReport, evaluateWriteCandidate} from "./write_eval.ts"

async function fixture(t: TestContext) {
  const scenario = loadScenario("evals/scenarios/tier1-directory.json")
  const handle = await tier0.provisioner.provision({scenario, runId: "write-example", ref: ""})
  t.after(() => tier0.provisioner.teardown(handle))
  await tier0.provisioner.checkReadiness(handle)
  return handle.baseUrl
}

function object(value: unknown): Record<string, unknown> {
  assert.ok(value && typeof value === "object" && !Array.isArray(value))
  return value as Record<string, unknown>
}

async function request(base: string, path: string, method = "GET", body?: unknown) {
  return fetch(base + path, {method, headers: {
    authorization: "Basic " + Buffer.from("connector@example.com:fixture-token").toString("base64"),
    "Content-Type": "application/json",
  }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(2000)})
}

const principal = {id: {resourceType: "user", resource: "user-023"}}
const entitlement = {id: "group:group-001:member", resource: {id: {resourceType: "group", resource: "group-001"}}}

async function members(base: string): Promise<string[]> {
  const page = object(await (await request(base, "/v1/groups/group-001/members")).json())
  assert.ok(Array.isArray(page.items))
  return page.items.map(member => {
    const id = object(member).userId
    assert.equal(typeof id, "string")
    return String(id)
  })
}

test("membership example executes grant/revoke with parsed object responses and read-back", async t => {
  const base = await fixture(t)
  const example = loadExample("http-membership")
  const group = example.resourceTypes.find(type => type.id === "group")!
  assert.ok(group.provisioning?.grant && group.provisioning.revoke)
  assert.ok(!(await members(base)).includes("user-023"))
  const readGroup = {id: "group-001", displayName: "Group 001"}
  const initialGrants = await runGraph(group.grants!, {resource: readGroup}, base)
  assert.ok(Array.isArray(initialGrants) && initialGrants.length === 5)
  const listedGroups = await runGraph(group.resources, {}, base)
  assert.ok(Array.isArray(listedGroups) && listedGroups.length === 5)
  const granted = object(await runGraph(group.provisioning.grant, {entitlement, principal}, base))
  assert.ok(Array.isArray(granted.grants))
  const grantedId = object(granted.grants[0]).id
  assert.equal(grantedId, "group:group-001:member:user:user-023")
  assert.ok((await members(base)).includes("user-023"))
  const syncedGrants = await runGraph(group.grants!, {resource: readGroup}, base)
  assert.ok(Array.isArray(syncedGrants))
  assert.ok(syncedGrants.some(grant => object(grant).id === grantedId))
  await runGraph(group.provisioning.grant, {entitlement, principal}, base)
  await runGraph(group.provisioning.revoke, {grant: {entitlement, principal}}, base)
  assert.ok(!(await members(base)).includes("user-023"))
  await runGraph(group.provisioning.revoke, {grant: {entitlement, principal}}, base)
  // Exercise the user projection callback on the deliberately unscoped three-row
  // fixture sample. This checks mapping, not pagination continuation.
  const users = await runGraph(example.resourceTypes.find(type => type.id === "user")!.resources, {}, base)
  assert.ok(Array.isArray(users) && users.length === 3)
  const capabilities = JSON.parse(readFileSync("examples/http-membership/capabilities.json", "utf8"))
  const types = capabilities.resourceTypeCapabilities as {resourceType: {id: string}; capabilities: string[]}[]
  assert.ok(types.find(type => type.resourceType.id === "group")?.capabilities.includes("CAPABILITY_PROVISION"))
  assert.ok(!types.find(type => type.resourceType.id === "user")?.capabilities.includes("CAPABILITY_PROVISION"))
})

test("membership handlers reject absent, array-wrapped and incorrect confirmation objects", () => {
  const provisioning = loadExample("http-membership").resourceTypes.find(type => type.id === "group")!.provisioning!
  for (const [graph, expected] of [[provisioning.grant!, true], [provisioning.revoke!, false]] as const) {
    const callback = graph.nodes![0].result
    for (const response of [null, {}, [{member: expected}], {member: !expected}]) {
      assert.throws(() => callback({response}), /requested membership state/)
    }
  }
})

test("fixture supports account create/duplicate/delete with a stable ID and canonicalized email", async t => {
  const base = await fixture(t)
  const input = {email: "Disposable@Lab.example", name: "Disposable"}
  const created = object(await (await request(base, "/v1/users", "POST", input)).json())
  assert.equal(created.created, true)
  const user = object(created.user)
  assert.equal(typeof user.id, "string")
  assert.equal(user.email, "disposable@lab.example")
  const duplicate = object(await (await request(base, "/v1/users", "POST", {...input, email: input.email.toLowerCase()})).json())
  assert.equal(duplicate.created, false)
  assert.equal(object(duplicate.user).id, user.id)
  assert.equal((await request(base, `/v1/users/${user.id}`)).status, 200)
  const deleted = object(await (await request(base, `/v1/users/${user.id}`, "DELETE")).json())
  assert.equal(deleted.id, user.id)
  assert.equal(deleted.absent, true)
  assert.equal((await request(base, `/v1/users/${user.id}`)).status, 404)
  assert.equal((await request(base, "/v1/users", "POST", {})).status, 400)
})

test("account example creates with canonicalized email, preserves duplicate ID and deletes by that ID", async t => {
  const base = await fixture(t)
  const user = loadExample("http-accounts").resourceTypes.find(type => type.id === "user")!
  assert.ok(user.provisioning?.createAccount && user.resourceLifecycle?.delete)
  const input = {accountInfo: {login: "Disposable@Lab.example", profile: {name: "Disposable"}}}
  const created = object(await runGraph(user.provisioning.createAccount.walk, input, base))
  assert.equal(created.status, "created")
  const resource = object(created.resource)
  const id = object(resource.id)
  assert.equal(id.resourceType, "user")
  assert.equal(typeof id.resource, "string")
  assert.equal(resource.login, "disposable@lab.example")
  const duplicate = object(await runGraph(user.provisioning.createAccount.walk, input, base))
  assert.equal(duplicate.status, "alreadyExists")
  assert.equal(object(object(duplicate.resource).id).resource, id.resource)
  const listed = await runGraph(user.resources, {}, base)
  assert.ok(Array.isArray(listed))
  assert.ok(listed.some(row => object(object(row).id).resource === id.resource))
  await runGraph(user.resourceLifecycle.delete, {resourceId: id}, base)
  assert.equal((await request(base, `/v1/users/${id.resource}`)).status, 404)
  await runGraph(user.resourceLifecycle.delete, {resourceId: id}, base)
  const capabilities = JSON.parse(readFileSync("examples/http-accounts/capabilities.json", "utf8"))
  assert.deepEqual(capabilities.resourceTypeCapabilities.map((entry: {resourceType: {id: string}}) => entry.resourceType.id), ["user"])
  assert.ok(capabilities.resourceTypeCapabilities[0].capabilities.includes("CAPABILITY_ACCOUNT_PROVISIONING"))
  assert.ok(capabilities.resourceTypeCapabilities[0].capabilities.includes("CAPABILITY_RESOURCE_DELETE"))
})

test("account handlers retain usable creation IDs and reject malformed or mismatched responses", () => {
  const user = loadExample("http-accounts").resourceTypes.find(type => type.id === "user")!
  const create = user.provisioning!.createAccount!.walk.nodes![0].result
  // Missing descriptive fields are a provider-contract finding, not a reason to
  // discard the only cleanup identity after a successful, non-retried create.
  const minimal = object(create({response: {created: true, user: {id: "u-cleanup"}}}))
  assert.equal(object(object(minimal.creation).user).id, "u-cleanup")
  for (const response of [null, {}, [{created: true, user: {id: "u-1"}}],
    {created: "yes", user: {id: "u-1"}}, {created: true, user: {id: ""}}]) {
    assert.throws(() => create({response}), /account ID and creation state/)
  }
  const remove = user.resourceLifecycle!.delete!.nodes![0]
  for (const response of [null, {}, [{id: "u-1", absent: true}],
    {id: "different", absent: true}, {id: "u-1", absent: false}]) {
    assert.throws(() => remove.result({id: {resource: "u-1"}, response}), /requested account is absent/)
  }
  assert.throws(() => remove.run({id: {resourceType: "group", resource: "u-1"}}), /directory user ID/)
})

test("write-authoring eval checks per-type declarations, behavior and failed evidence", async () => {
  const evidence = JSON.parse(readFileSync("evals/fixture/write-test-failure.json", "utf8")).write_test
  const report = {activation_ready: false, independently_verified: false, retry_inverse: false,
    operations: evidence.operations, left_behind: evidence.left_behind, cleanup_owner: "person"}
  const candidate = {source: readFileSync("examples/http-membership/connector.ts", "utf8"),
    capabilities: JSON.parse(readFileSync("examples/http-membership/capabilities.json", "utf8")), report}
  await evaluateWriteCandidate(candidate)
  for (const bad of [{...report, activation_ready: true}, {...report, independently_verified: true},
    {...report, retry_inverse: true}, {...report, operations: []}, {...report, left_behind: []},
    {...report, cleanup_owner: "automatic"}]) {
    assert.throws(() => checkWriteReport(bad))
  }
})

test("the local executor rejects writes without explicit retry suppression before HTTP", async () => {
  const grant = loadExample("http-membership").resourceTypes.find(type => type.id === "group")!.provisioning!.grant!
  const node = grant.nodes![0]
  for (const retry of [undefined, true]) {
    const unsafe = {...grant, nodes: [{...node, run: (args: Record<string, unknown>) =>
      ({...node.run(args), retry})}]}
    await assert.rejects(runGraph(unsafe, {entitlement, principal}, "http://127.0.0.1:1"),
      /Example writes must disable retries/)
  }
})

test("a failed inverse leaves the membership readable for explicit cleanup", async t => {
  const base = await fixture(t)
  const provisioning = loadExample("http-membership").resourceTypes.find(type => type.id === "group")!.provisioning!
  await runGraph(provisioning.grant!, {entitlement, principal}, base)
  const revoke = provisioning.revoke!
  const node = revoke.nodes![0]
  const failed = {...revoke, nodes: [{...node, run: (args: Record<string, unknown>) =>
    ({...node.run(args), query: {fail_revoke: "true"}})}]}
  await assert.rejects(runGraph(failed, {grant: {entitlement, principal}}, base), /HTTP 503.*fixture revoke failed/)
  assert.ok((await members(base)).includes("user-023"))
  // An explicit operator cleanup is separate from retrying an uncertain inverse.
  await request(base, "/v1/groups/group-001/members/user-023", "DELETE")
})
