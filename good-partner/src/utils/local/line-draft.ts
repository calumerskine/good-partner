import Storage from "expo-sqlite/kv-store";
import { lineDraftKey } from "@/utils/program/line";

/**
 * The line being written on a kept day, kept on the device until it saves
 * (spec §6.4): a failed save, a closed sheet or a killed app loses nothing.
 * Written on every change, cleared on a successful save or a delete.
 *
 * Local only, and never logged or sent anywhere: a line's text is private.
 * Synchronous, so the field opens with its draft on the first frame.
 */
export function readLineDraft(
  userId: string,
  programId: number,
  day: number,
): string | null {
  try {
    return Storage.getItemSync(lineDraftKey(userId, programId, day));
  } catch {
    return null;
  }
}

export function writeLineDraft(
  userId: string,
  programId: number,
  day: number,
  text: string,
): void {
  try {
    if (text === "")
      Storage.removeItemSync(lineDraftKey(userId, programId, day));
    else Storage.setItemSync(lineDraftKey(userId, programId, day), text);
  } catch {
    // A draft is a safety net: not worth failing the field over.
  }
}

export function clearLineDraft(
  userId: string,
  programId: number,
  day: number,
): void {
  try {
    Storage.removeItemSync(lineDraftKey(userId, programId, day));
  } catch {
    // As above.
  }
}
