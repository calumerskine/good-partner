import type { UserProgress } from "@/utils/supabase/types/user-progress";

export const userProgressQueryKey = ["user-progress"] as const;

// TODO: replace with Supabase client call once account creation is wired up
export async function fetchUserProgress(): Promise<UserProgress> {
  return {
    programId: 1,
    programName: "Showing up fully",
    currentWeek: 1,
    weekTheme: "Daily anchors",
    completedActions: 3,
    totalActions: 20,
    todayActionId: "action-phone-free-10",
  };
}
