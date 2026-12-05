import { describe, expect, it } from "vitest";
import { qualifiedForReferralReward, REFERRAL_MEMORY_GB, requiredReferrals } from "./referrals";

describe("country-based referral rewards", () => {
  it("sets the confirmed reward to 32 GiB total memory", () => {
    expect(REFERRAL_MEMORY_GB).toBe(32);
  });

  it("requires exactly 10 verified members for top-tier countries such as the USA", () => {
    expect(requiredReferrals("US")).toBe(10);
    expect(qualifiedForReferralReward(9, "US")).toBe(false);
    expect(qualifiedForReferralReward(10, "US")).toBe(true);
  });

  it("requires exactly 20 verified members for other countries", () => {
    expect(requiredReferrals("NP")).toBe(20);
    expect(qualifiedForReferralReward(19, "NP")).toBe(false);
    expect(qualifiedForReferralReward(20, "NP")).toBe(true);
  });

  it("uses the 20-member requirement when the country is unavailable", () => {
    expect(requiredReferrals(null)).toBe(20);
    expect(requiredReferrals("ZZ")).toBe(20);
  });
});
