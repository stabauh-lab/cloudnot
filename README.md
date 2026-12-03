# CloudNet

CloudNet provides real Linux sandboxes, authenticated lifecycle management, stateful browser command sessions, and a file manager.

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

Default account allocation is two sandboxes, four total vCPU, eight GiB memory, twenty GiB disk, and three creations per hour. Database resource reservations lock the profile row to prevent simultaneous creations from bypassing limits. Browser clients cannot modify provider IDs, resource allocations, ownership, or infrastructure status. Roles are stored separately from editable profile details.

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

- Terminal commands execute in a persistent infrastructure session. This is a command console, not a full PTY: programs requiring an interactive TTY and Ctrl+C process interruption are not supported yet.
- Output polling continues while the console is mounted. Background processes can persist in the sandbox, but reconnecting does not restore a currently displayed command's output stream.
- File transfers are limited to 5 MB; text editing uses UTF-8.
- Resource allocation is read from real infrastructure. Metrics unavailable from the provider are shown as unavailable rather than invented.
- Admin lists currently show at most 1,000 accounts and sandbox records; production-scale pagination and global aggregate reporting are still needed above that size.
- The Linux image choices are validated image references; account/provider availability and image build support can vary.
- A published-runtime soak test, billing/credit exhaustion handling, full PTY support, and broader multi-user security tests remain necessary before describing this as production-ready at scale.

## Verified in the editor

A temporary test account created a real Debian sandbox, ran `uname -a`, wrote and edited a real file, confirmed file contents through the UI, stopped and restarted the sandbox, and deleted it. The mobile dashboard fit a 390-pixel viewport. Resource quota unit tests and routing tests passed.
