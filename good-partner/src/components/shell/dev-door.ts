// Dev builds only: the door into a seeded user or a guest built from a fixture (06 §4.14). Writes go through F1
// only, and only against a local stack: both doors are hidden unless the Supabase URL is loopback or a LAN address.
import type { QueryClient } from "@tanstack/react-query";
import { fixture as buildFixture, type FixtureContent, type FixtureName, type Fixture } from "@/components/dev/fixtures";
import { instantToWall, wallToInstant } from "@/hooks/loop/adapt";
import type { DayKey, Instant } from "@/types/domain";
import { devOffset, nowDate } from "@/utils/local/clock";
import { setDevClockOffset, setDevEntitlements, type DevEntitlements } from "@/utils/local/dev-overrides";
import { DAY, keyOf, msOfKey, toWall } from "@/utils/loop/time";
import type { Entitlements } from "@/utils/loop/types";
import { insertCompletion, updateCompletion } from "@/utils/supabase/api/completions";
import { upsertDay } from "@/utils/supabase/api/days";
import { acknowledgeEvents, fetchPendingEvents } from "@/utils/supabase/api/event-queue";
import { updateProfile } from "@/utils/supabase/api/profile";
import { insertRun } from "@/utils/supabase/api/runs";
import { supabase } from "@/utils/supabase/client";

/** 02 §4.12's seeded users: A has program 1 at card 3; B has action 5 done, free. */
const SEEDED = { a: "test@goodpartner.local", b: "free@goodpartner.local" } as const;
const SEED_PASSWORD = "password123";

/** True when the Supabase URL's host is loopback or a private LAN address: never the hosted project. */
export function doorOpen(url: string | undefined = process.env.EXPO_PUBLIC_SUPABASE_URL): boolean {
  if (!__DEV__ || !url) return false;
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return false;
  }
  if (host === "localhost" || host.startsWith("127.") || host.startsWith("10.") || host.startsWith("192.168.")) {
    return true;
  }
  const m = /^172\.(\d+)\./.exec(host);
  return m !== null && Number(m[1]) >= 16 && Number(m[1]) <= 31;
}

function refuseClosed() {
  if (!doorOpen()) throw new Error("dev door: only against a local Supabase");
}

/** Signs in one of the two seeded users. A failure rejects; the panel shows it. */
export async function signInSeeded(which: "a" | "b"): Promise<void> {
  refuseClosed();
  const { error } = await supabase.auth.signInWithPassword({ email: SEEDED[which], password: SEED_PASSWORD });
  if (error) throw error;
}

/** A guest whose rows are a named fixture's, moved so the fixture's day is today. */
export async function guestFromFixture(qc: QueryClient, name: FixtureName, content: FixtureContent): Promise<void> {
  refuseClosed();
  const f = buildFixture(name, content);
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  const userId = data.user?.id;
  if (!userId) throw new Error("dev door: no guest user");
  await writeFixture(userId, f);
  await qc.invalidateQueries({ queryKey: ["db"] });
}

/** The entitlement override that gives a fixture's entitlements with no RevenueCat key. */
function overrideOf(e: Entitlements): DevEntitlements {
  if (e.loading) return "loading";
  if (e.premium) return "premium";
  if (e.programs.length > 0) return "oneShot";
  return e.everPurchased ? "lapsed" : "free";
}

/**
 * Writes a fixture for `userId` through F1 only. Every date moves by whole days so the fixture's day is today:
 * the profile's answers and baseline, each run (history first) with its completions in slot order and the day
 * rows of the run in hand, the letter and stamp fields, `onboardingCompletedAt` last. Then every event the fixture
 * does not hold pending is acknowledged, the entitlement override is set to the fixture's, and the clock offset
 * makes `nowDate()` read the fixture's time of day.
 */
export async function writeFixture(userId: string, f: Fixture): Promise<void> {
  refuseClosed();
  // The real time: an offset left by an earlier door is replaced, not added to.
  const realWall = toWall(new Date(nowDate().getTime() - devOffset()));
  const shiftDays = Math.round((msOfKey(keyOf(realWall)) - msOfKey(keyOf(f.now))) / DAY);
  const key = (k: DayKey): DayKey => keyOf(msOfKey(k) + shiftDays * DAY);
  const instant = (i: Instant | null): Instant | null => (i === null ? null : wallToInstant(instantToWall(i) + shiftDays * DAY));

  const p = f.profile;
  await updateProfile(userId, {
    livingSituation: p.livingSituation,
    relationshipState: p.relationshipState,
    blindspotDimension: p.blindspotDimension,
    baselineScores: p.baselineScores,
    relationshipAgeMonths: p.relationshipAgeMonths,
    onboardingFreeText: p.onboardingFreeText,
    morningTime: p.morningTime,
    eveningTime: p.eveningTime,
    morningTimeChangedOn: p.morningTimeChangedOn === null ? null : key(p.morningTimeChangedOn),
    offersOptIn: p.offersOptIn,
  });

  const runIds = new Map<string, string>();
  for (const run of f.runs) {
    const row = await insertRun({
      userId,
      programId: run.programId,
      programName: run.programName,
      profile: run.profile,
      sequence: run.sequence,
      enrolledOn: key(run.enrolledOn),
    });
    runIds.set(run.id, row.id);
    const mine = f.completions.filter((c) => c.runId === run.id).sort((a, b) => a.slot - b.slot);
    for (const c of mine) {
      const written = await insertCompletion({
        runId: row.id,
        slot: c.slot,
        actionId: c.actionId,
        dimension: c.dimension,
        dayKey: key(c.dayKey),
        pulledForward: c.pulledForward,
        celebrationLine: c.celebrationLine,
      });
      if (c.feedback !== null || c.note !== null) {
        await updateCompletion(written.id, { feedback: c.feedback, note: c.note });
      }
    }
  }
  for (const d of f.days) {
    const runId = runIds.get(d.runId);
    if (!runId) continue;
    await upsertDay({
      runId,
      dayKey: key(d.dayKey),
      slot: d.slot,
      state: d.state,
      remindAt: instant(d.remindAt),
      onItAt: instant(d.onItAt),
      closedBy: d.closedBy,
      oneMore: d.oneMore,
    });
  }

  await updateProfile(userId, {
    sealedLetter: p.sealedLetter,
    sealedLetterAt: instant(p.sealedLetterAt),
    sealedLetterOpenedAt: instant(p.sealedLetterOpenedAt),
    sealedLetterAskedAt: instant(p.sealedLetterAskedAt),
    softOfferSeenAt: instant(p.softOfferSeenAt),
    paywallFirstSeenAt: instant(p.paywallFirstSeenAt),
  });
  await updateProfile(userId, { onboardingCompletedAt: nowDate().toISOString() });

  // Only the events the fixture holds pending stay pending (a finished run's moment, while unseen).
  const keep = f.events.map((e) => `${runIds.get(e.runId)}:${e.type}:${e.slot}`);
  const pending = await fetchPendingEvents(userId);
  await acknowledgeEvents(pending.filter((e) => !keep.includes(`${e.runId}:${e.type}:${e.slot}`)).map((e) => e.id));

  setDevEntitlements(overrideOf(f.entitlements));
  setDevClockOffset(f.now + shiftDays * DAY - realWall);
}
