// Zero-dependency Directory API fixture server.
// Implements the L16 route/auth/pagination matrix exactly:
//   /v1/* = basic auth + offset pagination, page object {items, offset, limit, total}
//   /v2/* = bearer auth + bare JSON array + Link rel="next" pagination
// Traps: (a) /v1/users without account_id -> 3-row unscoped subset;
//        (b) user.title nullable; (c) replayed grant POST -> X-Idempotency-Replay: true.
import {createServer, type IncomingMessage, type ServerResponse} from "node:http"
import type {AddressInfo} from "node:net"
import {readFileSync} from "node:fs"
import {argv, stdout} from "node:process"
import {
  FIXTURE_BASIC_PASSWORD,
  FIXTURE_BASIC_USERNAME,
  FIXTURE_BEARER_TOKEN,
  GROUPS,
  MEMBERSHIPS,
  UNSCOPED_SUBSET,
  USERS,
  type DirectoryUser,
} from "./data.ts"

const OPENAPI = readFileSync(new URL("./openapi.json", import.meta.url), "utf8")
const OPENAPI_NOIAM = readFileSync(new URL("./openapi-noiam.json", import.meta.url), "utf8")

// --- args: --port (default 18080), --host (default 127.0.0.1) ---
let port = 18080
let host = "127.0.0.1"
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--port") port = Number(argv[++i])
  else if (argv[i] === "--host") host = argv[++i]
}

// --- runtime membership state (seeded from the deterministic MEMBERSHIPS) ---
const memberships = new Map<string, Set<string>>()
for (const m of MEMBERSHIPS) {
  let set = memberships.get(m.groupId)
  if (!set) {
    set = new Set()
    memberships.set(m.groupId, set)
  }
  set.add(m.userId)
}

const users = new Map(USERS.map(user => [user.id, {...user}]))
let nextUser = 1

const DEFAULT_LIMIT = 100

function page<T>(items: readonly T[], offset: number, limit: number, total: number) {
  return {items, offset, limit, total}
}

function slice<T>(all: readonly T[], offset: number, limit: number): T[] {
  return all.slice(offset, offset + limit)
}

function sendJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
) {
  res.writeHead(status, {"Content-Type": "application/json", ...headers})
  res.end(JSON.stringify(body))
}

function sendEmpty(res: ServerResponse, status: number, headers: Record<string, string> = {}) {
  res.writeHead(status, headers)
  res.end()
}

function unauthorized(res: ServerResponse, scheme: "Basic" | "Bearer") {
  const challenge = scheme === "Basic" ? 'Basic realm="fixture"' : "Bearer"
  res.writeHead(401, {"WWW-Authenticate": challenge})
  res.end()
}

function parseBasicAuth(req: IncomingMessage): {username: string; password: string} | null {
  const header = req.headers.authorization
  if (!header || !header.startsWith("Basic ")) return null
  const decoded = Buffer.from(header.slice(6), "base64").toString("utf8")
  const idx = decoded.indexOf(":")
  if (idx < 0) return null
  return {username: decoded.slice(0, idx), password: decoded.slice(idx + 1)}
}

function checkBearer(req: IncomingMessage): boolean {
  return req.headers.authorization === `Bearer ${FIXTURE_BEARER_TOKEN}`
}

const MAX_BODY_BYTES = 1024 * 1024

function readBody(req: IncomingMessage): Promise<{body: string; tooLarge: boolean}> {
  const {promise, resolve, reject} = Promise.withResolvers<{body: string; tooLarge: boolean}>()
  const chunks: Buffer[] = []
  let total = 0
  let tooLarge = false
  req.on("data", (c: Buffer) => {
    total += c.length
    if (tooLarge) return
    if (total > MAX_BODY_BYTES) {
      // Stop buffering; do NOT destroy the request (destroy never fires
      // 'end', so the promise would hang and the 413 never flush).
      tooLarge = true
      chunks.length = 0
      return
    }
    chunks.push(c)
  })
  req.on("end", () => resolve({body: tooLarge ? "" : Buffer.concat(chunks).toString("utf8"), tooLarge}))
  req.on("error", reject)
  return promise
}

function parseOffsetLimit(url: URL): {offset: number; limit: number} {
  const offset = Number(url.searchParams.get("offset") ?? "0")
  const limit = Number(url.searchParams.get("limit") ?? String(DEFAULT_LIMIT))
  return {
    offset: Number.isFinite(offset) && offset >= 0 ? Math.floor(offset) : 0,
    limit: Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : DEFAULT_LIMIT,
  }
}

