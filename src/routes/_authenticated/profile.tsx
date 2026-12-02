import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { LoaderCircle, Save, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { dashboardQueryOptions } from "@/lib/cloudnet-queries";
import { updateProfile } from "@/lib/cloudnet.functions";
import { formatDate, userFacingError } from "@/lib/cloudnet";
import { PageHeading } from "@/components/cloudnet/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQueryOptions()),
  head: () => ({ meta: [
    { title: "Profile & free plan — CloudNet" },
    { name: "description", content: "Manage your CloudNet profile and review your actual free-plan limits." },
    { property: "og:title", content: "Profile & free plan — CloudNet" },
    { property: "og:description", content: "Manage your CloudNet profile and review your actual free-plan limits." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { data } = useSuspenseQuery(dashboardQueryOptions());
  const [displayName, setDisplayName] = useState(data.profile.display_name);
  const [avatarUrl, setAvatarUrl] = useState(data.profile.avatar_url ?? "");
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setPending(true);
    try { await updateProfile({ data: { displayName, avatarUrl } }); await queryClient.invalidateQueries({ queryKey: ["cloudnet"] }); toast.success("Profile updated"); }
    catch (error) { toast.error(userFacingError(error)); }
    finally { setPending(false); }
  }
  return <><PageHeading eyebrow="Account settings" title="Profile & limits" description="Manage your personal details and see exactly what your free plan includes." /><div className="grid gap-5 xl:grid-cols-[1fr_420px]"><form onSubmit={submit} className="surface-panel rounded-2xl p-6"><div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><UserRound /></div><h2 className="mt-5 text-lg font-semibold">Personal profile</h2><p className="mt-1 text-sm text-muted-foreground">This name appears in your CloudNet workspace.</p><div className="mt-6 space-y-5"><div className="space-y-2"><Label htmlFor="profile-name">Display name</Label><Input id="profile-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={60} required className="h-11 bg-background" /></div><div className="space-y-2"><Label htmlFor="avatar-url">Avatar URL <span className="font-normal text-muted-foreground">(optional)</span></Label><Input id="avatar-url" type="url" value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} className="h-11 bg-background" placeholder="https://example.com/avatar.jpg" /></div><Button disabled={pending} className="h-10">{pending ? <LoaderCircle className="animate-spin" /> : <Save />}Save profile</Button></div><div className="mt-8 border-t border-border pt-5 text-xs text-muted-foreground">Account created {formatDate(data.profile.created_at)}</div></form><div className="space-y-5"><div className="surface-panel rounded-2xl p-6"><div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Current plan</p><h2 className="mt-2 text-2xl font-bold">CloudNet Free</h2></div><span className="rounded-full bg-success/10 px-3 py-1 text-sm font-bold text-success">$0</span></div><p className="mt-3 text-sm leading-6 text-muted-foreground">No payment method and no automatic charges. Limits apply across all your sandboxes.</p><div className="mt-6 grid grid-cols-2 gap-3">{[[data.profile.max_sandboxes, "sandboxes"], [data.profile.max_cpu, "total vCPU"], [data.profile.max_memory_gb, "GiB memory"], [data.profile.max_storage_gb, "GiB storage"]].map(([value, label]) => <div key={label} className="rounded-xl bg-secondary/40 p-4"><p className="font-mono text-xl font-semibold">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p></div>)}</div><div className="mt-4 rounded-xl border border-warning/20 bg-warning/5 p-3 text-xs leading-5 text-warning">Creation rate limit: {data.profile.max_creates_per_hour} sandboxes per hour. Usage warnings appear as you approach each limit.</div></div><div className="rounded-2xl border border-border bg-secondary/20 p-5"><ShieldCheck className="size-5 text-success" /><h3 className="mt-3 text-sm font-semibold">Secure by design</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">Only you can access your sandboxes. Roles and resource limits cannot be edited from your profile.</p></div></div></div></>;
}
