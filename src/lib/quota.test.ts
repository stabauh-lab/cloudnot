import { describe, expect, it } from "vitest";
import { assertSandboxQuota } from "./quota";
import { createSandboxSchema } from "./cloudnet";

const limits = { max_sandboxes: 2, max_cpu: 4, max_memory_gb: 8, max_storage_gb: 10 };

describe("CloudNet free-plan quotas", () => {
  it("blocks a third sandbox when the two-sandbox limit is reached", () => {
    const existing = [{ cpu: 1, memory_gb: 2, disk_gb: 5 }, { cpu: 1, memory_gb: 2, disk_gb: 5 }];
    expect(() => assertSandboxQuota(limits, existing, { cpu: 1, memoryGb: 2, diskGb: 5 })).toThrow("Sandbox limit reached (2)");
  });

  it("blocks allocations above four total vCPU", () => {
    expect(() => assertSandboxQuota(limits, [{ cpu: 2, memory_gb: 2, disk_gb: 5 }], { cpu: 4, memoryGb: 2, diskGb: 5 })).toThrow("6 of 4 vCPU");
  });

  it("blocks allocations above eight total GiB of memory", () => {
    expect(() => assertSandboxQuota(limits, [{ cpu: 1, memory_gb: 4, disk_gb: 5 }], { cpu: 1, memoryGb: 8, diskGb: 5 })).toThrow("12 of 8 GiB");
  });

  it("blocks allocations above ten total GiB of storage", () => {
    expect(() => assertSandboxQuota(limits, [{ cpu: 1, memory_gb: 2, disk_gb: 10 }], { cpu: 1, memoryGb: 2, diskGb: 5 })).toThrow("15 of 10 GiB");
  });

  it("rejects a sandbox above 10 GiB and accepts exactly 10 GiB", () => {
    const input = { name: "test-sandbox", image: "debian:12-slim", cpu: 1, memoryGb: 2 };
    expect(createSandboxSchema.safeParse({ ...input, diskGb: 11 }).success).toBe(false);
    expect(createSandboxSchema.safeParse({ ...input, diskGb: 10 }).success).toBe(true);
  });

  it("allows an allocation exactly at every free-plan limit", () => {
    expect(() => assertSandboxQuota(limits, [{ cpu: 2, memory_gb: 4, disk_gb: 5 }], { cpu: 2, memoryGb: 4, diskGb: 5 })).not.toThrow();
  });
});
