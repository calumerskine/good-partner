import { useQuery } from "@tanstack/react-query";
import {
  fetchLifetimeStats,
  lifetimeStatsQueryKey,
} from "@/utils/supabase/api/completions";

/** Days kept and the live streak across every program — Profile's figures. */
export function useLifetimeStats() {
  return useQuery({ queryKey: lifetimeStatsQueryKey, queryFn: fetchLifetimeStats });
}
