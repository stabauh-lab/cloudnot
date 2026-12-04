import { useEffect, useRef, useState, type ReactNode } from "react";
import { LoaderCircle, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { CloudNetLogo } from "./logo";
import { Button } from "@/components/ui/button";
import { shouldOpenSponsor, SPONSOR_URL } from "@/lib/sponsorship";

type AccessState = "checking" | "allowed" | "blocked";

export function SponsorAccess({ children }: { children: ReactNode }) {
  const baitRef = useRef<HTMLDivElement>(null);
  const clickCount = useRef(0);
  const [access, setAccess] = useState<AccessState>("checking");
  const [checkNumber, setCheckNumber] = useState(0);

  useEffect(() => {
    setAccess("checking");
    const timer = window.setTimeout(() => {
      const bait = baitRef.current;
      if (!bait) return;
      const style = window.getComputedStyle(bait);
      const blocked = bait.offsetHeight === 0
        || bait.offsetWidth === 0
        || bait.getClientRects().length === 0
        || style.display === "none"
        || style.visibility === "hidden"
        || style.opacity === "0"
        || style.contentVisibility === "hidden";
      setAccess(blocked ? "blocked" : "allowed");
    }, 500);
    return () => window.clearTimeout(timer);
  }, [checkNumber]);

  useEffect(() => {
    if (access !== "allowed") return;

    function openSponsorOnClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("[data-sponsor-link]")) return;

      clickCount.current += 1;
      if (!shouldOpenSponsor(clickCount.current)) return;

      const sponsorTab = window.open("about:blank", "_blank");
      if (!sponsorTab) {
        toast.error("Allow pop-ups so the sponsored link can open in a new tab.");
        return;
      }
      sponsorTab.opener = null;
      sponsorTab.location.replace(SPONSOR_URL);
    }

    document.addEventListener("click", openSponsorOnClick, true);
    return () => document.removeEventListener("click", openSponsorOnClick, true);
  }, [access]);

  return (
    <>
      <div
        ref={baitRef}
        aria-hidden="true"
        className="adsbygoogle ad-banner advertising"
        style={{ position: "absolute", left: "-10000px", top: 0, width: "1px", height: "1px", pointerEvents: "none" }}
      />
      {access === "checking" && (
        <main className="flex min-h-screen items-center justify-center bg-background px-5">
          <div className="text-center"><CloudNetLogo /><p className="mt-5 flex items-center justify-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />Checking sponsor access…</p></div>
        </main>
      )}
      {access === "blocked" && (
        <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10">
          <section role="alert" className="surface-panel w-full max-w-md rounded-2xl p-7 text-center sm:p-9">
            <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-warning/10 text-warning"><ShieldAlert className="size-6" /></div>
            <h1 className="mt-5 text-2xl font-bold tracking-tight">Disable your ad blocker</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">CloudNet is supported by sponsored links. Disable your ad blocker for this site, then check again to access your workspace.</p>
            <Button className="mt-6 w-full" onClick={() => setCheckNumber((value) => value + 1)}>I’ve disabled it — check again</Button>
          </section>
        </main>
      )}
      {access === "allowed" && children}
    </>
  );
}
