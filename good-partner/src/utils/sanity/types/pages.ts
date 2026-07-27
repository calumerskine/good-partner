/** Fixed set — mirrors the `reflection` check constraint in Supabase. */
export type ReflectionValue = "easy" | "insightful" | "challenging";

export type ReflectionOption = {
  value: ReflectionValue;
  label: string;
};

export type Page = {
  _id: string;
  title: string;
  subtitle: string;
};

export type TodayPage = Page & {
  _type: "todayPage";
  actionTitle: string;
  completeCta?: string;
  reflectionPrompt?: string;
  reflectionOptions?: ReflectionOption[];
};

export type ProfilePage = Page & {
  _type: "profilePage";
  chartTitle?: string;
  strengthLabel?: string;
  focusLabel?: string;
};
