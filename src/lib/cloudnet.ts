import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";

export type SandboxRecord = Tables<"sandboxes">;
export type ProfileRecord = Tables<"profiles">;
export type SandboxEventRecord = Tables<"sandbox_events">;

export const SANDBOX_IMAGES = [
  { id: "debian:12-slim", name: "Debian 12", detail: "Minimal, stable Linux" },
  { id: "ubuntu:24.04", name: "Ubuntu 24.04 LTS", detail: "Long-term support" },
  { id: "python:3.12-slim", name: "Python 3.12", detail: "Debian + Python" },
  { id: "node:22-bookworm-slim", name: "Node.js 22", detail: "Debian + Node.js" },
] as const;

export const RESOURCE_PRESETS = [
  { cpu: 1, memoryGb: 2, label: "Starter" },
  { cpu: 2, memoryGb: 4, label: "Standard" },
  { cpu: 4, memoryGb: 8, label: "Performance" },
] as const;

export const createSandboxSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Use at least 2 characters")
    .max(40, "Use at most 40 characters")
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9 _-]+$/, "Use letters, numbers, spaces, dashes, or underscores"),
  image: z.enum(SANDBOX_IMAGES.map((image) => image.id) as [string, ...string[]]),
  cpu: z.number().int().min(1).max(4),
  memoryGb: z.number().int().min(1).max(8),
  diskGb: z.number().int().min(5).max(10),
});

export type CreateSandboxInput = z.infer<typeof createSandboxSchema>;
export type SandboxAction = "start" | "stop" | "restart" | "delete";

export const sandboxIdSchema = z.string().uuid();
export const commandSchema = z.object({
  sandboxId: sandboxIdSchema,
  command: z.string().min(1).max(4000),
});
export const pathSchema = z
  .string()
  .min(1)
  .max(512)
  .refine((value) => !value.includes("\0"), "Invalid path");

export type CommandStart = { commandId: string; sessionId: string };
export type CommandResult = {
  commandId: string;
  output: string;
  running: boolean;
  exitCode: number | null;
};
export type SandboxMetrics = {
  cpuUsedPct: number;
  cpuCount: number;
  memUsed: number;
  memTotal: number;
  diskUsed: number;
  diskTotal: number;
  timestamp: string;
};
export type SandboxFile = {
  name: string;
  path: string;
  isDir: boolean;
  size: number;
  modifiedAt: string;
  permissions: string;
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;
  return `${value >= 10 || index === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`;
}

export function formatDate(value: string | null): string {
  if (!value) return "Never";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function statusLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function userFacingError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/quota|limit|suspended|unauthorized|forbidden|not found|invalid|required|characters/i.test(message)) {
    return message.replace(/^Error:\s*/i, "");
  }
  return "CloudNet could not complete that operation. Check the sandbox state and try again.";
}
