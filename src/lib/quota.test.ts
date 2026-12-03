import { describe, expect, it } from "vitest";
import { assertSandboxQuota } from "./quota";

const limits = { max_sandboxes: 2, max_cpu: 4, max_memory_gb: 8, max_storage_gb: 20 };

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

  it("blocks allocations above twenty total GiB of storage", () => {
    expect(() => assertSandboxQuota(limits, [{ cpu: 1, memory_gb: 2, disk_gb: 10 }], { cpu: 1, memoryGb: 2, diskGb: 20 })).toThrow("30 of 20 GiB");
  });

  it("allows an allocation exactly at every free-plan limit", () => {
    expect(() => assertSandboxQuota(limits, [{ cpu: 2, memory_gb: 4, disk_gb: 10 }], { cpu: 2, memoryGb: 4, diskGb: 10 })).not.toThrow();
  });
});
