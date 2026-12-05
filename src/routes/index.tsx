import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Box, Check, ChevronRight, Cpu, FolderTree, Gift, Globe2, HardDrive, LockKeyhole, MemoryStick, Play, TerminalSquare, UsersRound } from "lucide-react";
import { z } from "zod";
import { CloudNetLogo, CloudNetMark } from "@/components/cloudnet/logo";
import { Button } from "@/components/ui/button";
import { REFERRAL_STORAGE_KEY } from "@/lib/referrals";

export const Route = createFileRoute("/")({
  validateSearch: z.object({ ref: z.string().regex(/^[A-Z0-9]{10}$/).optional() }),
  head: () => ({ meta: [
    { title: "CloudNet — Your real Linux cloud, free" },
    { name: "description", content: "Launch real Linux sandboxes, work in a browser terminal, manage files, and earn more memory through genuine referrals." },
    { property: "og:title", content: "CloudNet — Your real Linux cloud, free" },
    { property: "og:description", content: "Real Linux environments with a browser terminal, private files, transparent limits, and referral memory rewards." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: HomePage,
});

function HomePage() {
  const { ref } = Route.useSearch();
  useEffect(() => {
    if (ref) window.localStorage.setItem(REFERRAL_STORAGE_KEY, ref);
  }, [ref]);
  const signupSearch = ref ? { mode: "signup" as const, ref } : { mode: "signup" as const };

  return (
    <div className="min-h-screen overflow-hidden bg-background">
      <header className="relative z-20 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8"><CloudNetLogo /><nav className="hidden items-center gap-7 text-xs font-medium text-muted-foreground md:flex" aria-label="Homepage navigation"><a href="#features" className="hover:text-foreground">Features</a><a href="#referrals" className="hover:text-foreground">Referral rewards</a><a href="#how-it-works" className="hover:text-foreground">How it works</a></nav><div className="flex items-center gap-2"><Button variant="ghost" asChild className="hidden sm:inline-flex"><Link to="/auth">Sign in</Link></Button><Button asChild><Link to="/auth" search={signupSearch}>Get started<ArrowRight /></Link></Button></div></div>
      </header>

      <main>
        <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24">
          <div className="grid-fade pointer-events-none absolute inset-x-0 top-0 h-[650px]" />
          <div className="relative grid items-center gap-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
            <div className="animate-rise">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-[11px] font-semibold text-primary"><span className="status-dot" />Real Linux workspaces · Free to start</div>
              <h1 className="max-w-3xl text-5xl font-extrabold leading-[1.04] tracking-[-0.04em] sm:text-6xl lg:text-7xl">Your Linux cloud.<br /><span className="text-brand-gradient">Zero setup.</span></h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">Create an isolated Linux environment, open a real browser terminal, and manage your files from anywhere. No installation. No payment method.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row"><Button size="lg" asChild className="h-12 px-6 font-semibold shadow-glow"><Link to="/auth" search={signupSearch}>Start building free<ArrowRight /></Link></Button><Button size="lg" variant="outline" asChild className="h-12 px-6"><Link to="/dashboard"><Play />Open your workspace</Link></Button></div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs text-muted-foreground">{["No credit card", "Real browser terminal", "10 GiB storage"].map((item) => <span key={item} className="flex items-center gap-2"><span className="flex size-4 items-center justify-center rounded-full bg-success/10"><Check className="size-2.5 text-success" /></span>{item}</span>)}</div>
            </div>

            <div className="relative mx-auto w-full max-w-xl lg:mx-0">
              <div className="absolute -inset-8 rounded-full bg-primary/10 blur-3xl" />
              <div className="surface-panel relative overflow-hidden rounded-2xl shadow-glow">
                <div className="flex h-12 items-center justify-between border-b border-border px-4"><div className="flex gap-1.5"><span className="size-2 rounded-full bg-destructive/60" /><span className="size-2 rounded-full bg-warning/60" /><span className="size-2 rounded-full bg-success/60" /></div><div className="flex items-center gap-2 rounded-md bg-secondary/50 px-3 py-1 font-mono text-[9px] text-muted-foreground"><LockKeyhole className="size-3" />cloudnet workspace</div><CloudNetMark className="size-5 text-primary" /></div>
                <div className="grid sm:grid-cols-[130px_1fr]">
                  <div className="hidden border-r border-border p-4 sm:block"><div className="mb-5 flex items-center gap-2 text-xs font-semibold"><CloudNetMark className="size-5 text-primary" />CloudNet</div>{["Overview", "Terminal", "Files", "Referrals"].map((item, index) => <div key={item} className={`mb-2 flex items-center gap-2 rounded-md px-2 py-2 text-[10px] ${index === 0 ? "bg-primary/10 text-primary" : "text-muted-foreground"}`}><span className="size-1 rounded-full bg-current" />{item}</div>)}</div>
                  <div className="p-5 sm:p-6"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Personal workspace</p><h2 className="mt-2 text-xl font-bold">Everything in one place.</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">Sign in to see your real environments and live resource allocation.</p><div className="mt-6 grid grid-cols-2 gap-3">{[[Box, "Sandboxes", "2 included"], [Cpu, "Compute", "4 vCPU"], [MemoryStick, "Memory", "8 GiB"], [HardDrive, "Storage", "10 GiB"]].map(([Icon, label, value]) => { const ItemIcon = Icon as typeof Box; return <div key={String(label)} className="rounded-xl border border-border bg-secondary/25 p-3"><ItemIcon className="size-4 text-primary" /><p className="mt-3 text-[10px] text-muted-foreground">{String(label)}</p><p className="mt-1 font-mono text-xs font-semibold">{String(value)}</p></div>; })}</div><div className="mt-4 flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 p-3"><div className="flex items-center gap-2 text-xs font-medium"><TerminalSquare className="size-4 text-primary" />Real Linux terminal</div><span className="flex items-center gap-1.5 text-[9px] font-semibold text-success"><span className="status-dot" />AVAILABLE</span></div></div>
                </div>
              </div>
              <div className="surface-panel absolute -bottom-6 -right-2 flex items-center gap-3 rounded-xl px-4 py-3 sm:-right-6"><div className="flex size-9 items-center justify-center rounded-lg bg-success/10 text-success"><Gift className="size-4" /></div><div><p className="text-[10px] text-muted-foreground">Referral reward</p><p className="font-mono text-xs font-semibold">Unlock 32 GiB RAM</p></div></div>
            </div>
          </div>
        </section>

        <section id="features" className="border-y border-border bg-card/25 px-5 py-20 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-7xl"><div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">A complete workspace</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Not a demo. Your own real Linux environment.</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">CloudNet connects each account to actual infrastructure and shows only real status, files, and resource information.</p></div><div className="mt-12 grid gap-5 md:grid-cols-3">{[
            { icon: TerminalSquare, number: "01", title: "A real browser terminal", text: "Open an interactive Linux shell on CloudNet. Reconnect securely whenever you need a fresh session.", detail: "Interactive PTY · Owner protected" },
            { icon: FolderTree, number: "02", title: "Your files, within reach", text: "Browse folders, edit UTF-8 files, upload your work, and download what you need without leaving the workspace.", detail: "File editor · 5 MB transfers" },
            { icon: Globe2, number: "03", title: "Work from any browser", text: "Choose a Linux image and return to your private environment from your desktop, tablet, or phone.", detail: "Private account · Real infrastructure" },
          ].map(({ icon: Icon, number, title, text, detail }) => <article key={number} className="surface-panel group rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-1"><div className="flex items-center justify-between"><div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></div><span className="font-mono text-xs text-muted-foreground">{number}</span></div><h3 className="mt-6 text-lg font-bold">{title}</h3><p className="mt-3 text-sm leading-6 text-muted-foreground">{text}</p><p className="mt-6 border-t border-border pt-4 font-mono text-[10px] text-primary">{detail}</p></article>)}</div></div>
        </section>

        <section id="referrals" className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
          <div className="surface-panel relative overflow-hidden rounded-3xl p-7 sm:p-10 lg:p-14"><div className="grid-fade pointer-events-none absolute inset-0" /><div className="relative grid items-center gap-10 lg:grid-cols-[1fr_0.9fr]"><div><div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><UsersRound className="size-6" /></div><p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-primary">Genuine referral rewards</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Invite your crew.<br />Double your memory.</h2><p className="mt-4 max-w-lg text-sm leading-7 text-muted-foreground">Share your unique link. When real friends create and confirm new accounts, your progress grows automatically. Reach the requirement to unlock 32 GiB total memory.</p><Button asChild className="mt-7"><Link to="/auth" search={signupSearch}>Start inviting<Gift /></Link></Button></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"><div className="rounded-2xl border border-primary/20 bg-primary/5 p-6"><Globe2 className="size-5 text-primary" /><p className="mt-5 text-xs text-muted-foreground">Top-tier countries</p><p className="mt-2 font-mono text-4xl font-bold">10</p><p className="mt-2 text-xs text-muted-foreground">verified new members</p><p className="mt-4 text-[10px] leading-5 text-muted-foreground">Including USA, Canada, UK, Australia, Japan, Singapore, and supported European countries.</p></div><div className="rounded-2xl border border-border bg-secondary/30 p-6"><UsersRound className="size-5 text-primary" /><p className="mt-5 text-xs text-muted-foreground">Other countries</p><p className="mt-2 font-mono text-4xl font-bold">20</p><p className="mt-2 text-xs text-muted-foreground">verified new members</p><p className="mt-4 text-[10px] leading-5 text-muted-foreground">Country is detected securely. Unknown locations use the 20-member requirement.</p></div></div></div></div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 sm:pb-28"><div className="text-center"><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">From zero to Linux</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight">Three steps. One real workspace.</h2></div><div className="mt-12 grid gap-8 md:grid-cols-3">{[["Create your free account", "Use your email and confirm your account. No payment details required."], ["Choose your environment", "Pick a Linux image and resources within your transparent account limits."], ["Open and start building", "Use the browser terminal and file manager with your actual sandbox."]].map(([title, text], index) => <div key={title} className="relative border-l border-border pl-6 md:border-l-0 md:border-t md:pl-0 md:pt-6"><span className="absolute -left-[5px] top-0 size-2.5 rounded-full bg-primary md:-top-[5px] md:left-0" /><span className="font-mono text-xs text-primary">0{index + 1}</span><h3 className="mt-3 font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p></div>)}</div></section>

        <section className="px-5 pb-20 sm:px-8"><div className="mx-auto flex max-w-5xl flex-col items-center rounded-3xl border border-primary/20 bg-primary/5 px-6 py-12 text-center"><CloudNetMark className="size-12 text-primary" /><h2 className="mt-5 text-3xl font-extrabold tracking-tight">Your next Linux workspace is ready.</h2><p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">Start free, invite real friends, and grow your workspace with CloudNet.</p><Button size="lg" asChild className="mt-7 h-12 px-7"><Link to="/auth" search={signupSearch}>Create your CloudNet account<ChevronRight /></Link></Button></div></section>
      </main>

      <footer className="border-t border-border"><div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-7 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8"><CloudNetLogo /><p>Real Linux. Transparent limits. No automatic charges.</p><a href="https://arwf.org/4/7e7778bcaa811e5d1ec33c0837f51469" target="_blank" rel="noopener noreferrer sponsored" data-sponsor-link className="underline underline-offset-4 hover:text-foreground">Sponsored link</a></div></footer>
    </div>
  );
}
