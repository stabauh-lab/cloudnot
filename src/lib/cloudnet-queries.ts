import { queryOptions } from "@tanstack/react-query";
import { getAdminOverview, getDashboard, getSandboxDetail } from "./cloudnet.functions";
import { getReferralOverview } from "./referrals.functions";

export const dashboardQueryOptions = () => queryOptions({
  queryKey: ["cloudnet", "dashboard"],
  queryFn: () => getDashboard(),
  staleTime: 15_000,
});

export const sandboxDetailQueryOptions = (sandboxId: string) => queryOptions({
  queryKey: ["cloudnet", "sandbox", sandboxId],
  queryFn: () => getSandboxDetail({ data: { sandboxId } }),
  staleTime: 10_000,
});

export const adminQueryOptions = () => queryOptions({
  queryKey: ["cloudnet", "admin"],
  queryFn: () => getAdminOverview(),
  staleTime: 15_000,
});

export const referralOverviewQueryOptions = () => queryOptions({
  queryKey: ["cloudnet", "referrals"],
  queryFn: () => getReferralOverview(),
  staleTime: 15_000,
});
