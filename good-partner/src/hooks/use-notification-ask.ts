/** S5's ask before the first reminder. Stub until S5: never due. */
export function useNotificationAsk(): { due: boolean; ask(): Promise<"granted" | "denied" | "notNow"> } {
  return { due: false, ask: async () => "notNow" };
}

/** False once two are set for today's key. Stub until S5: true. */
export function useCanRemindLater(): boolean {
  return true;
}
