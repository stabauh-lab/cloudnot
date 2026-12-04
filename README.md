# CloudNet

CloudNet provides real Linux sandboxes, authenticated lifecycle management, Daytona's browser terminal, and a file manager.

## Development

```sh
bun install
bun run dev
bun run test
```

## Deployment

1. Keep Lovable Cloud connected; it supplies authentication, the database, and server configuration.
2. Save `DAYTONA_API_KEY` in Project Settings → Secrets. Never use a `VITE_` prefix for private credentials.
3. Enable email/password authentication. Keep email confirmation enabled.
4. Create the administrator account with the designated email and confirm it before using `/admin`.
5. Publish from Lovable, then test signup, sign-in, creation, commands, files, and deletion on the published URL.
6. Check authentication redirect URLs if confirmation or password reset does not return to the published app.

The app uses TanStack Start instead of Express because the hosting environment runs bundled serverless handlers, not an Express listener. React, TypeScript, Tailwind, and the official infrastructure SDK are used.

## Account and quota protections

Default account allocation is two sandboxes, four total vCPU, eight GiB memory, ten GiB disk, and three creations per hour. Database resource reservations lock the profile row to prevent simultaneous creations from bypassing limits. Browser clients cannot modify provider IDs, resource allocations, ownership, or infrastructure status. Roles are stored separately from editable profile details.

The customer-facing plan has no automatic charges. **The app owner still pays any infrastructure-provider and Lovable Cloud costs.** Account allocation quotas are not a monthly compute-credit budget. Configure spending limits on the infrastructure account before opening public signup at scale.

## First-party sandbox API

These endpoints require an app-owned bearer session and verify the caller through the same server authentication and ownership checks as the UI:

- `POST /api/sandboxes/` — create
- `GET /api/sandboxes/` — own sandbox list
- `GET /api/sandboxes/:id` — own sandbox details
- `POST /api/sandboxes/:id/start`, `/stop`, `/restart`
- `DELETE /api/sandboxes/:id`
- `POST /api/sandboxes/:id/execute` — starts a real asynchronous command
- `GET /api/sandboxes/:id/files?path=.`

These are first-party app endpoints, not a delegated third-party integration API. Never give users instructions to copy session tokens to external tools.

## Current operational boundaries

- The browser embeds Daytona's real web terminal on port 22222. Only an active sandbox owner can request its port-scoped signed URL; links expire after one hour and Reconnect issues a fresh link. No private provider API key is sent to the browser.
- The terminal supports interactive shell input and process interruption through the provider's PTY. Reconnecting opens a terminal connection; shell-state restoration follows the provider's behavior.
- File transfers are limited to 5 MB; text editing uses UTF-8.
- Resource allocation is read from real infrastructure. Metrics unavailable from the provider are shown as unavailable rather than invented.
- Admin lists currently show at most 1,000 accounts and sandbox records; production-scale pagination and global aggregate reporting are still needed above that size.
- The Linux image choices are validated image references; account/provider availability and image build support can vary.
- A published-runtime soak test, billing/credit exhaustion handling, and broader multi-user security tests remain necessary before describing this as production-ready at scale.

## Verified in the editor

A temporary test account created a real Debian sandbox, ran `uname -a`, wrote and edited a real file, confirmed file contents through the UI, stopped and restarted the sandbox, and deleted it. The mobile dashboard fit a 390-pixel viewport. Resource quota unit tests and routing tests passed.

The replacement Daytona web terminal was verified in a newly created 10 GiB sandbox: `tty` returned `/dev/pts/0` through the embedded terminal. The database returned a 10 GiB account quota, the mobile page had no horizontal overflow, all seven quota/routing tests passed, and the test sandbox was deleted.
