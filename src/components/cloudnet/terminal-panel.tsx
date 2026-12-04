import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ExternalLink, LoaderCircle, RotateCcw, TerminalSquare } from "lucide-react";
import { getTerminalUrl } from "@/lib/cloudnet.functions";
import { userFacingError } from "@/lib/cloudnet";
import { Button } from "@/components/ui/button";

export function TerminalPanel({ sandboxId, sandboxName }: { sandboxId: string; sandboxName: string }) {
  const [terminal, setTerminal] = useState<{ url: string; expiresAt: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [connection, setConnection] = useState(0);

  useEffect(() => {
    let disposed = false;
    setTerminal(null);
    setError(null);
    setLoaded(false);
    void getTerminalUrl({ data: { sandboxId } }).then((result) => {
      if (!disposed) setTerminal(result);
    }).catch((reason: unknown) => {
      if (!disposed) setError(userFacingError(reason));
    });
    return () => { disposed = true; };
  }, [sandboxId, connection]);

  useEffect(() => {
    if (!terminal) return;
    const timeout = window.setTimeout(() => {
      setTerminal(null);
      setError("Terminal access expired. Reconnect to continue.");
      setLoaded(false);
    }, Math.max(0, terminal.expiresAt - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [terminal]);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-terminal">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-border bg-card/60 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2"><TerminalSquare className="size-4 text-primary" /><span className="text-xs font-medium">Browser terminal</span></div>
        <div className="flex gap-1">
          {terminal && <Button variant="ghost" size="sm" asChild><Link to="/terminal/$sandboxId" params={{ sandboxId }}><ExternalLink />Open</Link></Button>}
          <Button variant="ghost" size="sm" onClick={() => setConnection((value) => value + 1)}><RotateCcw />Reconnect</Button>
        </div>
      </div>
      <div className="relative h-[460px] sm:h-[540px]">
        {terminal && <iframe key={terminal.url} src={terminal.url} title={`Linux terminal — ${sandboxName}`} className="absolute inset-0 h-full w-full border-0 bg-terminal" referrerPolicy="no-referrer" allow="clipboard-read; clipboard-write" onLoad={() => setLoaded(true)} />}
        {!error && !loaded && <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-terminal"><LoaderCircle className="animate-spin text-primary" aria-label="Loading browser terminal" /></div>}
        {error && <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-5 text-center"><p className="max-w-md text-sm text-destructive">{error}</p><Button variant="outline" onClick={() => setConnection((value) => value + 1)}><RotateCcw />Reconnect</Button></div>}
      </div>
    </div>
  );
}
