import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, KeyRound, LoaderCircle, LockKeyhole, Mail, UserRound } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { CloudNetLogo } from "@/components/cloudnet/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { REFERRAL_STORAGE_KEY } from "@/lib/referrals";

const searchSchema = z.object({ mode: z.enum(["signin", "signup", "forgot"]).optional(), ref: z.string().regex(/^[A-Z0-9]{10}$/).optional() });
export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({ meta: [
    { title: "Sign in to CloudNet" },
    { name: "description", content: "Access your secure CloudNet Linux workspaces." },
    { property: "og:title", content: "Sign in to CloudNet" },
    { property: "og:description", content: "Access your secure CloudNet Linux workspaces." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function AuthPage() {
  const { mode: requestedMode, ref: referralCode } = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(requestedMode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  useEffect(() => { setMode(requestedMode ?? "signin"); }, [requestedMode]);
  useEffect(() => {
    if (referralCode) window.localStorage.setItem(REFERRAL_STORAGE_KEY, referralCode);
  }, [referralCode]);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) navigate({ to: "/dashboard" }); });
  }, [navigate]);

  function switchMode(next: Mode) {
    setMode(next); setConfirmationSent(false);
    navigate({ to: "/auth", search: { mode: next }, replace: true });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setPending(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        toast.success("Password reset link sent. Check your email.");
        switchMode("signin");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName.trim() }, emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (!data.session) setConfirmationSent(true); else navigate({ to: "/dashboard" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/dashboard" });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Authentication failed.");
    } finally { setPending(false); }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1fr_1fr]">
      <aside className="relative hidden overflow-hidden border-r border-border bg-card/40 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="grid-fade pointer-events-none absolute inset-0" /><CloudNetLogo />
        <div className="relative max-w-lg"><div className="mb-8 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><LockKeyhole className="size-6" /></div><h1 className="text-4xl font-extrabold leading-tight tracking-tight">A whole Linux workspace.<br /><span className="text-brand-gradient">One secure login.</span></h1><p className="mt-5 text-sm leading-7 text-muted-foreground">Your environments, files, and activity stay private to your account. Pick up your work from any browser.</p><div className="mt-8 space-y-3">{["Real isolated Linux environments", "Owner-verified infrastructure operations", "No payment method required"].map((item) => <p key={item} className="flex items-center gap-3 text-sm text-muted-foreground"><span className="flex size-5 items-center justify-center rounded-full bg-success/10"><Check className="size-3 text-success" /></span>{item}</p>)}</div></div>
        <p className="relative font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">CloudNet / Secure workspace access</p>
      </aside>
      <main className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md animate-rise">
          <div className="mb-10 flex items-center justify-between lg:hidden"><CloudNetLogo /><Link to="/" className="text-xs text-muted-foreground">Back home</Link></div>
          {confirmationSent ? (
            <div className="surface-panel rounded-2xl p-8 text-center"><div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success/10 text-success"><Mail className="size-7" /></div><h2 className="mt-6 text-2xl font-bold">Check your email</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">We sent a confirmation link to <span className="font-medium text-foreground">{email}</span>. Confirm your account to open your workspace.</p><Button variant="outline" className="mt-7 w-full" onClick={() => switchMode("signin")}>Back to sign in</Button></div>
          ) : (
            <>
              <Link to="/" className="mb-7 hidden items-center gap-2 text-xs text-muted-foreground hover:text-foreground lg:inline-flex"><ArrowLeft className="size-3.5" />Back to CloudNet</Link>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{mode === "signup" ? "Start building" : mode === "forgot" ? "Account recovery" : "Welcome back"}</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight">{mode === "signup" ? "Create your workspace" : mode === "forgot" ? "Reset your password" : "Sign in to CloudNet"}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{mode === "signup" ? "Your free Linux cloud is a few details away." : mode === "forgot" ? "We’ll email you a secure password reset link." : "Your environments are waiting for you."}</p>
              <form onSubmit={submit} className="mt-8 space-y-5">
                {mode === "signup" && <div className="space-y-2"><Label htmlFor="display-name">Display name</Label><div className="relative"><UserRound className="absolute left-3 top-3 size-4 text-muted-foreground" /><Input id="display-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required maxLength={60} className="h-11 bg-card pl-10" placeholder="Your name" /></div></div>}
                <div className="space-y-2"><Label htmlFor="email">Email address</Label><div className="relative"><Mail className="absolute left-3 top-3 size-4 text-muted-foreground" /><Input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="h-11 bg-card pl-10" placeholder="you@example.com" /></div></div>
                {mode !== "forgot" && <div className="space-y-2"><div className="flex items-center justify-between"><Label htmlFor="password">Password</Label>{mode === "signin" && <button type="button" onClick={() => switchMode("forgot")} className="text-xs text-primary hover:underline">Forgot password?</button>}</div><div className="relative"><KeyRound className="absolute left-3 top-3 size-4 text-muted-foreground" /><Input id="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required className="h-11 bg-card pl-10" placeholder="At least 8 characters" /></div></div>}
                <Button type="submit" disabled={pending} className="h-11 w-full font-semibold">{pending ? <LoaderCircle className="animate-spin" /> : mode === "signup" ? <>Create free account<ArrowRight /></> : mode === "forgot" ? <>Send reset link<Mail /></> : <>Sign in<ArrowRight /></>}</Button>
              </form>
              <p className="mt-7 text-center text-sm text-muted-foreground">{mode === "signup" ? "Already have an account?" : "New to CloudNet?"}<button onClick={() => switchMode(mode === "signup" ? "signin" : "signup")} className="ml-1.5 font-semibold text-primary hover:underline">{mode === "signup" ? "Sign in" : "Create an account"}</button></p>
              <p className="mt-8 text-center text-[11px] leading-5 text-muted-foreground">Your account is protected by secure sessions and email confirmation.</p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
