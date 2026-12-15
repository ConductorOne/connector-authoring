# Connector examples

Choose the smallest example that matches your API. Each connector directory
stands alone. The `.example` hosts are fictional; no live API is included.

| Start here | What it demonstrates |
| --- | --- |
| [Static](./static/) | Map local users, groups, roles and grants. Compile only; no hosted test contract. |
| [HTTP directory](./http/) | Sync users, groups and memberships with basic auth and offset pagination. Listing grants does not change membership. |
| [Group membership](./http-membership/) | Grant and revoke access to an existing group, then check membership. |
| [Account lifecycle](./http-accounts/) | Create a passwordless user, handle duplicates and delete by returned ID. |
| [OAuth client credentials](./oauth-client-credentials/) | Sync users with a token URL and audience derived from one base URL. |

## Choose a credential flow

- [Testing and production](./testing-and-production.md) (recommended): develop
  against a sandbox, then validate the finished revision against production.
- [Production-only testing](./production-only-testing.md) (exception): what a
  signed-in person must decide when no sandbox is available.

For hosted or external authoring, read the tenant's `get_authoring_guide` and
use `get_sdk_types` to identify compatible declarations. Tool names here omit
`c1_connector_authoring_`. Use examples and declarations from the same release
tag or a reviewed compatible commit. The served guide and tool descriptions
win if they differ from these examples.

Run `npm run typecheck` after [installing dependencies](../README.md#typechecking).
It checks TypeScript, not your schemas, credentials, permissions or API behavior.
