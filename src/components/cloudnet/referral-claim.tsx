import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { claimReferral } from "@/lib/referrals.functions";
import { REFERRAL_STORAGE_KEY } from "@/lib/referrals";
import { userFacingError } from "@/lib/cloudnet";

export function ReferralClaim() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const code = window.localStorage.getItem(REFERRAL_STORAGE_KEY);
    if (!code) return;
    window.localStorage.removeItem(REFERRAL_STORAGE_KEY);
    void claimReferral({ data: { code } }).then(async () => {
      toast.success("Referral invitation applied. Your friend’s verified progress has increased.");
      await queryClient.invalidateQueries({ queryKey: ["cloudnet"] });
    }).catch((error: unknown) => {
      toast.error(userFacingError(error));
    });
  }, [queryClient]);

  return null;
}
