import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronRight, Cloud, Code2, Cpu, FileCode2, FolderTree, Globe2, LockKeyhole, Play, ShieldCheck, Terminal, Zap } from "lucide-react";
import { CloudNetLogo, CloudNetMark } from "@/components/cloudnet/logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CloudNet — Your Linux workspace, instantly" },
      { name: "description", content: "Launch real Linux cloud sandboxes, run commands in a browser terminal, and manage files from anywhere." },
      { property: "og:title", content: "CloudNet — Your Linux workspace, instantly" },
      { property: "og:description", content: "Real Linux sandboxes with a browser terminal, file manager, and transparent free-plan limits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

const terminalLines = [
  ["$", "uname -a"],
  ["", "Linux cloudnet 6.8.0 x86_64 GNU/Linux"],
  ["$", "node --version"],
  ["", "v22.x.x"],
  ["$", "ls -la"],
  ["", "drwxr-xr-x  workspace/"],
] as const;

function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-background">
      <header className="relative z-20 mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
        <CloudNetLogo />
        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex"><a href="#features" className="hover:text-foreground">Features</a><a href="#free" className="hover:text-foreground">Free plan</a><a href="#security" className="hover:text-foreground">Security</a></nav>
        <div className="flex items-center gap-2"><Link to="/auth" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">Sign in</Link><Link to="/auth" search={{ mode: "signup" }} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Get started</Link></div>
      </header>

      <main>
        <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-14 sm:px-8 sm:pb-28 sm:pt-20 lg:pt-24">
          <div className="grid-fade pointer-events-none absolute inset-x-0 top-0 -z-10 h-[700px]" />
          <div className="pointer-events-none absolute left-[65%] top-10 -z-10 size-80 rounded-full bg-accent/10 blur-[110px]" />
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_.95fr]">
            <div className="animate-rise">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary"><span className="status-dot size-1.5" />Real Linux. Right in your browser.</div>
              <h1 className="mt-7 max-w-3xl text-5xl font-extrabold leading-[1.04] tracking-[-0.045em] sm:text-6xl lg:text-7xl">Your next idea<br />deserves a <span className="text-brand-gradient">cloud.</span></h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">Spin up an isolated Linux workspace, open a real terminal, and build from anywhere. No local setup. No automatic charges.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row"><Link to="/auth" search={{ mode: "signup" }} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground shadow-glow transition-transform hover:-translate-y-0.5">Launch your workspace<ArrowRight className="size-4" /></Link><a href="#features" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-input bg-secondary/40 px-6 text-sm font-semibold text-foreground hover:bg-secondary"><Play className="size-4" />Explore CloudNet</a></div>
              <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">{["Real command output", "Owner-only access", "Transparent limits"].map((item) => <span key={item} className="flex items-center gap-1.5"><Check className="size-3.5 text-success" />{item}</span>)}</div>
            </div>
            <div className="relative mx-auto w-full max-w-xl animate-rise [animation-delay:120ms]">
              <div className="absolute -inset-8 -z-10 rounded-full bg-primary/10 blur-3xl" />
              <div className="surface-panel overflow-hidden rounded-2xl">
                <div className="flex h-12 items-center justify-between border-b border-border bg-secondary/30 px-4"><div className="flex gap-1.5"><span className="size-2.5 rounded-full bg-destructive/70" /><span className="size-2.5 rounded-full bg-warning/70" /><span className="size-2.5 rounded-full bg-success/70" /></div><span className="font-mono text-[10px] text-muted-foreground">workspace — bash</span><Terminal className="size-4 text-muted-foreground" /></div>
                <div className="bg-terminal p-5 font-mono text-xs leading-7 text-terminal-foreground sm:p-7 sm:text-sm">
                  {terminalLines.map(([prompt, line], index) => <div key={index} className="flex gap-3"><span className="w-3 text-primary">{prompt}</span><span className={prompt ? "text-foreground" : "text-muted-foreground"}>{line}</span></div>)}
                  <div className="flex gap-3"><span className="w-3 text-primary">$</span><span className="inline-block h-5 w-2 animate-pulse bg-primary" /></div>
                </div>
                <div className="grid grid-cols-3 border-t border-border bg-card/80 p-4">{[["STATUS", "Running", "text-success"], ["COMPUTE", "2 vCPU", "text-foreground"], ["MEMORY", "4 GiB", "text-foreground"]].map(([label, value, color]) => <div key={label} className="text-center"><p className="text-[9px] font-bold tracking-widest text-muted-foreground">{label}</p><p className={`mt-1 font-mono text-xs ${color}`}>{value}</p></div>)}</div>
              </div>
              <div className="surface-panel absolute -bottom-6 -left-4 hidden items-center gap-3 rounded-xl px-4 py-3 sm:flex"><div className="flex size-9 items-center justify-center rounded-lg bg-success/10 text-success"><Zap className="size-4" /></div><div><p className="text-xs font-semibold">Environment ready</p><p className="text-[10px] text-muted-foreground">Connected to real infrastructure</p></div></div>
            </div>
          </div>
        </section>

        <section id="features" className="border-y border-border bg-card/30 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">One focused workspace</p><h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Everything between an idea and running code.</h2><p className="mt-4 text-sm leading-6 text-muted-foreground">A complete Linux environment without the infrastructure busywork.</p></div>
            <div className="mt-12 grid gap-4 md:grid-cols-3">{[
              { icon: Terminal, title: "A real Linux terminal", text: "Run shell commands, install packages, and follow live output in a stateful browser session.", tag: "xterm.js" },
              { icon: FolderTree, title: "Files without friction", text: "Browse directories, edit source files, upload assets, and download your work from one place.", tag: "Built in" },
              { icon: Cpu, title: "Resources you can see", text: "Choose compute, memory, and storage, then monitor actual sandbox status and usage.", tag: "Live data" },
            ].map(({ icon: Icon, title, text, tag }) => <article key={title} className="surface-panel group rounded-2xl p-6 transition-transform hover:-translate-y-1"><div className="flex items-start justify-between"><div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></div><span className="rounded-full border border-border px-2.5 py-1 font-mono text-[9px] text-muted-foreground">{tag}</span></div><h3 className="mt-7 text-lg font-semibold">{title}</h3><p className="mt-3 text-sm leading-6 text-muted-foreground">{text}</p></article>)}</div>
          </div>
        </section>

        <section id="free" className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2 lg:items-center">
          <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">A genuinely free start</p><h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Small enough to be free.<br />Powerful enough to build.</h2><p className="mt-5 max-w-lg text-sm leading-7 text-muted-foreground">Explore Linux, learn a runtime, or test your next project. CloudNet shows your real allocation and stops you before you exceed your plan.</p><Link to="/auth" search={{ mode: "signup" }} className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Create your free workspace<ChevronRight className="size-4" /></Link></div>
          <div className="surface-panel rounded-2xl p-6 sm:p-8"><div className="flex items-center justify-between"><div><p className="text-lg font-bold">Free plan</p><p className="mt-1 text-xs text-muted-foreground">For experiments and small projects</p></div><span className="rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">$0</span></div><div className="my-6 h-px bg-border" /><div className="grid grid-cols-2 gap-4">{[["2", "sandboxes"], ["4", "total vCPU"], ["8 GiB", "total memory"], ["20 GiB", "total storage"]].map(([value, label]) => <div key={label} className="rounded-xl bg-secondary/45 p-4"><p className="font-mono text-xl font-semibold text-foreground">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p></div>)}</div><p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 text-success" />No payment method. No automatic charges.</p></div>
        </section>

        <section id="security" className="border-t border-border bg-secondary/20"><div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center"><div className="flex gap-4"><div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><LockKeyhole className="size-5" /></div><div><h2 className="text-lg font-semibold">Private by default</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">Every sandbox operation verifies account ownership. Infrastructure credentials stay on the server.</p></div></div><div className="flex gap-5 text-xs text-muted-foreground"><span className="flex items-center gap-2"><Globe2 className="size-4 text-primary" />Browser based</span><span className="flex items-center gap-2"><Code2 className="size-4 text-primary" />Real Linux</span></div></div></section>
      </main>
      <footer className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8"><CloudNetLogo /><p className="text-xs text-muted-foreground">Build something worth running.</p><div className="flex items-center gap-2 text-xs text-muted-foreground"><CloudNetMark className="size-5" />CloudNet</div></footer>
    </div>
  );
}
