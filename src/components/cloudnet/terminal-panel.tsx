import { useCallback, useEffect, useRef, useState } from "react";
import type { Terminal } from "@xterm/xterm";
import { LoaderCircle, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { executeCommand, pollCommand } from "@/lib/cloudnet.functions";
import { userFacingError } from "@/lib/cloudnet";
import { Button } from "@/components/ui/button";

export function TerminalPanel({ sandboxId, sandboxName }: { sandboxId: string; sandboxName: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<Terminal | null>(null);
  const bufferRef = useRef("");
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef(0);
  const busyRef = useRef(false);
  const aliveRef = useRef(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<"connecting" | "connected" | "error">("connecting");
  const [connection, setConnection] = useState(0);

  const prompt = useCallback(() => terminalRef.current?.write("cloudnet$ "), []);
  const setRunning = useCallback((value: boolean) => { busyRef.current = value; setBusy(value); }, []);

  const runCommand = useCallback(async (command: string) => {
    const terminal = terminalRef.current;
    if (!terminal) return;
    setRunning(true);
    try {
      const started = await executeCommand({ data: { sandboxId, command } });
      let outputLength = 0;
      let running = true;
      while (running && aliveRef.current) {
        await new Promise((resolve) => window.setTimeout(resolve, 800));
        const result = await pollCommand({ data: { sandboxId, sessionId: started.sessionId, commandId: started.commandId } });
        const nextOutput = result.output.slice(outputLength);
        if (nextOutput) terminal.write(nextOutput.replace(/\r?\n/g, "\r\n"));
        outputLength = result.output.length;
        running = result.running;
        if (!running) {
          if (result.output && !result.output.endsWith("\n")) terminal.write("\r\n");
          if (result.exitCode !== 0) terminal.write(`\r\n[process exited ${result.exitCode ?? "unknown"}]\r\n`);
        }
      }
      setStatus("connected");
    } catch (error) {
      terminal.write(`\r\n${userFacingError(error)}\r\n`);
      setStatus("error");
    } finally {
      if (aliveRef.current) { setRunning(false); prompt(); }
    }
  }, [prompt, sandboxId, setRunning]);

  useEffect(() => {
    aliveRef.current = true;
    let disposed = false;
    let terminal: Terminal | null = null;
    setStatus("connecting");
    async function mount() {
      const [{ Terminal: XTerm }, { FitAddon }, { WebLinksAddon }] = await Promise.all([
        import("@xterm/xterm"), import("@xterm/addon-fit"), import("@xterm/addon-web-links"),
      ]);
      if (disposed || !hostRef.current) return;
      const colors = getComputedStyle(document.documentElement);
      const fit = new FitAddon();
      terminal = new XTerm({
        cursorBlink: true,
        fontFamily: '"IBM Plex Mono", monospace',
        fontSize: 13,
        lineHeight: 1.5,
        scrollback: 5000,
        theme: {
          background: colors.getPropertyValue("--terminal").trim(),
          foreground: colors.getPropertyValue("--terminal-foreground").trim(),
          cursor: colors.getPropertyValue("--primary").trim(),
          selectionBackground: colors.getPropertyValue("--secondary").trim(),
        },
      });
      terminalRef.current = terminal;
      terminal.loadAddon(fit);
      terminal.loadAddon(new WebLinksAddon());
      terminal.open(hostRef.current);
      fit.fit();
      terminal.writeln("CloudNet secure Linux session");
      terminal.writeln(`Connected workspace: ${sandboxName}`);
      terminal.writeln("Commands execute in your real sandbox. Type 'clear' to clear this view.\r\n");
      terminal.write("cloudnet$ ");
      setStatus("connected");
      const resize = new ResizeObserver(() => { try { fit.fit(); } catch { /* terminal is closing */ } });
      resize.observe(hostRef.current);
      terminal.onData((data) => {
        if (busyRef.current) return;
        for (const char of data) {
          if (char === "\r" || char === "\n") {
            const command = bufferRef.current.trim();
            bufferRef.current = ""; terminal?.write("\r\n");
            if (!command) { prompt(); continue; }
            historyRef.current.push(command); historyIndexRef.current = historyRef.current.length;
            if (command === "clear") { terminal?.clear(); prompt(); } else void runCommand(command);
          } else if (char === "\x7f") {
            if (bufferRef.current.length) { bufferRef.current = bufferRef.current.slice(0, -1); terminal?.write("\b \b"); }
          } else if (char === "\x03") {
            bufferRef.current = ""; terminal?.write("^C\r\n"); prompt();
          } else if (char >= " " || char === "\t") {
            bufferRef.current += char; terminal?.write(char);
          }
        }
      });
      terminal.attachCustomKeyEventHandler((event) => {
        if (event.type !== "keydown" || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return true;
        const history = historyRef.current;
        if (!history.length) return false;
        historyIndexRef.current = event.key === "ArrowUp" ? Math.max(0, historyIndexRef.current - 1) : Math.min(history.length, historyIndexRef.current + 1);
        const command = history[historyIndexRef.current] ?? "";
        terminal?.write(`\r\x1b[2Kcloudnet$ ${command}`);
        bufferRef.current = command;
        return false;
      });
      return () => resize.disconnect();
    }
    mount();
    return () => { disposed = true; aliveRef.current = false; terminal?.dispose(); terminalRef.current = null; };
  }, [connection, prompt, runCommand, sandboxName]);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-terminal">
      <div className="flex h-12 items-center justify-between border-b border-border bg-card/60 px-3 sm:px-4">
        <div className="flex items-center gap-2"><span className={`status-dot ${status === "connected" ? "text-success" : status === "error" ? "text-destructive" : "text-warning"}`} /><span className="text-xs font-medium">{status === "connected" ? busy ? "Command running" : "Connected" : status === "error" ? "Connection issue" : "Connecting"}</span><span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">/ stateful bash session</span></div>
        <div className="flex gap-1"><Button variant="ghost" size="sm" onClick={() => { terminalRef.current?.clear(); prompt(); }} disabled={busy}><Trash2 />Clear</Button><Button variant="ghost" size="sm" onClick={() => setConnection((value) => value + 1)} disabled={busy}><RotateCcw />Reconnect</Button></div>
      </div>
      <div className="relative h-[460px] sm:h-[540px]"><div ref={hostRef} className="absolute inset-0" />{status === "connecting" && <div className="absolute inset-0 flex items-center justify-center bg-terminal"><LoaderCircle className="animate-spin text-primary" /></div>}</div>
      <div className="border-t border-border px-4 py-2 font-mono text-[10px] text-muted-foreground">↑↓ history · Ctrl+C new prompt · Real stdout / stderr</div>
    </div>
  );
}
