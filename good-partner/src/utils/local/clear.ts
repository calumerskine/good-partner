import { allKeys, removeItem } from "./kv";

/** Removes every device flag of a user (sign-out, delete). Keys are `gp:<userId>:…`. */
export function clearLocal(userId: string): void {
  const prefix = `gp:${userId}:`;
  for (const k of allKeys()) if (k.startsWith(prefix)) removeItem(k);
}
