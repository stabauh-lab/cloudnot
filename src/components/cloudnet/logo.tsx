import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function CloudNetMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={cn("size-9", className)}>
      <rect x="1" y="1" width="38" height="38" rx="11" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.25" />
      <path d="M12.2 25.8h15.4a5.2 5.2 0 0 0 .5-10.37 8.3 8.3 0 0 0-15.7-1.73 6.1 6.1 0 0 0-.2 12.1Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="m16.5 20 3.1 3.1 5.2-6.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="29.5" cy="10.5" r="2" fill="currentColor" />
    </svg>
  );
}

export function CloudNetLogo({ to = "/", compact = false }: { to?: string; compact?: boolean }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 text-primary" aria-label="CloudNet home">
      <CloudNetMark />
      {!compact && <span className="text-xl font-extrabold tracking-tight text-foreground">Cloud<span className="text-primary">Net</span></span>}
    </Link>
  );
}