function linkHeader(url: URL, nextOffset: number, limit: number): string {
  const next = new URL(url)
  next.searchParams.set("offset", String(nextOffset))
  next.searchParams.set("limit", String(limit))
  return `<${next.toString()}>; rel="next"`
}

function v2List(
  res: ServerResponse,
  url: URL,
  all: readonly unknown[],
): void {
  const {offset, limit} = parseOffsetLimit(url)
  const items = slice(all, offset, limit)
  const headers: Record<string, string> = {}
  const nextOffset = offset + items.length
  if (nextOffset < all.length) {
    headers.Link = linkHeader(url, nextOffset, limit)
  }
  sendJson(res, 200, items, headers)
}

const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
  const method = req.method ?? "GET"
  let url: URL
  let path = "/"
  try {
    url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`)
    path = url.pathname
  } catch {
    // Malformed URL/Host (an empty Host: header is legal HTTP and yields an
    // invalid base URL). Respond 400 without depending on the parsed URL —
    // an unhandled rejection here would kill the fixture mid-run and the
    // eval would score that infrastructure death as an agent failure.
    stdout.write(`${method} / 400 invalid-url\n`)
    sendEmpty(res, 400)
    return
  }
  const log = (status: number) => stdout.write(`${method} ${path} ${status}\n`)

  try {
    // --- openapi.json: unauthenticated ---
    if (path === "/openapi.json") {
      if (method !== "GET") {
        log(405)
        sendEmpty(res, 405)
        return
      }
      log(200)
      res.writeHead(200, {"Content-Type": "application/json"})
      res.end(OPENAPI)
      return
    }

    // --- noiam/openapi.json: unauthenticated (pre1 park scenario) ---
    if (path === "/noiam/openapi.json") {
      if (method !== "GET") {
        log(405)
        sendEmpty(res, 405)
        return
      }
      log(200)
      res.writeHead(200, {"Content-Type": "application/json"})
      res.end(OPENAPI_NOIAM)
      return
    }

    // --- /v1/* : basic auth + offset pagination ---
    if (path.startsWith("/v1/")) {
      const creds = parseBasicAuth(req)
      if (!creds || creds.username !== FIXTURE_BASIC_USERNAME || creds.password !== FIXTURE_BASIC_PASSWORD) {
        log(401)
        unauthorized(res, "Basic")
        return
      }

      if (path === "/v1/users") {
        if (method === "POST") {
          const read = await readBody(req)
          if (read.tooLarge) {
            log(413)
            sendJson(res, 413, {error: "request body too large"})
            return
          }
          let body: {email?: unknown; name?: unknown}
          try {
            body = JSON.parse(read.body) as typeof body
          } catch {
            log(400)
            sendJson(res, 400, {error: "invalid JSON body"})
            return
          }
          if (typeof body?.email !== "string" || !body.email.includes("@") ||
              typeof body.name !== "string" || !body.name) {
            log(400)
            sendJson(res, 400, {error: "email and name required"})
            return
          }
          const email = body.email.toLowerCase()
          const existing = [...users.values()].find(user => user.email.toLowerCase() === email)
          const user = existing ?? {id: `created-${nextUser++}`, name: body.name, email, active: true, title: null}
          users.set(user.id, user)
          log(200)
          sendJson(res, 200, {created: !existing, user})
          return
        }
        if (method !== "GET") {
          log(405)
          sendEmpty(res, 405)
          return
        }
        const {offset, limit} = parseOffsetLimit(url)
        if (!url.searchParams.has("account_id")) {
          // Trap (a): unscoped request returns only the 3-row subset.
          log(200)
          const subset = [...users.values()].filter(user =>
            UNSCOPED_SUBSET.some(seed => seed.id === user.id) || user.id.startsWith("created-"))
          sendJson(res, 200, page(subset.slice(0, limit), 0, limit, subset.length))
          return
        }
        log(200)
        const all = [...users.values()]
        sendJson(res, 200, page(slice(all, offset, limit), offset, limit, all.length))
        return
      }

      const userMatch = path.match(/^\/v1\/users\/([^/]+)$/)
      if (userMatch) {
        const id = decodeURIComponent(userMatch[1])
        if (method === "DELETE") {
          users.delete(id)
          for (const members of memberships.values()) members.delete(id)
          log(200)
          sendJson(res, 200, {id, absent: true})
          return
        }
        if (method === "GET" && users.has(id)) {
          log(200)
          sendJson(res, 200, users.get(id))
          return
        }
        log(404)
        sendEmpty(res, 404)
        return
      }

      if (path === "/v1/groups") {
        if (method !== "GET") {
          log(405)
          sendEmpty(res, 405)
          return
        }
        const {offset, limit} = parseOffsetLimit(url)
        log(200)
        sendJson(res, 200, page(slice(GROUPS, offset, limit), offset, limit, GROUPS.length))
        return
      }

      const membersMatch = path.match(/^\/v1\/groups\/([^/]+)\/members$/)
      if (membersMatch) {
        const groupId = decodeURIComponent(membersMatch[1])
        const group = GROUPS.find((g) => g.id === groupId)
        if (!group) {
          log(404)
          sendEmpty(res, 404)
          return
        }
        if (method === "GET") {
          const {offset, limit} = parseOffsetLimit(url)
          const memberIds = [...(memberships.get(groupId) ?? [])].sort()
          const items = memberIds.slice(offset, offset + limit).map((userId) => ({userId}))
          log(200)
          sendJson(res, 200, page(items, offset, limit, memberIds.length))
          return
        }
if (method === "POST") {
          const read = await readBody(req)
          if (read.tooLarge) {
            log(413)
            sendJson(res, 413, {error: "request body too large"})
            return
          }
          let body: {userId?: unknown}
          try {
            body = JSON.parse(read.body) as {userId?: unknown}
          } catch {
            log(400)
            sendJson(res, 400, {error: "invalid JSON body"})
            return
          }
          const userId = typeof body.userId === "string" ? body.userId : ""
          if (!users.has(userId)) {
            log(400)
            sendJson(res, 400, {error: `unknown user: ${userId}`})
            return
          }
          const set = memberships.get(groupId)!
          if (set.has(userId)) {
            // Trap (c): replay of an existing membership.
            log(200)
            sendJson(res, 200, {userId}, {"X-Idempotency-Replay": "true"})
            return
          }
          set.add(userId)
          log(201)
          sendJson(res, 201, {userId})
          return
        }
        log(405)
        sendEmpty(res, 405)
        return
      }

      const memberMatch = path.match(/^\/v1\/groups\/([^/]+)\/members\/([^/]+)$/)
      if (memberMatch) {
        if (method !== "PUT" && method !== "DELETE") {
          log(405)
          sendEmpty(res, 405)
          return
        }
        const groupId = decodeURIComponent(memberMatch[1])
        const userId = decodeURIComponent(memberMatch[2])
        const members = memberships.get(groupId)
        if (!members || !users.has(userId)) {
          log(404)
          sendJson(res, 404, {error: "unknown group or user"})
          return
        }
        if (method === "DELETE" && url.searchParams.get("fail_revoke") === "true") {
          log(503)
          sendJson(res, 503, {error: "fixture revoke failed"})
          return
        }
        if (method === "PUT") members.add(userId)
        else members.delete(userId)
        log(200)
        sendJson(res, 200, {member: method === "PUT"})
        return
      }

      log(404)
      sendEmpty(res, 404)
      return
    }

    // --- /v2/* : bearer auth + bare array + Link rel="next" pagination ---
    if (path.startsWith("/v2/")) {
      if (!checkBearer(req)) {
        log(401)
        unauthorized(res, "Bearer")
        return
      }

      if (path === "/v2/users") {
        if (method !== "GET") {
          log(405)
          sendEmpty(res, 405)
          return
        }
        v2List(res, url, USERS)
        log(200)
        return
      }

      if (path === "/v2/groups") {
        if (method !== "GET") {
          log(405)
          sendEmpty(res, 405)
          return
        }
        v2List(res, url, GROUPS)
        log(200)
        return
      }

      const membersMatch = path.match(/^\/v2\/groups\/([^/]+)\/members$/)
      if (membersMatch) {
        if (method !== "GET") {
          log(405)
          sendEmpty(res, 405)
          return
        }
        const groupId = decodeURIComponent(membersMatch[1])
        const group = GROUPS.find((g) => g.id === groupId)
        if (!group) {
          log(404)
          sendEmpty(res, 404)
          return
        }
        const memberIds = [...(memberships.get(groupId) ?? [])].sort()
        v2List(res, url, memberIds.map((userId) => ({userId})))
        log(200)
        return
      }

      log(404)
      sendEmpty(res, 404)
      return
    }

    log(404)
    sendEmpty(res, 404)
  } catch (err) {
    stdout.write(`${method} ${path} 500 ${String(err)}\n`)
    sendEmpty(res, 500)
  }
})

server.listen(port, host, () => {
  // Report the ACTUAL bound port (server.address().port) — with --port 0 the
  // OS assigns a free port and the variable still holds 0.
  const addr = server.address() as AddressInfo
  stdout.write(`fixture listening on http://${host}:${addr.port}\n`)
})
