/** S5's permission reader. Stub until S5. */
export function useNotificationPermission(): {
  status: "granted" | "denied" | "undetermined";
  request(): Promise<boolean>;
  openSettings(): void;
} {
  return { status: "undetermined", request: async () => false, openSettings() {} };
}
