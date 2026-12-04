<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## CloudNet architecture

- Use TanStack Start server functions and server routes rather than Express; the hosted runtime requires bundled serverless handlers.
- Keep the infrastructure SDK in server-only modules and sanitize its errors; private API credentials must not reach the browser.
- Reserve sandbox resources through the authenticated database RPC, then mutate infrastructure records server-side after owner or admin verification; browser writes could forge provider IDs and bypass isolation.
- Keep roles in the protected user_roles table and quotas in profile fields editable only by privileged server operations; profile edits must not grant privileges.
- Embed the provider's web terminal using a port-scoped, one-hour signed URL issued only after active-account and sandbox-owner verification; this provides a real PTY without exposing the provider API key. Keep signed URLs in component memory, out of logs and persistent storage.
- Keep infrastructure sessions for API command execution and on-demand polling; never manufacture Linux output or resource measurements.
