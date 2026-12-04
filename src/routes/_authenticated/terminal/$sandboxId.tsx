import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, CircleStop } from "lucide-react";
import { PageHeading } from "@/components/cloudnet/app-shell";
import { TerminalPanel } from "@/components/cloudnet/terminal-panel";
import { Button } from "@/components/ui/button";
import { sandboxDetailQueryOptions } from "@/lib/cloudnet-queries";

export const Route = createFileRoute("/_authenticated/terminal/$sandboxId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(sandboxDetailQueryOptions(params.sandboxId)),
  head: ({ params }) => ({ meta: [
    { title: `Browser terminal ${params.sandboxId.slice(0, 8)} — CloudNet` },
    { name: "description", content: "Use your real Linux sandbox through CloudNet’s full-page browser terminal." },
    { property: "og:title", content: "Browser terminal — CloudNet" },
    { property: "og:description", content: "A full-page, owner-protected browser terminal for a real CloudNet Linux sandbox." },
    { property: "og:type", content: "website" },
    { property: "twitter:card", content: "summary" },
  ] }),
  component: TerminalPage,
});

function TerminalPage() {
  const { sandboxId } = Route.useParams();
  const { data } = useSuspenseQuery(sandboxDetailQueryOptions(sandboxId));
  const sandbox = data.sandbox;

  return (
    <div>
      <Link to="/sandboxes/$sandboxId" params={{ sandboxId }} className="mb-5 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" />Sandbox details</Link>
      <PageHeading eyebrow="Live workspace" title={sandbox.name} description="Your real Linux terminal on CloudNet. Reconnect at any time to open a fresh, secure terminal session." />
      {sandbox.status === "running" ? <TerminalPanel sandboxId={sandbox.id} sandboxName={sandbox.name} /> : (
        <section className="surface-panel flex min-h-80 flex-col items-center justify-center rounded-2xl p-8 text-center">
          <CircleStop className="size-8 text-muted-foreground" />
          <h2 className="mt-5 text-lg font-semibold">This sandbox is {sandbox.status}</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">Start the sandbox from its details page before opening the terminal.</p>
          <Button asChild className="mt-6"><Link to="/sandboxes/$sandboxId" params={{ sandboxId }}>Open sandbox details</Link></Button>
        </section>
      )}
    </div>
  );
}
