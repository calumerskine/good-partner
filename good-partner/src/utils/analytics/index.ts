import PostHog from "posthog-react-native";
import { redact, type EventProps } from "./redact";

/**
 * Product analytics + session replay.
 *
 * PostHog rather than Hotjar: Hotjar is a browser-only product and has no React
 * Native SDK — the snippet needs a DOM. PostHog's RN SDK covers the same ground
 * (funnels, replay, heatmap-ish touch autocapture) and installs today.
 *
 * Same shape as `utils/revenuecat.ts`: no key configured (a fresh clone, web, or
 * an environment nobody has set up) leaves the client null and every call in
 * this file a no-op. Nothing downstream needs to know whether analytics exists.
 */
const apiKey = process.env.EXPO_PUBLIC_POSTHOG_KEY;

export const posthog = apiKey
  ? new PostHog(apiKey, {
      host: process.env.EXPO_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com",
      enableSessionReplay: true,
      sessionReplayConfig: {
        // The replay half of the same promise `redact` makes about events: the
        // account step's email field and the quiz's open-text answer are on
        // screen as plain text, and a screenshot recording would capture both.
        // Both default to true — set explicitly so a future edit has to argue
        // with this comment rather than a missing key.
        maskAllTextInputs: true,
        maskAllImages: true,
        captureLog: false,
        captureNetworkTelemetry: false,
      },
    })
  : null;

export const isAnalyticsConfigured = Boolean(apiKey);

/**
 * The whole event vocabulary (06 §4.15). Properties are ids, enums and counts,
 * never text a user wrote. A slice that needs another event adds it here. A union rather than free-form strings so a typo is a build error
 * instead of a second funnel nobody notices is empty.
 */
export type AnalyticsEvent =
  // Auth
  | "guest_started"
  | "account_linked"
  | "signed_in"
  | "signed_out"
  | "account_deleted"
  | "auth_failed"
  | "claim_confirm_refused"
  // Onboarding
  | "onboarding_started"
  | "onboarding_step_viewed"
  | "analysis_shown"
  | "program_picked"
  | "onboarding_completed"
  // The loop
  | "on_it"
  | "reminder_set"
  | "not_today"
  | "action_completed"
  | "action_complete_failed"
  | "feedback_given"
  | "note_saved"
  | "one_more_pulled"
  | "swap_made"
  | "stage_completed"
  | "program_completed"
  | "program_started"
  | "program_start_failed"
  // Notifications, settings
  | "notification_asked"
  | "notification_opened"
  | "settings_changed"
  // Paywall, letter
  | "paywall_viewed"
  | "paywall_dismissed"
  | "purchase_started"
  | "purchase_completed"
  | "purchase_failed"
  | "restore_completed"
  | "letter_sealed"
  | "letter_skipped"
  | "letter_opened"
  | "stamp_failed"
  // The shell
  | "screen_viewed";

export function track(event: AnalyticsEvent, props?: EventProps): void {
  posthog?.capture(event, redact(props));
}

/**
 * Ties the anonymous device to the account — the same id RevenueCat gets, so a
 * funnel and a subscription can be joined without either side holding an email.
 * No person properties by design.
 */
export function identify(userId: string): void {
  posthog?.identify(userId);
}

/** Sends whatever is queued now — for the moment before the app reloads. */
export async function flushAnalytics(): Promise<void> {
  await posthog?.flush().catch(() => {});
}

/** Sign-out: start a fresh anonymous id rather than attributing to the last user. */
export function resetAnalytics(): void {
  posthog?.reset();
}

/**
 * Coarse bucket for a thrown error. The message itself is never sent — it can
 * carry an email ("User already registered: …") and is unbounded free text.
 */
export function errorReason(e: unknown): string {
  const msg = e instanceof Error ? e.message : "";
  if (!msg) return "unknown";
  if (/network|fetch|abort|timed? ?out/i.test(msg)) return "network";
  if (/already registered|already exists/i.test(msg)) return "already_registered";
  if (/invalid login|credential|password/i.test(msg)) return "invalid_credentials";
  if (/cancel/i.test(msg)) return "cancelled";
  return "other";
}
