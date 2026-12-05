import { useSyncExternalStore } from "react";
import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Sheet } from "@/components/sheet";
import type { RegionId } from "@/components/stage/stage";

/**
 * Dev only: proves the region form of a sheet (06 §4.4). A real `Sheet`, a
 * direct child of its `Region`, opened from the dev panel. It closes itself
 * when the camera leaves its region (the kit edit to `sheet.tsx`).
 */
let probe: RegionId | null = null;
const listeners = new Set<() => void>();

export function setRegionProbe(region: RegionId | null): void {
  probe = region;
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useRegionProbe(): RegionId | null {
  return useSyncExternalStore(subscribe, () => probe);
}

export function RegionSheetProbe({ id }: { id: RegionId }) {
  const open = useRegionProbe() === id;
  return (
    <Sheet open={open} onClose={() => setRegionProbe(null)} accessibilityLabel={`Region sheet probe on ${id}`}>
      <View testID={`region-probe-${id}`} className="pb-4">
        <ThemedText type="body">Region sheet probe: {id}</ThemedText>
      </View>
    </Sheet>
  );
}
