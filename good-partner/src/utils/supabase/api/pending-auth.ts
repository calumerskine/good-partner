// The sign-in or claim this device started (code review 10, finding 1): the address and when it was asked, kept in
// AsyncStorage (where the Supabase client keeps its session), so a link opened after the app was killed in the mail
// app still finds it. The rules that read it are `linkFits` and `pendingFresh` in auth-rules.ts.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { normalizeEmail, pendingFresh, pendingOf, type PendingAuth } from "./auth-rules";

const KEY = "gp.auth.pending";

/** Records a sign-in or claim to `email`, asked now. A failed write only means the link will not be honoured. */
export async function setPendingAuth(email: string): Promise<void> {
  const record: PendingAuth = { email: normalizeEmail(email), at: Date.now() };
  await AsyncStorage.setItem(KEY, JSON.stringify(record)).catch(() => {});
}

/** The pending record while it is fresh; a stale or unreadable one is cleared and reads as null. */
export async function readPendingAuth(): Promise<PendingAuth | null> {
  const raw = await AsyncStorage.getItem(KEY).catch(() => null);
  const pending = pendingOf(raw);
  if (pendingFresh(pending, Date.now())) return pending;
  if (raw !== null) await clearPendingAuth();
  return null;
}

/** Used, cancelled or signed out: the record goes. */
export async function clearPendingAuth(): Promise<void> {
  await AsyncStorage.removeItem(KEY).catch(() => {});
}
