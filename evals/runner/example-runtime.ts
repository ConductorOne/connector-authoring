// Local graph/HTTP harness for public examples, not a hosted runtime.
// Execute actual node callbacks: paginated results are record arrays;
// non-paginated results are the parsed body, without array wrapping.
import {readFileSync} from "node:fs"
import {runInNewContext} from "node:vm"
import {resolve} from "node:path"
import ts from "typescript"

type Fields = Record<string, unknown>
type Request = {method: string; path: string; retry?: boolean; headers?: Record<string, string>; body?: unknown;
  query?: Record<string, string>; itemsPath?: string[]; pagination?: {offsetParam: string}}
export type Graph = {nodes?: GraphNode[]; from: Record<string, symbol | string>; to: (args: Fields) => unknown}
type GraphNode = {inputs?: Record<string, string>; outputs: Record<string, symbol>;
  run: (args: Fields) => Request; result: (args: Fields) => Fields | Fields[]}
export type Example = {resourceTypes: {id: string; resources: Graph; entitlements?: Graph; grants?: Graph;
  provisioning?: {grant?: Graph; revoke?: Graph; createAccount?: {walk: Graph}}; resourceLifecycle?: {delete?: Graph}}[]}

function record(value: unknown): Fields {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected a JSON object")
  return value as Fields
}

export function checkSourceTypes(source: string): void {
  const filename = resolve("examples/__write_eval_candidate__.ts")
  const config = ts.readConfigFile("tsconfig.json", ts.sys.readFile)
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"))
  const options = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd()).options
  const host = ts.createCompilerHost(options)
  const original = host.getSourceFile.bind(host)
  host.getSourceFile = (path, version, onError, createNew) => resolve(path) === filename
    ? ts.createSourceFile(filename, source, version, true) : original(path, version, onError, createNew)
  const errors = ts.getPreEmitDiagnostics(ts.createProgram([filename], {...options, noEmit: true}, host))
  if (errors.length) throw new Error(errors.map(error => ts.flattenDiagnosticMessageText(error.messageText, "\n")).join("\n"))
}

export function loadExample(name: string): Example {
  return loadExampleSource(readFileSync(`examples/${name}/connector.ts`, "utf8"))
}

// Like running a local test, this executes source code. It is not a security
// sandbox: review candidate source before passing it to the eval.
export function loadExampleSource(source: string): Example {
  const scope = {resource: "resource", entitlement: "entitlement", principal: "principal", grant: "grant",
    delete: {resourceId: "resourceId"}, provisioning: {account: {info: "accountInfo"}}}
  const identity = <T>(value: T) => value
  const id = (...parts: string[]) => parts.join(":")
  const resource = (displayName: string, resourceType: string, value: string, extra: Fields) =>
    ({displayName, id: {resourceType, resource: value}, ...extra})
  const modules: Record<string, unknown> = {
    "@baton/runtime": {scope, config: (key: string) => ({config: key}), slot: () => Symbol(),
      connector: identity, resourceType: identity, node: identity, walk: identity,
      http: {v2: (options: {headers?: Record<string, string>}) =>
        Object.fromEntries(["GET", "POST", "PUT", "DELETE"].map(method =>
          [method, (request: Omit<Request, "method">) =>
            ({...request, method, headers: {...options.headers, ...request.headers}})]))}},
    "@baton/types": {TRAIT_USER: "TRAIT_USER", newResourceId: (resourceType: string, value: string) => ({resourceType, resource: value}),
      newUserResource: resource, newGroupResource: resource},
    "@baton/helpers": {annotations: {skipEntitlementsAndGrants: () => ({})}, entitlementId: id, grantId: id,
      provisioningResponse: {grant: identity, revoke: identity}, resourceResponse: {delete: identity},
      accountResponse: {success: (value: Fields) => ({status: "created", ...value}),
        alreadyExists: (value: Fields) => ({status: "alreadyExists", ...value})}},
  }
  const compiled = ts.transpileModule(source, {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020},
  }).outputText
  // Collect the graph from checked-in examples or caller-reviewed candidates.
  // The caller must review source before execution; this VM is not a sandbox.
  const exports: {default?: Example} = {}
  runInNewContext(compiled, {exports, require: (module: string) => {
    if (!(module in modules)) throw new Error(`Unexpected example import: ${module}`)
    return modules[module]
  }, encodeURIComponent})
  if (!exports.default) throw new Error("Example did not export a connector")
  return exports.default
}

export async function runGraph(graph: Graph, input: Fields, baseUrl: string): Promise<unknown> {
  const slots = new Map<symbol, unknown>()
  for (const node of graph.nodes ?? []) {
    const args = Object.fromEntries(Object.entries(node.inputs ?? {}).map(([key, source]) => [key, input[source]]))
    const request = node.run(args)
    const url = new URL(request.path, baseUrl)
    if (url.origin !== new URL(baseUrl).origin) throw new Error("Example eval requests must stay on the local fixture")
    if (request.method !== "GET" && request.retry !== false) throw new Error("Example writes must disable retries")
    for (const [key, value] of Object.entries(request.query ?? {})) url.searchParams.set(key, value)
    const records: unknown[] = []
    let response: unknown
    for (let page = 0; page < 20; page++) {
      const result = await fetch(url, {method: request.method,
        headers: {authorization: "Basic " + Buffer.from("connector@example.com:fixture-token").toString("base64"),
          "Content-Type": "application/json", ...request.headers},
        body: request.body === undefined ? undefined : JSON.stringify(request.body), signal: AbortSignal.timeout(2000)})
      if (!result.ok) throw new Error(`Directory HTTP ${result.status}: ${await result.text()}`)
      response = await result.json()
      if (!request.pagination) break
      const envelope = record(response)
      const items = (request.itemsPath ?? []).reduce<unknown>((value, key) => record(value)[key], response)
      records.push(...(Array.isArray(items) ? items : [items]))
      const {offset, limit, total} = envelope
      if (typeof offset !== "number" || typeof limit !== "number" || typeof total !== "number") throw new Error("Invalid fixture page")
      if (offset + limit >= total) { response = records; break }
      if (page === 19) throw new Error("Example pagination did not terminate")
      url.searchParams.set(request.pagination.offsetParam, String(offset + limit))
    }
    const result = node.result({...args, response})
    if (Array.isArray(result)) {
      // Read examples have one projection node. Exercise every returned row.
      return result.map(row => graph.to(Object.fromEntries(Object.entries(graph.from).map(([key, slot]) =>
        [key, typeof slot === "string" ? input[slot] : row[Object.keys(node.outputs).find(name => node.outputs[name] === slot)!]]))))
    }
    for (const [key, slot] of Object.entries(node.outputs)) slots.set(slot, result[key])
  }
  return graph.to(Object.fromEntries(Object.entries(graph.from).map(([key, source]) =>
    [key, typeof source === "string" ? input[source] : slots.get(source)])))
}
