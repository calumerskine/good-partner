import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import type { Clock } from "@/types/domain";
import { track } from "@/utils/analytics";
import type { Settings } from "@/utils/loop/types";
import { profileQueryKey, updateProfile, type ProfileRow } from "@/utils/supabase/api/profile";
import { refuseInSandbox, useOverrides } from "./overrides";
import { useLoop } from "./use-loop";

export type SettingsValue = {
  settings: Settings & { offers: boolean };
  /** The morning time was changed today: a second change waits for tomorrow. */
  changedToday: boolean;
  setMorning(t: Clock): Promise<void>;
  setEvening(t: Clock): Promise<void>;
  setOffers(on: boolean): Promise<void>;
};

/** The two clock times are never the same: a time equal to the other is refused before any write. */
export class SameTimeError extends Error {
  constructor() {
    super("settings: the morning and evening times cannot be the same");
    this.name = "SameTimeError";
  }
}

/**
 * The user's times and offers. Each write is optimistic: the cache takes the patch at once, the written row
 * replaces it, and a failure puts back what was there and rejects. Inside a fixture each rejects with
 * `SandboxError`.
 */
export function useSettings(): SettingsValue {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const o = useOverrides();
  const loop = useLoop();
  const profile = loop.profile;

  const write = async (patch: Partial<ProfileRow>, setting: string) => {
    refuseInSandbox(o);
    if (!userId) throw new Error("settings: no user");
    const key = profileQueryKey(userId);
    const was = qc.getQueryData<ProfileRow | null>(key);
    qc.setQueryData<ProfileRow | null>(key, (p) => (p ? { ...p, ...patch } : p));
    try {
      const row = await updateProfile(userId, patch);
      qc.setQueryData(key, row);
      track("settings_changed", { setting });
    } catch (e) {
      qc.setQueryData(key, was);
      throw e;
    }
  };

  return {
    settings: { ...loop.settings, offers: profile?.offersOptIn ?? false },
    changedToday: loop.settings.morningChangedOn === loop.key,
    async setMorning(t) {
      if (t === loop.settings.evening) throw new SameTimeError();
      await write({ morningTime: t, morningTimeChangedOn: loop.key }, "morning");
    },
    async setEvening(t) {
      if (t === loop.settings.morning) throw new SameTimeError();
      await write({ eveningTime: t }, "evening");
    },
    async setOffers(on) {
      await write({ offersOptIn: on }, "offers");
    },
  };
}
