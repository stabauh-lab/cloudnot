export const REFERRAL_STORAGE_KEY = "cloudnet_referral_code";
export const REFERRAL_MEMORY_GB = 32;

export const TOP_TIER_COUNTRIES = [
  "US", "CA", "GB", "AU", "NZ", "DE", "FR", "NL", "SE", "NO",
  "DK", "FI", "CH", "AT", "BE", "IE", "LU", "JP", "SG",
] as const;

export function requiredReferrals(countryCode: string | null | undefined): number {
  return TOP_TIER_COUNTRIES.includes(countryCode?.toUpperCase() as (typeof TOP_TIER_COUNTRIES)[number]) ? 10 : 20;
}

export function qualifiedForReferralReward(verifiedCount: number, countryCode: string | null | undefined): boolean {
  return verifiedCount >= requiredReferrals(countryCode);
}
