import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Box, Cpu, FolderTree, LockKeyhole, TerminalSquare } from "lucide-react";
import { CloudNetLogo } from "@/components/cloudnet/logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "CloudNet — Linux cloud workspace" },
    { name: "description", content: "Access real Linux sandboxes, a browser terminal, and your sandbox files in CloudNet." },
    { property: "og:title", content: "CloudNet — Linux cloud workspace" },
    { property: "og:description", content: "Your secure Linux cloud workspace with transparent resource limits." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: WorkspaceEntry,
});

function WorkspaceEntry() {
  return <div className="min-h-screen bg-background">
    <header className="mx-auto flex h-20 max-w-6xl items-center justify-between border-b border-border px-5 sm:px-8"><CloudNetLogo /><Button variant="outline" asChild><Link to="/auth">Sign in</Link></Button></header>
    <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-20">
      <div className="mb-10"><p className="mb-3 flex items-center gap-2 text-xs font-semibold text-primary"><TerminalSquare className="size-4" />PERSONAL WORKSPACE</p><h1 className="text-4xl font-extrabold sm:text-5xl">CloudNet</h1><p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground">Your real Linux environments, terminal sessions, and files—all in one secure workspace.</p></div>
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <section className="rounded-lg border border-border bg-card/40">
          <div className="flex items-center gap-3 border-b border-border p-5"><Box className="size-5 text-primary" /><h2 className="text-sm font-semibold">Sandboxes</h2></div>
          <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center"><div className="mb-5 flex size-16 items-center justify-center rounded-lg bg-primary/10"><LockKeyhole className="size-7 text-primary" /></div><h3 className="text-xl font-semibold">Open your workspace</h3><p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">Sign in to view your environments or create a free account to get started.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Button asChild><Link to="/dashboard">Open workspace<ArrowRight /></Link></Button><Button variant="outline" asChild><Link to="/auth" search={{ mode: "signup" }}>Create account</Link></Button></div></div>
        </section>
        <aside className="space-y-6"><section className="rounded-lg border border-border bg-card/40 p-5"><h2 className="text-sm font-semibold">Free plan</h2><p className="mt-2 text-xs leading-6 text-muted-foreground">No payment method. No automatic charges.</p><dl className="mt-5 space-y-4 text-sm">{[["Sandboxes", "2"], ["Total compute", "4 vCPU"], ["Total memory", "8 GiB"], ["Total storage", "10 GiB"]].map(([label, value]) => <div key={label} className="flex justify-between border-b border-border pb-3"><dt className="text-muted-foreground">{label}</dt><dd className="font-mono">{value}</dd></div>)}</dl><p className="mt-4 text-xs leading-6 text-muted-foreground">Account limits may be adjusted by your administrator.</p></section><div className="flex items-center gap-5 text-xs text-muted-foreground"><span className="flex items-center gap-2"><Cpu className="size-4 text-primary" />Real Linux</span><span className="flex items-center gap-2"><FolderTree className="size-4 text-primary" />Private files</span></div></aside>
      </div>
    </main>
    <footer className="mx-auto max-w-6xl border-t border-border px-5 py-5 text-xs sm:px-8"><a href="https://arwf.org/4/7e7778bcaa811e5d1ec33c0837f51469" target="_blank" rel="noopener noreferrer sponsored" data-sponsor-link className="text-muted-foreground underline underline-offset-4 hover:text-foreground">Sponsored link</a></footer>
  </div>;
}
