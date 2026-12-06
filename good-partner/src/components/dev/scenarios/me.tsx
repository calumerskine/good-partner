import { ClockSettingPanel } from "@/components/me/clock-setting-sheet";
import { MeScreen, type MeOverrides } from "@/components/me/me-screen";
import type { Account } from "@/hooks/account-of";
import { keyOf } from "@/utils/loop/time";
import type { ProfileRow } from "@/utils/supabase/api/rows";
import type { Fixture } from "../fixtures";
import type { Scenario } from "../scenario";

const noop = () => {};

// Fixture data for the stills (11 §8), not UI copy.
const UNCONFIRMED: Account = { via: "email", email: "sam@example.com", confirmed: false, hidden: false };
const CONFIRMED: Account = { via: "email", email: "sam@example.com", confirmed: true, hidden: false };
const APPLE_HIDDEN: Account = { via: "apple", email: "x7k2m9qd4f@privaterelay.appleid.com", confirmed: true, hidden: true };

/** The fixture with these profile fields and, optionally, this account: what the hooks then read. */
const withProfile =
  (p: Partial<ProfileRow> | ((f: Fixture) => Partial<ProfileRow>), account?: Account) =>
  (f: Fixture): Fixture => ({
    ...f,
    profile: { ...f.profile, ...(typeof p === "function" ? p(f) : p) },
    account: account ?? f.account,
  });

const newAccount = withProfile({ livingSituation: "cohabitants", relationshipAgeMonths: 72 }, UNCONFIRMED);
const mid = withProfile({ blindspotDimension: "presence" }, CONFIRMED);
const second = withProfile({ livingSituation: "separated", relationshipAgeMonths: 132, blindspotDimension: "initiative" });

const GRANTED: MeOverrides = { permission: "granted" };

/** The tab with the clock sheet open over it, the way the shell's overlay would hold it. */
function ClockOver({ which, initial }: { which: "morning" | "evening"; initial?: string }) {
  return (
    <>
      <MeScreen overrides={GRANTED} />
      <ClockSettingPanel which={which} initial={initial} permission="granted" onClose={noop} />
    </>
  );
}

export const scenarios: Scenario[] = [
  // ── me: three people, then the letter ──
  {
    id: "me · a new account",
    group: "me",
    label: "Straight out of the quiz, email not confirmed, notifications not asked",
    fixture: "first",
    edit: newAccount,
    region: "profile",
    render: () => <MeScreen overrides={{ permission: "undetermined" }} />,
  },
  {
    id: "me · mid program",
    group: "me",
    label: "12 of 20, a subscriber: the scores have moved, the quiz is the dashed outline",
    fixture: "subscriberMid",
    edit: mid,
    region: "profile",
    render: () => <MeScreen overrides={GRANTED} />,
  },
  {
    id: "me · a second program",
    group: "me",
    label: "The first program done and its bonus landed; the letter kept",
    fixture: "secondProgram",
    edit: second,
    region: "profile",
    render: () => <MeScreen overrides={GRANTED} />,
  },
  {
    id: "sheet.your-letter",
    group: "me",
    label: "The kept letter, read again",
    fixture: "secondProgram",
    edit: second,
    region: "profile",
    render: () => <MeScreen overrides={{ ...GRANTED, sheet: "letter" }} />,
  },
  {
    id: "me · loading",
    group: "me",
    label: "Not a lab still: the skeleton",
    fixture: "subscriberMid",
    region: "profile",
    render: () => <MeScreen overrides={{ status: "loading" }} />,
  },
  {
    id: "me · error",
    group: "me",
    label: "Not a lab still: the error, Sign out and Delete still reachable",
    fixture: "subscriberMid",
    region: "profile",
    render: () => <MeScreen overrides={{ status: "error" }} />,
  },
  {
    id: "sheet.morning-time",
    group: "me",
    label: "Not a lab still: the morning time, notifications allowed",
    fixture: "subscriberMid",
    edit: mid,
    region: "profile",
    render: () => <ClockOver which="morning" />,
  },

  // ── meSettings: the settings and the account ──
  {
    id: "me · morning time changed today",
    group: "meSettings",
    label: "Morning moved to 7:30 today: From tomorrow morning",
    fixture: "subscriberMid",
    edit: (f) => mid(withProfile({ morningTime: "07:30", morningTimeChangedOn: keyOf(f.now) })(f)),
    region: "profile",
    render: () => <MeScreen overrides={{ ...GRANTED, atSettings: true }} />,
  },
  {
    id: "sheet.evening-time",
    group: "meSettings",
    label: "The evening time, stepped to 20:30",
    fixture: "subscriberMid",
    edit: mid,
    region: "profile",
    render: () => <ClockOver which="evening" initial="20:30" />,
  },
  {
    id: "me · notifications refused",
    group: "meSettings",
    label: "Notifications refused: the offers switch rests, Open settings under it",
    fixture: "subscriberMid",
    edit: mid,
    region: "profile",
    render: () => <MeScreen overrides={{ permission: "denied", atSettings: true }} />,
  },
  {
    id: "sheet.sign-out · email not confirmed",
    group: "meSettings",
    label: "Signing out loses the account: Cancel is the main button",
    fixture: "first",
    edit: newAccount,
    region: "profile",
    render: () => <MeScreen overrides={{ permission: "undetermined", sheet: "signout" }} />,
  },
  {
    id: "sheet.sign-out",
    group: "meSettings",
    label: "A confirmed account signs out",
    fixture: "subscriberMid",
    edit: mid,
    region: "profile",
    render: () => <MeScreen overrides={{ ...GRANTED, sheet: "signout" }} />,
  },
  {
    id: "sheet.claim-code",
    group: "meSettings",
    label: "Enter the code: the six digits from the claim mail confirm the address",
    fixture: "first",
    edit: newAccount,
    region: "profile",
    render: () => <MeScreen overrides={{ permission: "undetermined", sheet: "claimCode" }} />,
  },
  {
    id: "sheet.claim-address",
    group: "meSettings",
    label: "Use a different address: a new code goes to it",
    fixture: "first",
    edit: newAccount,
    region: "profile",
    render: () => <MeScreen overrides={{ permission: "undetermined", sheet: "claimAddress" }} />,
  },
  {
    id: "sheet.sign-out-others",
    group: "meSettings",
    label: "Sign out other devices: this phone stays signed in",
    fixture: "subscriberMid",
    edit: mid,
    region: "profile",
    render: () => <MeScreen overrides={{ ...GRANTED, sheet: "signoutOthers" }} />,
  },
  {
    id: "sheet.delete-account",
    group: "meSettings",
    label: "Delete, for a subscriber: the store goes on billing",
    fixture: "subscriberMid",
    edit: mid,
    region: "profile",
    render: () => <MeScreen overrides={{ ...GRANTED, sheet: "delete" }} />,
  },
  {
    id: "me · email hidden by Apple",
    group: "meSettings",
    label: "Apple's relay address: the card says how they signed in",
    fixture: "subscriberMid",
    edit: withProfile({ blindspotDimension: "presence" }, APPLE_HIDDEN),
    region: "profile",
    render: () => <MeScreen overrides={GRANTED} />,
  },
  {
    id: "me · no scores",
    group: "meSettings",
    label: "An account from before the revision that never finished the quiz",
    fixture: "waiting",
    edit: withProfile({ baselineScores: null }),
    region: "profile",
    // The lab's still has notifications allowed.
    render: () => <MeScreen overrides={GRANTED} />,
  },
];
