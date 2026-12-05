import { useQueryClient, type Query } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Linking, View } from "react-native";
import RevenueCatUI from "react-native-purchases-ui";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useAppNav } from "@/components/shell/nav";
import { StateView } from "@/components/state-view";
import { Card } from "@/components/ui/card";
import { ChoiceRow } from "@/components/ui/choice-row";
import { AfterSkeleton, useLoadHandoff } from "@/components/ui/skeleton";
import { gaps } from "@/constants/copy-gaps/me";
import { useAuth } from "@/contexts/auth-context";
import { useAccount } from "@/hooks/use-account";
import { useAppConfig } from "@/hooks/use-app-config";
import { useCopy } from "@/hooks/use-copy";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useLetter } from "@/hooks/use-letter";
import { useLoop } from "@/hooks/use-loop";
import { useNotificationPermission } from "@/hooks/use-notification-permission";
import { useSettings } from "@/hooks/use-settings";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { keyOf, toWall } from "@/utils/loop/time";
import { appConfigQueryKey } from "@/utils/sanity/api/app-config";
import { resendConfirmation } from "@/utils/supabase/api/auth";
import { profileQueryKey } from "@/utils/supabase/api/profile";
import { AccountFoot } from "./account-foot";
import { ConfirmRow } from "./confirm-row";
import { DeleteAccountSheet } from "./delete-account-sheet";
import { IdentityCard } from "./identity-card";
import { Insights } from "./insights";
import { LetterSheet } from "./letter-sheet";
import { MeGraph } from "./me-graph";
import { meModel, type MeInputs, type MeSheet } from "./me-model";
import { MeSkeleton } from "./me-skeleton";
import { SettingsSection } from "./settings-section";
import { SignOutSheet } from "./sign-out-sheet";

/** What a gallery scenario fixes that no fixture holds: the permission, a state, an open sheet. */
export type MeOverrides = Partial<MeInputs> & { sheet?: MeSheet };

/**
 * The Me tab (D §13; the lab's `v1-revision-me.js`): reads every hook, applies a scenario's overrides, and hands one
 * input to `meModel`. The body draws only what the model says. Its sheets (sign out, delete, the letter) are
 * direct children of the region, after the `ScreenShell`; the clock sheet is the shell's, opened through the nav.
 */
