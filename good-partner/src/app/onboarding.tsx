import { Platform, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useOnboardingFlows } from '@/hooks/use-onboarding-steps';
import { useTheme } from '@/hooks/use-theme';

export default function OnboardingScreen() {
  const safeAreaInsets = useSafeAreaInsets();
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  };
  const theme = useTheme();
  const { data, isLoading, isError, error } = useOnboardingFlows();

  const contentPlatformStyle = Platform.select({
    android: {
      paddingTop: insets.top,
      paddingLeft: insets.left,
      paddingRight: insets.right,
      paddingBottom: insets.bottom,
    },
    web: {
      paddingTop: Spacing.six,
      paddingBottom: Spacing.four,
    },
  });

  const jsonContent = isLoading
    ? 'Loading…'
    : isError
      ? JSON.stringify(
          { error: error instanceof Error ? error.message : 'Failed to load onboarding flows' },
          null,
          2,
        )
      : JSON.stringify(data ?? [], null, 2);

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.background }]}
      contentInset={insets}
      contentContainerStyle={[styles.contentContainer, contentPlatformStyle]}>
      <ThemedView style={styles.container}>
        <ThemedView style={styles.titleContainer}>
          <ThemedText type="subtitle">Onboarding</ThemedText>
          <ThemedText style={styles.centerText} themeColor="textSecondary">
            Raw JSON from Sanity ({'onboardingFlow'})
          </ThemedText>
        </ThemedView>
        <ThemedView type="backgroundElement" style={styles.jsonBlock}>
          <ThemedText type="code" selectable style={styles.jsonText}>
            {jsonContent}
          </ThemedText>
        </ThemedView>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  container: {
    maxWidth: MaxContentWidth,
    flexGrow: 1,
    width: '100%',
  },
  titleContainer: {
    gap: Spacing.three,
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.six,
  },
  centerText: {
    textAlign: 'center',
  },
  jsonBlock: {
    marginHorizontal: Spacing.four,
    marginBottom: Spacing.six,
    padding: Spacing.four,
    borderRadius: Spacing.three,
  },
  jsonText: {
    fontSize: 11,
    lineHeight: 16,
  },
});
