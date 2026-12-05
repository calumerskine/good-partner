import { useQueryClient } from "@tanstack/react-query";
import { letterLimit } from "@/components/ending/rules";
import { useAuth } from "@/contexts/auth-context";
import type { Instant } from "@/types/domain";
import { track } from "@/utils/analytics";
import { nowDate } from "@/utils/local/clock";
import { letterOk } from "@/utils/loop/paywall";
import { profileQueryKey, updateProfile, type ProfileRow } from "@/utils/supabase/api/profile";
import { refuseInSandbox, useOverrides } from "./overrides";
import { useCopy } from "./use-copy";
import { useProfile } from "./use-profile";

export type LetterValue = {
  text: string | null;
  sealedAt: Instant | null;
  openedAt: Instant | null;
  /** The letter was offered (sealed or skipped): it is never offered again. */
  asked: boolean;
  seal(text: string): Promise<void>;
  skip(): Promise<void>;
  markOpened(): Promise<void>;
};

/** The letter is refused before any write: empty, or past the limit. */
export class LetterError extends Error {
  constructor() {
    super("letter: empty or too long");
    this.name = "LetterError";
  }
}

/** The sealed letter. Each write sets the returned row into the profile cache; inside a fixture each rejects. */
export function useLetter(): LetterValue {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const o = useOverrides();
  const copy = useCopy();
  const profile = useProfile().data ?? null;

  const write = async (patch: Partial<ProfileRow>) => {
    refuseInSandbox(o);
    if (!userId) throw new Error("letter: no user");
    const row = await updateProfile(userId, patch);
    qc.setQueryData(profileQueryKey(userId), row);
  };

  return {
    text: profile?.sealedLetter ?? null,
    sealedAt: profile?.sealedLetterAt ?? null,
    openedAt: profile?.sealedLetterOpenedAt ?? null,
    asked: profile?.sealedLetterAskedAt != null,
    async seal(text) {
      refuseInSandbox(o);
      // The limit the screen gates on (the CMS number clamped to 40..160), so the two never disagree (S7 review 6).
      if (!letterOk(text, letterLimit(copy.paywall.sealedLetter.limit))) throw new LetterError();
      const now = nowDate().toISOString();
      await write({ sealedLetter: text.trim(), sealedLetterAt: now, sealedLetterAskedAt: now });
      track("letter_sealed");
    },
    async skip() {
      await write({ sealedLetterAskedAt: nowDate().toISOString() });
      track("letter_skipped");
    },
    async markOpened() {
      refuseInSandbox(o);
      // Read the cache, not the render: the moment before may have just written.
      const p = userId ? qc.getQueryData<ProfileRow | null>(profileQueryKey(userId)) : null;
      if (!p?.sealedLetterAt || p.sealedLetterOpenedAt) return;
      await write({ sealedLetterOpenedAt: nowDate().toISOString() });
      track("letter_opened");
    },
  };
}
