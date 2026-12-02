import { cn } from "@/lib/utils";
import { statusLabel } from "@/lib/cloudnet";

const styles: Record<string, string> = {
  running: "border-success/20 bg-success/10 text-success",
  stopped: "border-border bg-secondary/60 text-muted-foreground",
  error: "border-destructive/25 bg-destructive/10 text-destructive",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const style = styles[status] ?? "border-warning/20 bg-warning/10 text-warning";
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-semibold", style, className)}>
      <span className={cn("status-dot size-1.5", status !== "running" && status !== "stopped" && status !== "error" && "animate-pulse-soft")} />
      {statusLabel(status)}
    </span>
  );
}
