import type { CreateSandboxInput, ProfileRecord, SandboxRecord } from "./cloudnet";

export type QuotaUsage = Pick<SandboxRecord, "cpu" | "memory_gb" | "disk_gb">;

export function assertSandboxQuota(
  profile: Pick<ProfileRecord, "max_sandboxes" | "max_cpu" | "max_memory_gb" | "max_storage_gb">,
  existing: QuotaUsage[],
  requested: Pick<CreateSandboxInput, "cpu" | "memoryGb" | "diskGb">,
): void {
  if (existing.length >= profile.max_sandboxes) {
    throw new Error(`Sandbox limit reached (${profile.max_sandboxes}). Delete a sandbox before creating another.`);
  }
  const allocated = existing.reduce(
    (total, sandbox) => ({
      cpu: total.cpu + sandbox.cpu,
      memoryGb: total.memoryGb + sandbox.memory_gb,
      diskGb: total.diskGb + sandbox.disk_gb,
    }),
    { cpu: 0, memoryGb: 0, diskGb: 0 },
  );
  if (allocated.cpu + requested.cpu > profile.max_cpu) {
    throw new Error(`CPU quota exceeded. ${allocated.cpu + requested.cpu} of ${profile.max_cpu} vCPU would be allocated.`);
  }
  if (allocated.memoryGb + requested.memoryGb > profile.max_memory_gb) {
    throw new Error(`Memory quota exceeded. ${allocated.memoryGb + requested.memoryGb} of ${profile.max_memory_gb} GiB would be allocated.`);
  }
  if (allocated.diskGb + requested.diskGb > profile.max_storage_gb) {
    throw new Error(`Storage quota exceeded. ${allocated.diskGb + requested.diskGb} of ${profile.max_storage_gb} GiB would be allocated.`);
  }
}
