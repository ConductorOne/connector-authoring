import {accountResponse, annotations, resourceResponse} from "@baton/helpers"
import {
    config,
    connector,
    http,
    node,
    type PublicConfigField,
    resourceType,
    scope,
    type SecretConfigField,
    slot,
    walk,
} from "@baton/runtime"
import {newUserResource} from "@baton/types"

type DirectoryUser = {id: string; name: string; email: string; active: boolean}
type CreateResult = {created: boolean; user: DirectoryUser}
type DeleteResult = {id: string; absent: boolean}

const directory = http.v2({
    baseUrl: config("base-url") as PublicConfigField<string, "base-url">,
    auth: {
        type: "basic",
        username: config("account-email") as PublicConfigField<string, "account-email">,
        password: config("api-token") as SecretConfigField<string, "api-token">,
    },
    headers: {Accept: "application/json"},
})

// Creation and sync must identify the same account by the provider's stable ID.
function userResource(user: DirectoryUser) {
    return newUserResource(user.name, "user", user.id, {
        status: {status: user.active ? "STATUS_ENABLED" : "STATUS_DISABLED"},
        accountType: "ACCOUNT_TYPE_HUMAN",
        login: user.email,
        emails: [{address: user.email, isPrimary: true}],
        profile: user,
    })
}

const userRow = slot<DirectoryUser>()
const listUsers = node({
    outputs: {userRow},
    run: () => directory.GET({
        path: "/v1/users",
        itemsPath: ["items"],
        pagination: {
            kind: "offset",
            offsetParam: "offset",
            pageSizeParam: "limit",
            pageSize: 100,
            startAtPath: ["offset"],
            maxResultsPath: ["limit"],
            totalPath: ["total"],
        },
    }),
    result: ({response}) =>
        (response as readonly DirectoryUser[]).map((user) => ({userRow: user})),
})

const users = walk({
    nodes: [listUsers],
    from: {userRow},
    to: ({userRow}) => userResource(userRow),
})

function validUserId(id: string) {
    return typeof id === "string" && /^[A-Za-z0-9_-]+$/.test(id)
}

const creation = slot<CreateResult>()
const createUser = node({
    inputs: {info: scope.provisioning.account.info},
    outputs: {creation},
    run: ({info}) => directory.POST({
        path: "/v1/users",
        headers: {"Content-Type": "application/json"},
        body: {email: info.login, name: info.profile?.name ?? info.login},
        retry: false,
    }),
    result: ({response}) => {
        const result = response as CreateResult
        if (typeof result?.created !== "boolean" || !validUserId(result.user?.id)) {
            throw new Error("Expected an account ID and creation state")
        }
        return {creation: result}
    },
})

const createAccount = walk({
    nodes: [createUser],
    from: {creation},
    to: ({creation}) => {
        const resource = userResource(creation.user)
        // Never present an existing account as a newly created cleanup target.
        return creation.created
            ? accountResponse.success({resource})
            : accountResponse.alreadyExists({resource})
    },
})

const absent = slot<boolean>()
const deleteUser = node({
    inputs: {id: scope.delete.resourceId},
    outputs: {absent},
    run: ({id}) => {
        if (id.resourceType !== "user" || !validUserId(id.resource)) {
            throw new Error("Expected a directory user ID")
        }
        return directory.DELETE({path: `/v1/users/${id.resource}`, retry: false})
    },
    result: ({id, response}) => {
        const result = response as DeleteResult
        if (result?.id !== id.resource || result.absent !== true) {
            throw new Error("Directory did not confirm the requested account is absent")
        }
        return {absent: true}
    },
})

const deleteAccount = walk({
    nodes: [deleteUser],
    from: {absent},
    to: () => resourceResponse.delete({}),
})

const userType = resourceType({
    id: "user",
    displayName: "User",
    traits: ["TRAIT_USER"],
    annotations: [annotations.skipEntitlementsAndGrants()],
    resources: users,
    provisioning: {
        createAccount: {
            walk: createAccount,
            supportedCredentialOptions: ["CAPABILITY_DETAIL_CREDENTIAL_OPTION_NO_PASSWORD"],
            preferredCredentialOption: "CAPABILITY_DETAIL_CREDENTIAL_OPTION_NO_PASSWORD",
            schema: {name: {displayName: "Name", type: "string", required: false}},
        },
    },
    resourceLifecycle: {delete: deleteAccount},
})

export default connector({
    metadata: {
        displayName: "Directory API",
        description: "Sync, create and delete directory accounts.",
    },
    transports: {directory},
    resourceTypes: [userType],
})