export function MeScreen({ overrides }: { overrides?: MeOverrides }): ReactNode {
  const loop = useLoop();
  const config = useAppConfig();
  const copy = useCopy();
  const settingsValue = useSettings();
  const account = useAccount();
  const permission = useNotificationPermission();
  const ent = useEntitlements();
  const letter = useLetter();
  const nav = useAppNav();
  const qc = useQueryClient();
  const { userId } = useAuth();

  const { sheet: sheetOverride, ...inputOverrides } = overrides ?? {};
  const [sheet, setSheet] = useState<MeSheet>(sheetOverride ?? null);
  const [retrying, setRetrying] = useState(false);
  const [resend, setResend] = useState<{ sent: boolean; pending: boolean; failed: boolean }>({
    sent: false,
    pending: false,
    failed: false,
  });

  const configFailed = config.isError && !config.data;
  const status: MeInputs["status"] =
    loop.status === "error" || configFailed ? "error" : loop.status === "loading" || !config.data ? "loading" : "ready";
  const since = loop.profile?.onboardingCompletedAt ?? loop.profile?.createdAt ?? null;
  const inputs: MeInputs = {
    status,
    scores: loop.scores,
    baseline: loop.baseline,
    key: loop.key,
    sinceKey: since ? keyOf(toWall(new Date(since))) : null,
    completions: [...loop.history, ...(loop.run ? [loop.run] : [])].flatMap((r) => r.completions),
    focus: loop.program?.primaryDimension ?? null,
    living: loop.profile?.livingSituation ?? null,
    months: loop.profile?.relationshipAgeMonths ?? null,
    blindspot: loop.profile?.blindspotDimension ?? null,
    settings: settingsValue.settings,
    account,
    permission: permission.status,
    premium: ent.premium,
    entLoading: ent.loading,
    letter: { text: letter.text, sealedAt: letter.sealedAt, openedAt: letter.openedAt },
    dimensions: config.data?.dimensions ?? [],
    target: loop.position?.target ?? null,
    ...inputOverrides,
  };
  const m = meModel(inputs, copy, gaps);
  const handoff = useLoadHandoff(m.kind === "loading");

  const kept = copy.me.kept;
  const close = () => setSheet(null);
  // What failed is fetched again. An error with no failed query (scores that miss a config dimension) can only
  // change with the profile or the config, so those two are fetched again then.
  const retry = async () => {
    if (retrying) return;
    const failed = (q: Query) => q.state.status === "error";
    const anyFailed = qc.getQueryCache().findAll({ predicate: failed }).length > 0;
    const keys: readonly (readonly unknown[])[] = [appConfigQueryKey, ...(userId ? [profileQueryKey(userId)] : [])];
    setRetrying(true);
    try {
      if (anyFailed) await qc.refetchQueries({ predicate: failed });
      else await Promise.all(keys.map((queryKey) => qc.refetchQueries({ queryKey })));
    } finally {
      setRetrying(false);
    }
  };

  const manage = async () => {
    try {
      await RevenueCatUI.presentCustomerCenter();
    } catch {
      if (ent.managementUrl) await Linking.openURL(ent.managementUrl).catch(() => undefined);
    }
  };

  const sendAgain = async () => {
    if (resend.pending || resend.sent) return;
    setResend({ sent: false, pending: true, failed: false });
    try {
      await resendConfirmation();
      setResend({ sent: true, pending: false, failed: false });
    } catch {
      haptics.warn();
      setResend({ sent: false, pending: false, failed: true });
    }
  };

  const foot = (
    <AccountFoot
      manage={m.manage ? kept.manage : null}
      signOut={kept.signOut}
      deleteAccount={copy.me.account.deleteLink}
      onManage={() => void manage()}
      onSignOut={() => setSheet("signout")}
      onDelete={() => setSheet("delete")}
    />
  );

  const identity = (
    <IdentityCard
      heading={m.heading}
      line={m.line}
      pro={m.pro ? kept.pro : null}
      stats={m.stats}
      labels={{ done: kept.statActions, week: copy.me.progress.statThisWeekLabel, focus: kept.statFocus }}
    />
  );

  const confirm = m.confirm ? (
    <ConfirmRow
      text={copy.me.identity.confirmEmail}
      link={copy.me.identity.confirmResend}
      sent={resend.sent ? fill(copy.me.identity.confirmSent, { email: inputs.account?.email ?? "" }) : null}
      pending={resend.pending}
      failed={resend.failed ? gaps.resendFailed : null}
      onResend={() => void sendAgain()}
    />
  ) : null;

  const settings = (
    <SettingsSection
      title={copy.me.settings.title}
      morning={{
        label: copy.me.settings.morningTime,
        value: m.morning.value,
        sub: m.morning.sub,
        onPress: () => nav.openClockSetting("morning"),
      }}
      evening={{
        label: copy.me.settings.eveningTime,
        value: m.evening.value,
        sub: m.evening.sub,
        onPress: () => nav.openClockSetting("evening"),
      }}
      offers={{
        label: copy.me.settings.offers,
        on: m.offers.on,
        inert: m.offers.inert,
        onToggle: (next) => void settingsValue.setOffers(next).catch(() => haptics.warn()),
      }}
      line={m.notificationLine}
      lines={{ turnOn: copy.me.settings.turnOn, off: kept.notificationsOff, openSettings: kept.openSettings }}
      onTurnOn={() => void permission.request()}
      onOpenSettings={() => permission.openSettings()}
    />
  );

  if (m.kind === "loading")
    return (
      <ScreenShell>
        <MeSkeleton label={copy.chrome.loadingLabel} />
      </ScreenShell>
    );

  return (
    <>
      <AfterSkeleton after={handoff}>
        <ScreenShell>
          {m.kind === "error" ? (
            <>
              <View className="flex-1 justify-center">
                <StateView
                  kind="error"
                  heading={copy.chrome.genericErrorState.heading}
                  body={copy.chrome.genericErrorState.body}
                  action={{ label: copy.chrome.retryCta, onPress: () => void retry(), loading: retrying }}
                />
              </View>
              {foot}
            </>
          ) : m.kind === "empty" ? (
            <>
              {identity}
              {confirm}
              <Card>
                <StateView kind="empty" heading={kept.noScores} />
              </Card>
              {settings}
              {foot}
            </>
          ) : (
            <>
              {identity}
              {confirm}
              {m.graph ? (
                <MeGraph
                  title={kept.chartTitle}
                  points={m.graph.points}
                  gains={m.graph.gains}
                  ghost={m.graph.ghost}
                  ghostLabel={copy.me.progress.baselineLegend}
                  gainLabel={(n) => fill(copy.me.progress.gain, { n })}
                  accessibilityLabel={m.graph.label}
                  arrived={nav.region === "profile"}
                />
              ) : null}
              <Insights rows={m.insights} />
              {m.letterRow ? (
                <ChoiceRow
                  label={copy.me.account.letterLabel}
                  sub={m.letterRow.date}
                  onPress={() => setSheet("letter")}
                  accessibilityLabel={`${copy.me.account.letterLabel}, ${m.letterRow.date}`}
                />
              ) : null}
              {settings}
              {foot}
            </>
          )}
        </ScreenShell>
      </AfterSkeleton>
      <SignOutSheet open={sheet === "signout"} loses={m.signOutLoses} onClose={close} />
      <DeleteAccountSheet open={sheet === "delete"} subscriber={m.subscriberWarning} onClose={close} />
      {m.letterRow && inputs.letter.text ? (
        <LetterSheet open={sheet === "letter"} date={m.letterRow.date} text={inputs.letter.text} onClose={close} />
      ) : null}
    </>
  );
}
