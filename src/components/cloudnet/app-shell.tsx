import { useState } from "react";
import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Activity, ChevronRight, Gauge, Gift, LogOut, Menu, Plus, ShieldCheck, TerminalSquare, UserRound, X } from "lucide-react";
import { CloudNetLogo } from "./logo";
import { CreateSandboxDialog } from "./create-sandbox-dialog";
import { ReferralClaim } from "./referral-claim";
import { dashboardQueryOptions } from "@/lib/cloudnet-queries";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navigation = [
  { to: "/dashboard", label: "Overview", icon: Gauge },
  { to: "/profile", label: "Profile & limits", icon: UserRound },
  { to: "/referrals", label: "Referral rewards", icon: Gift },
] as const;

export function AppShell() {
  const { data } = useSuspenseQuery(dashboardQueryOptions());
  const [createOpen, setCreateOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }

  const nav = (
    <>
      <div className="flex h-20 items-center px-5"><CloudNetLogo to="/dashboard" /></div>
      <div className="px-3">
        <Button onClick={() => { setCreateOpen(true); setMobileOpen(false); }} className="h-10 w-full justify-start font-semibold"><Plus />New sandbox</Button>
      </div>
      <nav className="mt-7 space-y-1 px-3" aria-label="Main navigation">
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Workspace</p>
        {navigation.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} onClick={() => setMobileOpen(false)} activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }} inactiveProps={{ className: "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground" }} className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors">
            <Icon className="size-4" />{label}
          </Link>
        ))}
        {data.isAdmin && (
          <Link to="/admin" onClick={() => setMobileOpen(false)} activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }} inactiveProps={{ className: "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground" }} className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors">
            <ShieldCheck className="size-4" />Administration
          </Link>
        )}
      </nav>
      <div className="mt-auto p-4">
        <a href="https://arwf.org/4/7e7778bcaa811e5d1ec33c0837f51469" target="_blank" rel="noopener noreferrer sponsored" data-sponsor-link className="mb-4 block text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground">Sponsored link</a>
        <div className="mb-3 rounded-xl border border-border bg-secondary/35 p-3">
          <div className="flex items-center justify-between text-xs"><span className="font-semibold">Free plan</span><span className="text-success">Active</span></div>
          <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{data.sandboxes.length} of {data.profile.max_sandboxes} sandboxes allocated. No automatic charges.</p>
        </div>
        <div className="flex items-center gap-2 rounded-lg px-1 py-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{data.profile.display_name.slice(0, 1).toUpperCase()}</div>
          <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{data.profile.display_name}</p><p className="text-[10px] text-muted-foreground">Personal workspace</p></div>
          <button onClick={signOut} aria-label="Sign out" className="rounded-md p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"><LogOut className="size-4" /></button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      <ReferralClaim />
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-sidebar-border bg-sidebar lg:flex">{nav}</aside>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-xl lg:hidden">
        <CloudNetLogo to="/dashboard" />
        <div className="flex items-center gap-1"><Button size="icon" variant="ghost" onClick={() => setCreateOpen(true)} aria-label="New sandbox"><Plus /></Button><Button size="icon" variant="ghost" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle navigation">{mobileOpen ? <X /> : <Menu />}</Button></div>
      </header>
      {mobileOpen && <div className="fixed inset-x-0 bottom-0 top-16 z-20 flex flex-col border-b border-border bg-sidebar lg:hidden">{nav}</div>}
      <main className="min-h-screen lg:pl-60">
        <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8"><Outlet /></div>
      </main>
      <CreateSandboxDialog open={createOpen} onOpenChange={setCreateOpen} profile={data.profile} sandboxes={data.sandboxes} />
    </div>
  );
}

export function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="animate-rise">
        {eyebrow && <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">{eyebrow === "Live workspace" ? <Activity className="size-3.5" /> : <TerminalSquare className="size-3.5" />}{eyebrow}</div>}
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function EmptySandboxes({ onCreate }: { onCreate: () => void }) {
  return <div className="surface-panel flex flex-col items-center rounded-2xl px-6 py-14 text-center"><div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><TerminalSquare className="size-7" /></div><h2 className="mt-5 text-lg font-semibold">Your workspace is ready</h2><p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">Create your first real Linux environment, then open its terminal and file manager.</p><Button onClick={onCreate} className="mt-6">Create sandbox<ChevronRight /></Button></div>;
}
