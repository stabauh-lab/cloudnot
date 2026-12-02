import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Box, CircleStop, Cpu, FileClock, FolderTree, HardDrive, MemoryStick, Play, RefreshCw, TerminalSquare, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { sandboxDetailQueryOptions } from "@/lib/cloudnet-queries";
import { formatBytes, formatDate, userFacingError, type SandboxAction } from "@/lib/cloudnet";
import { sandboxAction } from "@/lib/cloudnet.functions";
import { StatusBadge } from "@/components/cloudnet/status-badge";
import { TerminalPanel } from "@/components/cloudnet/terminal-panel";
import { FileManager } from "@/components/cloudnet/file-manager";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/sandboxes/$sandboxId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(sandboxDetailQueryOptions(params.sandboxId)),
  head: ({ params }) => ({ meta: [
    { title: `Sandbox ${params.sandboxId.slice(0, 8)} — CloudNet` },
    { name: "description", content: "Use a real CloudNet Linux terminal, manage files, and monitor actual sandbox resources." },
    { property: "og:title", content: "Linux workspace — CloudNet" },
    { property: "og:description", content: "Use a real CloudNet Linux terminal, manage files, and monitor actual sandbox resources." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: SandboxDetailPage,
});

function SandboxDetailPage() {
  const { sandboxId } = Route.useParams();
  const { data } = useSuspenseQuery(sandboxDetailQueryOptions(sandboxId));
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();
  const sandbox = data.sandbox;

  async function action(operation: SandboxAction) {
    if (operation === "delete" && !window.confirm(`Delete ${sandbox.name} and its filesystem? This cannot be undone.`)) return;
    setPending(true);
    try { await sandboxAction({ data: { sandboxId, action: operation } }); toast.success(`${operation} completed`); await queryClient.invalidateQueries({ queryKey: ["cloudnet"] }); }
    catch (error) { toast.error(userFacingError(error)); }
    finally { setPending(false); }
  }

  return (
    <div>
      <Link to="/dashboard" className="mb-5 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" />All sandboxes</Link>
      <div className="mb-6 flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div className="flex items-center gap-4"><div className="flex size-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary"><Box /></div><div><div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold tracking-tight">{sandbox.name}</h1><StatusBadge status={sandbox.status} /></div><p className="mt-1.5 font-mono text-[10px] text-muted-foreground">{sandbox.provider_id ?? sandbox.id}</p></div></div>
        <div className="flex flex-wrap gap-2">{sandbox.status !== "running" && <Button onClick={() => action("start")} disabled={pending || !sandbox.provider_id}><Play />Start</Button>}{sandbox.status === "running" && <><Button variant="outline" onClick={() => action("stop")} disabled={pending}><CircleStop />Stop</Button><Button variant="outline" onClick={() => action("restart")} disabled={pending}><RefreshCw />Restart</Button></>}<Button variant="ghost" className="text-destructive" onClick={() => action("delete")} disabled={pending}><Trash2 />Delete</Button></div>
      </div>
      {sandbox.error_message && <div className="mb-5 rounded-xl border border-destructive/25 bg-destructive/10 p-4 text-sm text-destructive">{sandbox.error_message}</div>}
      <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <ResourceCard icon={Cpu} label="CPU" value={`${sandbox.cpu} vCPU allocated`} detail={data.metrics ? `${data.metrics.cpuUsedPct.toFixed(1)}% in use` : "Usage available while running"} />
        <ResourceCard icon={MemoryStick} label="Memory" value={`${sandbox.memory_gb} GiB allocated`} detail={data.metrics ? `${formatBytes(data.metrics.memUsed)} used of ${formatBytes(data.metrics.memTotal)}` : "Usage available while running"} />
        <ResourceCard icon={HardDrive} label="Storage" value={`${sandbox.disk_gb} GiB allocated`} detail={data.metrics ? `${formatBytes(data.metrics.diskUsed)} used of ${formatBytes(data.metrics.diskTotal)}` : "Usage available while running"} />
        <ResourceCard icon={FileClock} label="Created" value={formatDate(sandbox.created_at)} detail={sandbox.image} />
      </section>
      {sandbox.status !== "running" ? <div className="surface-panel flex min-h-80 flex-col items-center justify-center rounded-2xl p-8 text-center"><CircleStop className="size-8 text-muted-foreground" /><h2 className="mt-5 text-lg font-semibold">This sandbox is {sandbox.status}</h2><p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">Start it to connect the real Linux terminal and browse its filesystem.</p><Button className="mt-6" onClick={() => action("start")} disabled={pending || !sandbox.provider_id}><Play />Start sandbox</Button></div> : <Tabs defaultValue="terminal" className="space-y-4"><TabsList className="h-11"><TabsTrigger value="terminal" className="h-9 px-4"><TerminalSquare />Terminal</TabsTrigger><TabsTrigger value="files" className="h-9 px-4"><FolderTree />Files</TabsTrigger><TabsTrigger value="activity" className="h-9 px-4"><FileClock />Activity</TabsTrigger></TabsList><TabsContent value="terminal"><TerminalPanel sandboxId={sandbox.id} sandboxName={sandbox.name} /></TabsContent><TabsContent value="files"><FileManager sandboxId={sandbox.id} /></TabsContent><TabsContent value="activity"><div className="surface-panel rounded-xl p-5"><h2 className="text-sm font-semibold">Sandbox activity</h2><div className="mt-5 space-y-5">{data.events.length === 0 ? <p className="text-sm text-muted-foreground">No activity recorded yet.</p> : data.events.map((event) => <div key={event.id} className="border-l border-border pl-4"><p className="text-sm">{event.message}</p><p className="mt-1 text-xs text-muted-foreground">{formatDate(event.created_at)}</p></div>)}</div></div></TabsContent></Tabs>}
    </div>
  );
}

function ResourceCard({ icon: Icon, label, value, detail }: { icon: typeof Cpu; label: string; value: string; detail: string }) {
  return <article className="surface-panel rounded-xl p-4"><div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"><Icon className="size-3.5 text-primary" />{label}</div><p className="mt-3 truncate font-mono text-xs font-semibold sm:text-sm">{value}</p><p className="mt-1.5 truncate text-[10px] text-muted-foreground">{detail}</p></article>;
}
