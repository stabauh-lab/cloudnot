import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KeyRound, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { CloudNetLogo } from "@/components/cloudnet/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Reset your CloudNet password" },
    { name: "description", content: "Choose a new password for your CloudNet account." },
    { property: "og:title", content: "Reset your CloudNet password" },
    { property: "og:description", content: "Choose a new password for your CloudNet account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ResetPassword,
});

function ResetPassword() {
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setRecovery(true);
    const { data } = supabase.auth.onAuthStateChange((event) => { if (event === "PASSWORD_RECOVERY") setRecovery(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setPending(true);
    const { error } = await supabase.auth.updateUser({ password });
    setPending(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password updated. You can now sign in.");
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }
  return <main className="flex min-h-screen items-center justify-center bg-background px-5"><div className="w-full max-w-md"><CloudNetLogo /><div className="surface-panel mt-8 rounded-2xl p-7"><div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><KeyRound /></div><h1 className="mt-6 text-2xl font-bold">Choose a new password</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Use at least 8 characters for your CloudNet account.</p>{recovery ? <form onSubmit={submit} className="mt-6 space-y-5"><div className="space-y-2"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 bg-background" /></div><Button disabled={pending} className="h-11 w-full">{pending && <LoaderCircle className="animate-spin" />}Update password</Button></form> : <div className="mt-6 rounded-xl border border-warning/20 bg-warning/5 p-4 text-sm leading-6 text-warning">Open this page from the password recovery link in your email.</div>}<Link to="/auth" className="mt-6 block text-center text-xs text-primary hover:underline">Return to sign in</Link></div></div></main>;
}
