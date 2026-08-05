import { useQuery } from "@tanstack/react-query";
import {
  fetchPaywallPage,
  fetchProfilePage,
  fetchTodayPage,
  paywallPageQueryKey,
  profilePageQueryKey,
  todayPageQueryKey,
} from "@/utils/sanity/api/pages";

export function useTodayPage() {
  return useQuery({ queryKey: todayPageQueryKey, queryFn: fetchTodayPage });
}

export function useProfilePage() {
  return useQuery({ queryKey: profilePageQueryKey, queryFn: fetchProfilePage });
}

export function usePaywallPage() {
  return useQuery({ queryKey: paywallPageQueryKey, queryFn: fetchPaywallPage });
}
