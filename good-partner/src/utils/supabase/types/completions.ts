import type { Reflection } from "./database";

export type CompletedAction = {
  id: string;
  userId: string;
  programId: number;
  dayNumber: number;
  actionId: string;
  completedAt: string;
  reflection: Reflection | null;
  note: string | null;
};
