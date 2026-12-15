import {annotations, entitlementId, grantId, provisioningResponse} from "@baton/helpers"
import {
    config,
    connector,
    http,
    node,
    type OffsetQueryPaginationSpecV2,
    type PublicConfigField,
    resourceType,
    type RuntimeGrant,
    scope,
    type SecretConfigField,
    slot,
    walk,
} from "@baton/runtime"
import {
    newGroupResource,
    newResourceId,
    newUserResource,
    type Entitlement,
    type PrincipalResource,
    type ResourceTypeReference,
    TRAIT_USER,
} from "@baton/types"

type DirectoryUser = {id: string; name: string; email: string; active: boolean}
type DirectoryGroup = {id: string; name: string}
type DirectoryMember = {userId: string}

// These casts give opaque config references the public or secret types required
// by the transport. Keep them aligned with the corresponding fields in both
// configuration schemas; values are resolved only by the hosted runtime.
const baseUrl = config("base-url") as PublicConfigField<string, "base-url">
const accountEmail = config("account-email") as PublicConfigField<string, "account-email">
const apiToken = config("api-token") as SecretConfigField<string, "api-token">

const directory = http.v2({
    baseUrl,
    auth: {type: "basic", username: accountEmail, password: apiToken},
    headers: {Accept: "application/json"},
})

const offsetPagination = {
    kind: "offset" as const,
    offsetParam: "offset",
    pageSizeParam: "limit",
    pageSize: 100,
    startAtPath: ["offset"] as const,
    maxResultsPath: ["limit"] as const,
    // v2 requires an explicit stopping condition; this API reports total rows.
    totalPath: ["total"] as const,
} satisfies OffsetQueryPaginationSpecV2

const userRow = slot<DirectoryUser>()
const groupRow = slot<DirectoryGroup>()
const memberRow = slot<DirectoryMember>()

const listUsers = node({
    outputs: {userRow},
    run: () =>
        directory.GET({
            path: "/v1/users",
            pagination: offsetPagination,
            itemsPath: ["items"],
        }),
    result: ({response}) =>
        (response as readonly DirectoryUser[]).map((user) => ({userRow: user})),
})

const listGroups = node({
    outputs: {groupRow},
    run: () =>
        directory.GET({
            path: "/v1/groups",
            pagination: offsetPagination,
            itemsPath: ["items"],
        }),
    result: ({response}) =>
        (response as readonly DirectoryGroup[]).map((group) => ({groupRow: group})),
})

const listGroupMembers = node({
    inputs: {group: scope.resource},
    outputs: {memberRow},
    // This constructs a request descriptor from graph input; it does not
    // perform HTTP in connector code.
    run: ({group}) =>
        directory.GET({
            path: `/v1/groups/${encodeURIComponent(group.id)}/members`,
            pagination: offsetPagination,
            itemsPath: ["items"],
        }),
    result: ({response}) =>
        (response as readonly DirectoryMember[]).map((member) => ({memberRow: member})),
})

const userGrantableTo: readonly ResourceTypeReference[] = [
    {
        id: "user",
        displayName: "User",
        traits: [TRAIT_USER],
        annotations: [annotations.skipEntitlementsAndGrants()],
    },
]

const users = walk({
    nodes: [listUsers],
    from: {userRow},
    to: ({userRow: user}) =>
        newUserResource(user.name, "user", user.id, {
            status: {status: user.active ? "STATUS_ENABLED" : "STATUS_DISABLED"},
            accountType: "ACCOUNT_TYPE_HUMAN",
            login: user.email,
            emails: [{address: user.email, isPrimary: true}],
            profile: user,
        }),
})

const groups = walk({
    nodes: [listGroups],
    from: {groupRow},
    to: ({groupRow: group}) =>
        newGroupResource(group.name, "group", group.id, {profile: group}),
})

const MEMBER_SLUG = "member"

const groupEntitlements = walk({
    from: {group: scope.resource},
    to: ({group}) => ({
        id: entitlementId("group", group.id, MEMBER_SLUG),
        displayName: `${group.displayName} Member`,
        description: `Member of the ${group.displayName} group`,
        purpose: "PURPOSE_VALUE_ASSIGNMENT" as const,
        grantableTo: userGrantableTo,
        slug: MEMBER_SLUG,
    }),
})

const groupGrants = walk({
    nodes: [listGroupMembers],
    from: {group: scope.resource, memberRow},
    to: ({group, memberRow: member}): RuntimeGrant => ({
        id: grantId(entitlementId("group", group.id, MEMBER_SLUG), "user", member.userId),
        entitlement: {id: entitlementId("group", group.id, MEMBER_SLUG)},
        principal: {id: newResourceId("user", member.userId)},
    }),
})

const userType = resourceType({
    id: "user",
    displayName: "User",
    traits: ["TRAIT_USER"],
    annotations: [annotations.skipEntitlementsAndGrants()],
    resources: users,
})

// Write only the same group membership that the read graph emits. A grant ID
// is not a vendor path: take the two resource IDs from the request instead.
function membershipPath(entitlement: Entitlement, principal: PrincipalResource) {
    const group = entitlement.resource.id
    const user = principal.id
    if (group.resourceType !== "group" || user.resourceType !== "user" ||
        entitlement.id !== entitlementId("group", group.resource, MEMBER_SLUG) ||
        !/^[A-Za-z0-9_-]+$/.test(group.resource) || !/^[A-Za-z0-9_-]+$/.test(user.resource)) {
        throw new Error("Expected a directory group membership and user")
    }
    return `/v1/groups/${group.resource}/members/${user.resource}`
}

type MembershipResult = {member: boolean}

function requireMembership(response: unknown, expected: boolean) {
    const rows = response as readonly MembershipResult[]
    if (rows.length !== 1 || rows[0].member !== expected) {
        throw new Error("Directory did not return the requested membership state")
    }
    return true
}

const added = slot<boolean>()
const addMember = node({
    inputs: {entitlement: scope.entitlement, principal: scope.principal},
    outputs: {added},
    run: ({entitlement, principal}) => directory.PUT({
        path: membershipPath(entitlement, principal),
        retry: false,
    }),
    result: ({response}) => ({added: requireMembership(response, true)}),
})

const grant = walk({
    nodes: [addMember],
    from: {added, entitlement: scope.entitlement, principal: scope.principal},
    to: ({entitlement, principal}) => provisioningResponse.grant({
        grants: [{
            id: grantId(entitlement.id, "user", principal.id.resource),
            entitlement,
            principal,
        }],
    }),
})

const removed = slot<boolean>()
const removeMember = node({
    inputs: {grant: scope.grant},
    outputs: {removed},
    run: ({grant}) => directory.DELETE({
        path: membershipPath(grant.entitlement, grant.principal),
        retry: false,
    }),
    result: ({response}) => ({removed: requireMembership(response, false)}),
})

const revoke = walk({
    nodes: [removeMember],
    from: {removed},
    to: () => provisioningResponse.revoke({}),
})

const groupType = resourceType({
    id: "group",
    displayName: "Group",
    traits: ["TRAIT_GROUP"],
    resources: groups,
    entitlements: groupEntitlements,
    grants: groupGrants,
    provisioning: {grant, revoke},
})

export default connector({
    metadata: {
        displayName: "Directory API",
        description: "Sync users and groups and manage group memberships.",
    },
    transports: {directory},
    resourceTypes: [userType, groupType],
})
