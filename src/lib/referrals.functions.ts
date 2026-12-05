import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { qualifiedForReferralReward, requiredReferrals } from "./referrals";

type AuthContext = { supabase: SupabaseClient<Database>; userId: string };

function requestCountry(): string {
  const header = getRequestHeader("cf-ipcountry")?.toUpperCase() ?? "ZZ";
  return /^[A-Z]{2}$/.test(header) && header !== "XX" && header !== "T1" ? header : "ZZ";
}

export const getReferralOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = context as AuthContext;
    const countryCode = requestCountry();
    const { data: profile, error: profileError } = await ctx.supabase
      .from("profiles")
      .select("referral_code,country_code,referral_rewarded_at,max_memory_gb")
      .eq("id", ctx.userId)
      .single();
    if (profileError || !profile) throw new Error("Could not load your referral progress.");

    if (profile.country_code !== countryCode) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.from("profiles").update({ country_code: countryCode }).eq("id", ctx.userId);
      if (error) throw new Error("Could not confirm your referral region.");
    }

    const [{ count, error: countError }, { data: recent, error: recentError }] = await Promise.all([
      ctx.supabase.from("referrals").select("id", { count: "exact", head: true }).eq("referrer_id", ctx.userId),
      ctx.supabase.from("referrals").select("id,created_at").eq("referrer_id", ctx.userId).order("created_at", { ascending: false }).limit(20),
    ]);
    if (countError || recentError) throw new Error("Could not load your verified referrals.");

    const verifiedCount = count ?? 0;
    const required = requiredReferrals(countryCode);
    return {
      referralCode: profile.referral_code,
      countryCode,
      verifiedCount,
      requiredReferrals: required,
      remaining: Math.max(0, required - verifiedCount),
      qualified: qualifiedForReferralReward(verifiedCount, countryCode),
      rewardUnlocked: Boolean(profile.referral_rewarded_at),
      memoryLimitGb: profile.max_memory_gb,
      recent: recent ?? [],
    };
  });

export const claimReferral = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{10}$/) }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    const { data: authData, error: authError } = await ctx.supabase.auth.getUser();
    if (authError || !authData.user) throw new Error("Your account could not be verified.");
    if (!authData.user.email_confirmed_at) throw new Error("Confirm your email before claiming a referral invitation.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("claim_referral", {
      _referred_id: ctx.userId,
      _code: data.code,
      _country_code: requestCountry(),
    });
    if (error) {
      const safeMessages = ["24 hours", "not valid", "own account", "already claimed"];
      const message = safeMessages.some((part) => error.message.includes(part)) ? error.message : "CloudNet could not claim this referral invitation.";
      throw new Error(message);
    }
    const payload = result as { referral_count?: number; required_referrals?: number; qualified?: boolean } | null;
    return {
      claimed: true,
      referralCount: Number(payload?.referral_count ?? 0),
      requiredReferrals: Number(payload?.required_referrals ?? 20),
      qualified: Boolean(payload?.qualified),
    };
  });
