import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Activity, ArrowUpRight, Box, ChevronRight, CircleStop, Cpu, HardDrive, MemoryStick, MoreHorizontal, Play, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { dashboardQueryOptions } from "@/lib/cloudnet-queries";
import { formatDate, userFacingError, type SandboxAction, type SandboxRecord } from "@/lib/cloudnet";
import { sandboxAction } from "@/lib/cloudnet.functions";
import { PageHeading, EmptySandboxes } from "@/components/cloudnet/app-shell";
import { StatusBadge } from "@/components/cloudnet/status-badge";
import { CreateSandboxDialog } from "@/components/cloudnet/create-sandbox-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/_authenticated/dashboard")({
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQueryOptions()),
  head: () => ({ meta: [
    { title: "Dashboard — CloudNet" },
    { name: "description", content: "Monitor your real CloudNet Linux sandboxes, resources, and recent activity." },
    { property: "og:title", content: "Dashboard — CloudNet" },
    { property: "og:description", content: "Monitor your real CloudNet Linux sandboxes, resources, and recent activity." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: DashboardPage,
});

function DashboardPage() {
  const { data, refetch, isRefetching } = useSuspenseQuery(dashboardQueryOptions());
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const running = data.sandboxes.filter((sandbox) => sandbox.status === "running").length;
  const stopped = data.sandboxes.filter((sandbox) => sandbox.status === "stopped").length;
  const allocated = data.sandboxes.reduce((total, item) => ({ cpu: total.cpu + item.cpu, memory: total.memory + item.memory_gb, disk: total.disk + item.disk_gb }), { cpu: 0, memory: 0, disk: 0 });

  async function action(sandbox: SandboxRecord, operation: SandboxAction) {
    if (operation === "delete" && !window.confirm(`Delete ${sandbox.name} and its filesystem? This cannot be undone.`)) return;
    setPendingId(sandbox.id);
    try {
      await sandboxAction({ data: { sandboxId: sandbox.id, action: operation } });
      toast.success(`${sandbox.name}: ${operation} completed`);
      await queryClient.invalidateQueries({ queryKey: ["cloudnet"] });
    } catch (error) { toast.error(userFacingError(error)); }
    finally { setPendingId(null); }
  }

  const stats = [
    { label: "Total sandboxes", value: data.sandboxes.length, detail: `${data.profile.max_sandboxes} allowed`, icon: Box },
    { label: "Running now", value: running, detail: "Live infrastructure", icon: Activity },
    { label: "Stopped", value: stopped, detail: "Ready to restart", icon: CircleStop },
    { label: "Allocated compute", value: `${allocated.cpu} vCPU`, detail: `${allocated.memory} GiB memory`, icon: Cpu },
  ];

  return (
    <>
      <PageHeading eyebrow="Live workspace" title={`Good to see you, ${data.profile.display_name.split(" ")[0]}.`} description="Your Linux environments, actual resource allocation, and recent activity in one place." action={<div className="flex gap-2"><Button variant="outline" size="icon" onClick={() => refetch()} aria-label="Refresh sandbox data"><RefreshCw className={isRefetching ? "animate-spin" : ""} /></Button><Button onClick={() => setCreateOpen(true)}><Plus />New sandbox</Button></div>} />
      {data.profile.suspended_at && <div className="mb-6 rounded-xl border border-destructive/25 bg-destructive/10 p-4 text-sm text-destructive">Your account is suspended. You can view existing records, but infrastructure operations are disabled.</div>}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Sandbox statistics">
        {stats.map(({ label, value, detail, icon: Icon }, index) => <article key={label} className="surface-panel animate-rise rounded-xl p-5" style={{ animationDelay: `${index * 60}ms` }}><div className="flex items-start justify-between"><p className="text-xs font-medium text-muted-foreground">{label}</p><div className="flex size-8 items-center justify-center rounded-lg bg-primary/8 text-primary"><Icon className="size-4" /></div></div><p className="mt-4 font-mono text-2xl font-semibold tracking-tight">{value}</p><p className="mt-1.5 text-[11px] text-muted-foreground">{detail}</p></article>)}
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-[1fr_330px]">
        <div className="surface-panel min-w-0 overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h2 className="text-sm font-semibold">Your sandboxes</h2><p className="mt-1 text-[11px] text-muted-foreground">Real infrastructure, owned by your account</p></div><span className="font-mono text-[10px] text-muted-foreground">{data.sandboxes.length.toString().padStart(2, "0")} TOTAL</span></div>
          {data.sandboxes.length === 0 ? <div className="p-4"><EmptySandboxes onCreate={() => setCreateOpen(true)} /></div> : <div className="divide-y divide-border">{data.sandboxes.map((sandbox) => (
            <article key={sandbox.id} className="group p-4 transition-colors hover:bg-secondary/20 sm:p-5">
              <div className="flex items-start gap-3">
                <Link to="/sandboxes/$sandboxId" params={{ sandboxId: sandbox.id }} className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/8 text-primary"><TerminalSquareIcon /></Link>
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Link to="/sandboxes/$sandboxId" params={{ sandboxId: sandbox.id }} className="truncate text-sm font-semibold hover:text-primary">{sandbox.name}</Link><StatusBadge status={sandbox.status} /></div><p className="mt-1 truncate font-mono text-[10px] text-muted-foreground">{sandbox.provider_id ? `ID ${sandbox.provider_id}` : "Infrastructure not assigned"}</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground"><span>{sandbox.image.split(":")[0]}</span><span>{sandbox.cpu} vCPU</span><span>{sandbox.memory_gb} GiB RAM</span><span>{sandbox.disk_gb} GiB disk</span></div></div>
                <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" disabled={pendingId === sandbox.id} aria-label={`Manage ${sandbox.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem asChild><Link to="/sandboxes/$sandboxId" params={{ sandboxId: sandbox.id }}>Open workspace<ArrowUpRight /></Link></DropdownMenuItem>{sandbox.status !== "running" && sandbox.provider_id && <DropdownMenuItem onClick={() => action(sandbox, "start")}><Play />Start</DropdownMenuItem>}{sandbox.status === "running" && <><DropdownMenuItem onClick={() => action(sandbox, "stop")}><CircleStop />Stop</DropdownMenuItem><DropdownMenuItem onClick={() => action(sandbox, "restart")}><RefreshCw />Restart</DropdownMenuItem></>}<DropdownMenuItem onClick={() => action(sandbox, "delete")} className="text-destructive"><Trash2 />Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
              </div>
            </article>
          ))}</div>}
        </div>

        <aside className="space-y-5">
          <div className="surface-panel rounded-2xl p-5"><div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Free plan usage</h2><span className="text-[10px] font-semibold text-success">$0 FOREVER</span></div><div className="mt-5 space-y-5"><QuotaRow icon={Box} label="Sandboxes" value={data.sandboxes.length} max={data.profile.max_sandboxes} unit="" /><QuotaRow icon={Cpu} label="Compute" value={allocated.cpu} max={data.profile.max_cpu} unit="vCPU" /><QuotaRow icon={MemoryStick} label="Memory" value={allocated.memory} max={data.profile.max_memory_gb} unit="GiB" /><QuotaRow icon={HardDrive} label="Storage" value={allocated.disk} max={data.profile.max_storage_gb} unit="GiB" /></div><Link to="/profile" className="mt-5 flex items-center justify-center gap-1 text-xs font-medium text-primary hover:underline">View plan details<ChevronRight className="size-3" /></Link></div>
          <div className="surface-panel rounded-2xl p-5"><h2 className="text-sm font-semibold">Recent activity</h2><div className="mt-4 space-y-4">{data.events.length === 0 ? <p className="text-xs leading-5 text-muted-foreground">Activity appears after your first sandbox operation.</p> : data.events.slice(0, 5).map((event) => <div key={event.id} className="relative border-l border-border pl-4"><span className="absolute -left-[3px] top-1.5 size-[5px] rounded-full bg-primary" /><p className="text-xs leading-5">{event.message}</p><p className="mt-1 text-[10px] text-muted-foreground">{formatDate(event.created_at)}</p></div>)}</div></div>
        </aside>
      </section>
      <CreateSandboxDialog open={createOpen} onOpenChange={setCreateOpen} profile={data.profile} sandboxes={data.sandboxes} />
    </>
  );
}

function QuotaRow({ icon: Icon, label, value, max, unit }: { icon: typeof Box; label: string; value: number; max: number; unit: string }) {
  const percent = Math.min(100, (value / max) * 100);
  return <div><div className="mb-2 flex items-center justify-between text-xs"><span className="flex items-center gap-2 text-muted-foreground"><Icon className="size-3.5" />{label}</span><span className={percent >= 90 ? "font-mono font-semibold text-warning" : "font-mono"}>{value} / {max} {unit}</span></div><Progress value={percent} className={percent >= 90 ? "[&>div]:bg-warning" : ""} /></div>;
}

function TerminalSquareIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m7 9 3 3-3 3m5 0h5" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
