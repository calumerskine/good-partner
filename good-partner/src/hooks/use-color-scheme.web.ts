import { useSyncExternalStore } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

/** Hydration is a one-shot transition, so it never needs a subscription. */
const subscribe = () => () => {};

/**
 * To support static rendering, this value needs to be re-calculated on the client side for web.
 * `useSyncExternalStore` gives 'light' for the server snapshot and the real scheme once
 * hydrated, which keeps the first client render matching the server markup.
 */
export function useColorScheme() {
  const colorScheme = useRNColorScheme();

  const hasHydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return hasHydrated ? colorScheme : 'light';
}
