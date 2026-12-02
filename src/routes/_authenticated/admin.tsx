import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Activity, Box, CircleStop, RefreshCw, ShieldCheck, Trash2, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { adminQueryOptions } from "@/lib/cloudnet-queries";
import { adminSandboxAction, adminUpdateUser } from "@/lib/cloudnet.functions";
import { formatDate, userFacingError } from "@/lib/cloudnet";
import { PageHeading } from "@/components/cloudnet/app-shell";
import { StatusBadge } from "@/components/cloudnet/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQueryOptions()),
  head: () => ({ meta: [
    { title: "Administration — CloudNet" },
    { name: "description", content: "Monitor CloudNet users, real sandbox usage, account limits, and infrastructure." },
    { property: "og:title", content: "Administration — CloudNet" },
    { property: "og:description", content: "Monitor CloudNet users, real sandbox usage, account limits, and infrastructure." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminPage,
});

type AdminData = ReturnType<typeof useSuspenseQuery<ReturnType<typeof import("@/lib/cloudnet.functions").getAdminOverview>>>;

function AdminPage() {
  const { data, refetch, isRefetching } = useSuspenseQuery(adminQueryOptions());
  const [selectedId, setSelectedId] = useState<string | null>(data.users[0]?.id ?? null);
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();
  const selected = data.users.find((user) => user.id === selectedId) ?? data.users[0];
  const running = data.sandboxes.filter((sandbox) => sandbox.status === "running").length;
  const allocatedCpu = data.sandboxes.reduce((sum, sandbox) => sum + sandbox.cpu, 0);

  async function saveLimits(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return;
    const form = new FormData(event.currentTarget); setPending(true);
    try {
      await adminUpdateUser({ data: { userId: selected.id, suspended: form.get("suspended") === "on", maxSandboxes: Number(form.get("maxSandboxes")), maxCpu: Number(form.get("maxCpu")), maxMemoryGb: Number(form.get("maxMemoryGb")), maxStorageGb: Number(form.get("maxStorageGb")), maxCreatesPerHour: Number(form.get("maxCreatesPerHour")) } });
      await queryClient.invalidateQueries({ queryKey: ["cloudnet", "admin"] }); toast.success("Account limits updated");
    } catch (error) { toast.error(userFacingError(error)); }
    finally { setPending(false); }
  }
  async function action(sandboxId: string, operation: "stop" | "restart" | "delete") {
    if (operation === "delete" && !window.confirm("Delete this user’s sandbox and filesystem?")) return;
    setPending(true);
    try { await adminSandboxAction({ data: { sandboxId, action: operation } }); await queryClient.invalidateQueries({ queryKey: ["cloudnet"] }); toast.success(`Sandbox ${operation} completed`); }
    catch (error) { toast.error(userFacingError(error)); }
    finally { setPending(false); }
  }

  return <><PageHeading eyebrow="Administrator" title="CloudNet operations" description="Monitor accounts, actual sandbox allocation, and enforce usage limits from one protected view." action={<Button variant="outline" size="icon" onClick={() => refetch()} aria-label="Refresh administrator data"><RefreshCw className={isRefetching ? "animate-spin" : ""} /></Button>} /><section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[[UsersRound, "Total users", data.users.length], [Box, "Total sandboxes", data.sandboxes.length], [Activity, "Running instances", running], [ShieldCheck, "Allocated vCPU", allocatedCpu]].map(([Icon, label, value]) => { const StatIcon = Icon as typeof Box; return <article key={String(label)} className="surface-panel rounded-xl p-5"><StatIcon className="size-4 text-primary" /><p className="mt-4 font-mono text-2xl font-semibold">{String(value)}</p><p className="mt-1 text-xs text-muted-foreground">{String(label)}</p></article>; })}</section><div className="mt-5 grid gap-5 2xl:grid-cols-[1fr_400px]"><section className="surface-panel min-w-0 overflow-hidden rounded-2xl"><div className="border-b border-border p-5"><h2 className="text-sm font-semibold">User management</h2><p className="mt-1 text-xs text-muted-foreground">Select an account to adjust suspension and resource limits.</p></div><div className="max-h-[540px] overflow-y-auto divide-y divide-border">{data.users.map((user) => <button key={user.id} onClick={() => setSelectedId(user.id)} className={`flex w-full items-center gap-3 p-4 text-left hover:bg-secondary/25 ${selected?.id === user.id ? "bg-primary/5" : ""}`}><div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{user.display_name.slice(0, 1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{user.display_name}</p><p className="truncate text-xs text-muted-foreground">{user.email}</p></div><div className="text-right"><p className="font-mono text-xs">{data.sandboxes.filter((sandbox) => sandbox.user_id === user.id).length} sandboxes</p><p className={`mt-1 text-[10px] ${user.suspended_at ? "text-destructive" : "text-success"}`}>{user.suspended_at ? "Suspended" : "Active"}</p></div></button>)}</div></section>{selected && <form key={`${selected.id}-${selected.updated_at}`} onSubmit={saveLimits} className="surface-panel h-fit rounded-2xl p-5"><h2 className="text-sm font-semibold">Limits for {selected.display_name}</h2><p className="mt-1 truncate text-xs text-muted-foreground">{selected.email}</p><div className="mt-5 grid grid-cols-2 gap-3"><LimitInput name="maxSandboxes" label="Sandboxes" value={selected.max_sandboxes} max={20} /><LimitInput name="maxCpu" label="vCPU" value={selected.max_cpu} max={40} /><LimitInput name="maxMemoryGb" label="Memory GiB" value={selected.max_memory_gb} max={80} /><LimitInput name="maxStorageGb" label="Storage GiB" value={selected.max_storage_gb} max={200} /><LimitInput name="maxCreatesPerHour" label="Creates / hour" value={selected.max_creates_per_hour} max={30} /></div><label className="mt-5 flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs"><input type="checkbox" name="suspended" defaultChecked={Boolean(selected.suspended_at)} className="size-4 accent-primary" />Suspend infrastructure access</label><Button disabled={pending} className="mt-5 w-full">Save account limits</Button></form>}</div><section className="surface-panel mt-5 overflow-hidden rounded-2xl"><div className="border-b border-border p-5"><h2 className="text-sm font-semibold">All sandboxes</h2><p className="mt-1 text-xs text-muted-foreground">Real status and resource allocation across user accounts.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left text-xs"><thead className="bg-secondary/25 text-[10px] uppercase tracking-wider text-muted-foreground"><tr><th className="p-4 font-medium">Sandbox</th><th className="p-4 font-medium">Owner</th><th className="p-4 font-medium">Resources</th><th className="p-4 font-medium">Created</th><th className="p-4 font-medium">Status</th><th className="p-4 text-right font-medium">Actions</th></tr></thead><tbody className="divide-y divide-border">{data.sandboxes.map((sandbox) => <tr key={sandbox.id}><td className="p-4"><p className="font-semibold">{sandbox.name}</p><p className="mt-1 font-mono text-[9px] text-muted-foreground">{sandbox.provider_id ?? sandbox.id}</p></td><td className="p-4 text-muted-foreground">{data.users.find((user) => user.id === sandbox.user_id)?.display_name ?? "Unknown"}</td><td className="p-4 font-mono text-[10px]">{sandbox.cpu} CPU · {sandbox.memory_gb} GiB · {sandbox.disk_gb} GiB</td><td className="p-4 text-muted-foreground">{formatDate(sandbox.created_at)}</td><td className="p-4"><StatusBadge status={sandbox.status} /></td><td className="p-4"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" disabled={pending || sandbox.status !== "running"} onClick={() => action(sandbox.id, "stop")} aria-label="Stop sandbox"><CircleStop /></Button><Button variant="ghost" size="icon" disabled={pending || !sandbox.provider_id} onClick={() => action(sandbox.id, "restart")} aria-label="Restart sandbox"><RefreshCw /></Button><Button variant="ghost" size="icon" className="text-destructive" disabled={pending} onClick={() => action(sandbox.id, "delete")} aria-label="Delete sandbox"><Trash2 /></Button></div></td></tr>)}</tbody></table></div></section></>;
}

function LimitInput({ name, label, value, max }: { name: string; label: string; value: number; max: number }) {
  return <div><label htmlFor={name} className="mb-1.5 block text-[10px] text-muted-foreground">{label}</label><Input id={name} name={name} type="number" min={1} max={max} defaultValue={value} required className="bg-background" /></div>;
}
