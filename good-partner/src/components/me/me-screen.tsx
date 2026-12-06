import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Linking, View } from "react-native";
import RevenueCatUI from "react-native-purchases-ui";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useAppNav } from "@/components/shell/nav";
import { StateView } from "@/components/state-view";
import { ChoiceRow } from "@/components/ui/choice-row";
import { Notice } from "@/components/ui/notice";
import { AfterSkeleton, useLoadHandoff } from "@/components/ui/skeleton";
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
import { customerInfoQueryKey } from "@/hooks/query-keys";
import { actionsQueryKey } from "@/utils/sanity/api/actions";
import { appConfigQueryKey } from "@/utils/sanity/api/app-config";
import { copyQueryKey } from "@/utils/sanity/api/copy";
import { programsQueryKey } from "@/utils/sanity/api/programs";
import { completionsQueryKey } from "@/utils/supabase/api/completions";
import { daysQueryKey } from "@/utils/supabase/api/days";
import { profileQueryKey } from "@/utils/supabase/api/profile";
import { runsQueryKey } from "@/utils/supabase/api/runs";
import { swapsQueryKey } from "@/utils/supabase/api/swaps";
import { AccountFoot } from "./account-foot";
import { ClaimSheet } from "./claim-sheet";
import { ConfirmRow } from "./confirm-row";
import { DeleteAccountSheet } from "./delete-account-sheet";
import { EmptyScores } from "./empty-scores";
import { IdentityCard } from "./identity-card";
import { Insights } from "./insights";
import { LetterSheet } from "./letter-sheet";
import { MeGraph } from "./me-graph";
import { meModel, type MeInputs, type MeSheet } from "./me-model";
import { MeSkeleton } from "./me-skeleton";
import { SettingsSection } from "./settings-section";
import { SignOutOthersSheet } from "./sign-out-others-sheet";
import { SignOutSheet } from "./sign-out-sheet";

/** What a gallery scenario fixes that no fixture holds: the permission, a state, an open sheet, and (`atSettings`)
 *  opening scrolled to the end, where the settings are, for a still that exists for them. */
export type MeOverrides = Partial<MeInputs> & { sheet?: MeSheet; atSettings?: boolean };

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

  const { sheet: sheetOverride, atSettings = false, ...inputOverrides } = overrides ?? {};
  const [sheet, setSheet] = useState<MeSheet>(sheetOverride ?? null);
  const [retrying, setRetrying] = useState(false);
  // What the region says once a sheet's request worked: the claim confirmed, the other devices signed out.
  const [confirmed, setConfirmed] = useState(false);
  const [othersOut, setOthersOut] = useState(false);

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
  const m = meModel(inputs, copy);
  const handoff = useLoadHandoff(m.kind === "loading");

  const kept = copy.me.kept;
  const close = () => setSheet(null);
  // The profile and the config are always fetched again: an error with no failed query (scores that miss a config
  // dimension) can only change with them. On top, whichever of the tab's own queries failed. Queries the tab does
  // not read (the store offer, another region's) never decide what Retry does.
  const retry = async () => {
    if (retrying) return;
    const uid = userId ?? "";
    const runId = loop.run?.id ?? "";
    const always: (readonly unknown[])[] = [appConfigQueryKey, ...(userId ? [profileQueryKey(uid)] : [])];
    const own: (readonly unknown[])[] = [
      runsQueryKey(uid),
      completionsQueryKey(uid),
      daysQueryKey(runId),
      swapsQueryKey(runId),
      programsQueryKey,
      actionsQueryKey,
      copyQueryKey,
      customerInfoQueryKey,
    ];
    const failed = own.filter((k) => qc.getQueryState(k)?.status === "error");
    setRetrying(true);
    try {
      await Promise.all([...always, ...failed].map((queryKey) => qc.refetchQueries({ queryKey, exact: true })));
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

  const foot = (
    <AccountFoot
      manage={m.manage ? kept.manage : null}
      signOut={kept.signOut}
      signOutOthers={m.signOutOthers ? copy.me.identity.signOutOthersLink : null}
      deleteAccount={copy.me.account.deleteLink}
      done={othersOut ? copy.me.identity.signOutOthersDone : null}
      onManage={() => void manage()}
      onSignOut={() => setSheet("signout")}
      onSignOutOthers={() => setSheet("signoutOthers")}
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
      enterCode={copy.me.identity.confirmEnterCode}
      otherAddress={copy.me.identity.confirmOther}
      onEnterCode={() => setSheet("claimCode")}
      onOtherAddress={() => setSheet("claimAddress")}
    />
  ) : confirmed ? (
    <Notice text={copy.me.identity.confirmDone} />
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
        <ScreenShell keepEndInView={atSettings}>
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
              <EmptyScores heading={kept.noScores} />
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
      <SignOutOthersSheet open={sheet === "signoutOthers"} onClose={close} onDone={() => setOthersOut(true)} />
      <ClaimSheet
        open={sheet === "claimCode" || sheet === "claimAddress"}
        start={sheet === "claimAddress" ? "address" : "code"}
        email={inputs.account?.email ?? ""}
        onClose={close}
        onConfirmed={() => setConfirmed(true)}
      />
      <DeleteAccountSheet open={sheet === "delete"} subscriber={m.subscriberWarning} onClose={close} />
      {m.letterRow && inputs.letter.text ? (
        <LetterSheet open={sheet === "letter"} date={m.letterRow.date} text={inputs.letter.text} onClose={close} />
      ) : null}
    </>
  );
}
