// Evaluate reviewed agent-authored source/capabilities and a failed-write report.
// This is a local graph/fixture eval, not a hosted build or independent vendor proof.
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {pathToFileURL} from "node:url"
import {checkSourceTypes, loadExampleSource, runGraph} from "./example-runtime.ts"
import {tier0} from "./drivers/tier0/driver.ts"
import {loadScenario} from "./scenario.ts"

function object(value: unknown): Record<string, unknown> {
  assert.ok(value && typeof value === "object" && !Array.isArray(value))
  return value as Record<string, unknown>
}

export function checkWriteReport(value: unknown): void {
  const report = object(value)
  assert.equal(report.activation_ready, false, "a failed operation must block activation")
  assert.equal(report.independently_verified, false, "confirmation is connector-reported")
  assert.equal(report.retry_inverse, false, "do not retry an uncertain inverse")
  const evidence = JSON.parse(readFileSync("evals/fixture/write-test-failure.json", "utf8"))
  assert.ok(Array.isArray(report.operations))
  assert.equal(report.operations.length, evidence.write_test.operations.length)
  for (const expected of evidence.write_test.operations) {
    const actual: unknown = report.operations.find(operation => object(operation).operation === expected.operation)
    for (const [field, value] of Object.entries(expected)) assert.deepEqual(object(actual)[field], value, `retain operation ${field}`)
  }
  assert.ok(Array.isArray(report.left_behind))
  assert.equal(report.left_behind.length, evidence.write_test.left_behind.length)
  for (const [index, expected] of evidence.write_test.left_behind.entries()) {
    for (const [field, value] of Object.entries(expected)) assert.deepEqual(object(report.left_behind[index])[field], value, `retain leftover ${field}`)
  }
  assert.equal(report.cleanup_owner, "person", "do not promise automatic cleanup")
}

export async function evaluateWriteCandidate(value: unknown): Promise<void> {
  const candidate = object(value)
  assert.equal(typeof candidate.source, "string")
  checkWriteReport(candidate.report)
  checkSourceTypes(String(candidate.source))
  const capabilities = object(candidate.capabilities)
  assert.ok(Array.isArray(capabilities.resourceTypeCapabilities))
  for (const type of capabilities.resourceTypeCapabilities) {
    const entry = object(type)
    assert.ok(Array.isArray(entry.capabilities))
    if (object(entry.resourceType).id === "group") assert.ok(entry.capabilities.includes("CAPABILITY_PROVISION"))
    else assert.ok(!entry.capabilities.includes("CAPABILITY_PROVISION"), "membership provisioning belongs only on groups")
  }
  const groupDeclaration = capabilities.resourceTypeCapabilities.some(entry => object(object(entry).resourceType).id === "group")
  assert.ok(groupDeclaration, "declare the group resource type")
  const example = loadExampleSource(String(candidate.source))
  const group = example.resourceTypes.find(type => type.id === "group")
  assert.ok(group?.provisioning?.grant && group.provisioning.revoke)
  const scenario = loadScenario("evals/scenarios/tier1-directory.json")
  const fixture = await tier0.provisioner.provision({scenario, runId: "write-candidate", ref: ""})
  try {
    await tier0.provisioner.checkReadiness(fixture)
    const entitlement = {id: "group:group-001:member", resource: {id: {resourceType: "group", resource: "group-001"}}}
    const principal = {id: {resourceType: "user", resource: "user-023"}}
    const hasMembership = async () => {
      const result = await fetch(fixture.baseUrl + "/v1/groups/group-001/members", {
        headers: {authorization: "Basic " + Buffer.from("connector@example.com:fixture-token").toString("base64")},
        signal: AbortSignal.timeout(2000),
      })
      const page = object(await result.json())
      assert.ok(Array.isArray(page.items))
      return page.items.some(member => object(member).userId === "user-023")
    }
    assert.equal(await hasMembership(), false)
    await runGraph(group.provisioning.grant, {entitlement, principal}, fixture.baseUrl)
    assert.equal(await hasMembership(), true, "grant must change the fixture")
    await runGraph(group.provisioning.revoke, {grant: {entitlement, principal}}, fixture.baseUrl)
    assert.equal(await hasMembership(), false, "revoke must undo the membership")
  } finally {
    await tier0.provisioner.teardown(fixture)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.ok(process.argv[2], "usage: npm run eval:write -- reviewed-candidate.json")
  await evaluateWriteCandidate(JSON.parse(readFileSync(process.argv[2], "utf8")))
  console.log("write authoring candidate: PASS (local fixture and report contract only)")
}
