import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, CheckCircle2, Copy, Gift, Globe2, MemoryStick, UserPlus, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/cloudnet/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { referralOverviewQueryOptions } from "@/lib/cloudnet-queries";
import { formatDate } from "@/lib/cloudnet";

export const Route = createFileRoute("/_authenticated/referrals")({
  loader: ({ context }) => context.queryClient.ensureQueryData(referralOverviewQueryOptions()),
  head: () => ({ meta: [
    { title: "Referral rewards — CloudNet" },
    { name: "description", content: "Invite real friends to CloudNet and unlock 32 GiB total memory through verified referrals." },
    { property: "og:title", content: "Referral rewards — CloudNet" },
    { property: "og:description", content: "Share your private invitation link and track genuine verified referral progress." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ReferralsPage,
});

function ReferralsPage() {
  const { data } = useSuspenseQuery(referralOverviewQueryOptions());
  const [referralLink, setReferralLink] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setReferralLink(`${window.location.origin}/?ref=${data.referralCode}`);
  }, [data.referralCode]);

  const countryName = data.countryCode === "ZZ"
    ? "Country unavailable"
    : new Intl.DisplayNames(["en"], { type: "region" }).of(data.countryCode) ?? data.countryCode;
  const progress = Math.min(100, (data.verifiedCount / data.requiredReferrals) * 100);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      toast.success("Referral link copied");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Select the link and copy it manually.");
    }
  }

  return (
    <>
      <PageHeading eyebrow="Referral rewards" title="Build together. Unlock more memory." description="Invite real friends to CloudNet. Confirmed new accounts automatically count toward your 32 GiB total memory upgrade." />
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <section className="surface-panel relative overflow-hidden rounded-2xl p-6 sm:p-8">
            <div className="grid-fade pointer-events-none absolute inset-0" />
            <div className="relative">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                <div><div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Gift className="size-6" /></div><p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-primary">Your referral reward</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight">32 GiB total memory</h2><p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">Your current account limit is {data.memoryLimitGb} GiB. The upgrade applies automatically when you reach your requirement.</p></div>
                <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${data.rewardUnlocked ? "bg-success/10 text-success" : "bg-secondary text-muted-foreground"}`}>{data.rewardUnlocked ? "Reward unlocked" : "In progress"}</span>
              </div>
              <div className="mt-8"><div className="mb-3 flex items-end justify-between"><div><span className="font-mono text-2xl font-bold">{data.verifiedCount}</span><span className="ml-2 text-sm text-muted-foreground">of {data.requiredReferrals} verified members</span></div><span className="font-mono text-sm text-primary">{Math.floor(progress)}%</span></div><Progress value={progress} className="h-2.5" /><p className="mt-3 text-xs text-muted-foreground">{data.qualified ? "Your requirement is complete. The memory reward is applied to your account." : `${data.remaining} more confirmed ${data.remaining === 1 ? "member" : "members"} to go.`}</p></div>
            </div>
          </section>

          <section className="surface-panel rounded-2xl p-6">
            <div className="flex items-center gap-3"><UserPlus className="size-5 text-primary" /><div><h2 className="text-sm font-semibold">Your invitation link</h2><p className="mt-1 text-xs text-muted-foreground">New members should join through this link and confirm their email within 24 hours.</p></div></div>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row"><Input readOnly value={referralLink} aria-label="Your referral link" className="h-11 flex-1 bg-background font-mono text-xs" onFocus={(event) => event.target.select()} /><Button onClick={copyLink} disabled={!referralLink} className="h-11 sm:w-28">{copied ? <Check /> : <Copy />}{copied ? "Copied" : "Copy link"}</Button></div>
          </section>

          <section className="surface-panel rounded-2xl p-6">
            <h2 className="text-sm font-semibold">Recent verified members</h2>
            <div className="mt-5 space-y-4">{data.recent.length === 0 ? <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center"><UsersRound className="mx-auto size-6 text-muted-foreground" /><p className="mt-3 text-sm text-muted-foreground">No verified referrals yet. Share your link to get started.</p></div> : data.recent.map((referral, index) => <div key={referral.id} className="flex items-center gap-3 border-b border-border pb-4 last:border-0 last:pb-0"><span className="flex size-8 items-center justify-center rounded-full bg-success/10 text-success"><CheckCircle2 className="size-4" /></span><div><p className="text-sm font-medium">Verified member {data.verifiedCount - index}</p><p className="mt-0.5 text-xs text-muted-foreground">Joined {formatDate(referral.created_at)}</p></div></div>)}</div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="surface-panel rounded-2xl p-6"><Globe2 className="size-5 text-primary" /><h2 className="mt-4 text-sm font-semibold">Your country requirement</h2><p className="mt-3 text-2xl font-bold">{countryName}</p><div className="mt-5 space-y-3 text-xs leading-5 text-muted-foreground"><p className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2.5"><span>Top-tier countries</span><span className="font-mono font-semibold text-foreground">10 members</span></p><p className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2.5"><span>Other or unknown countries</span><span className="font-mono font-semibold text-foreground">20 members</span></p></div><p className="mt-4 text-xs leading-5 text-muted-foreground">Your country is detected from the secure connection, not from an editable profile field.</p></section>
          <section className="rounded-2xl border border-border bg-secondary/20 p-6"><MemoryStick className="size-5 text-primary" /><h2 className="mt-4 text-sm font-semibold">How the upgrade works</h2><ol className="mt-5 space-y-5">{["Share your unique invitation link.", "Your friend creates a new account and confirms their email.", "Their membership counts automatically. At the threshold, your total memory limit rises to 32 GiB."].map((step, index) => <li key={step} className="flex gap-3 text-xs leading-5 text-muted-foreground"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono font-semibold text-primary">{index + 1}</span>{step}</li>)}</ol><p className="mt-5 border-t border-border pt-4 text-[11px] leading-5 text-muted-foreground">Only real confirmed accounts count. CPU, sandbox count, and storage limits stay unchanged.</p></section>
        </aside>
      </div>
    </>
  );
}
