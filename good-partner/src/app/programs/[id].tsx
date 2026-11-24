import { Pressable, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Screen } from "@/components/screen";
import { StateScreen } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { Section } from "@/components/ui/section";
import { Copy } from "@/constants/copy";
import { useAppConfig } from "@/hooks/use-app-config";
import { usePrograms } from "@/hooks/use-programs";
import { useUserProgress } from "@/hooks/use-user-progress";
import { programsQueryKey } from "@/utils/sanity/api/programs";
import { tagLabel, type BadgeStyle } from "@/utils/theme/visual-style";
import type { ProgramWeek } from "@/utils/sanity/types/program";

/**
 * One week of the plan. The intensity tag is a plain word, labelled from the
 * CMS's `config.badgeStyles` — the same map the action tags on Today use.
 */
function WeekRow({
  week,
  isLast,
  badgeStyles,
}: {
  week: ProgramWeek;
  isLast: boolean;
  badgeStyles?: BadgeStyle[];
}) {
  return (
    <View
      className={
        isLast
          ? "flex-row gap-5 py-4"
          : "flex-row gap-5 border-b border-border dark:border-border-dark py-4"
      }
    >
      <ThemedText
        type="ledgerNumber"
        className="pt-1 text-content-muted dark:text-content-muted-dark"
      >
        {String(week.weekNumber).padStart(2, "0")}
      </ThemedText>
      <View className="flex-1 gap-2">
        <View className="flex-row items-start justify-between gap-3">
          <ThemedText type="subhead" className="flex-1">
            {week.theme}
          </ThemedText>
          {week.intensityTarget ? (
            <ThemedText
              type="overline"
              className="text-accent dark:text-accent-dark"
            >
              {tagLabel(badgeStyles, week.intensityTarget)}
            </ThemedText>
          ) : null}
        </View>
        <ThemedText
          type="caption"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {week.outcome ?? week.primaryFocus}
        </ThemedText>
      </View>
    </View>
  );
}

export default function ProgramDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: programs, isLoading, isError } = usePrograms();
  const { data: progress } = useUserProgress();
  const { data: config } = useAppConfig();
  const queryClient = useQueryClient();

  if (isLoading) {
    return (
      <Screen padding={{ top: 32 }}>
        <View className="flex-1 items-center justify-center">
          <ThemedText
            type="overline"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {Copy.chrome.loading}
          </ThemedText>
        </View>
      </Screen>
    );
  }

  if (isError) {
    return (
      <StateScreen
        kind="error"
        fallback={{
          heading: "Couldn't load this program.",
          cta: Copy.chrome.retryCta,
        }}
        onPress={() =>
          queryClient.invalidateQueries({ queryKey: programsQueryKey })
        }
      />
    );
  }

  const program = programs?.find((p) => p._id === id);

  if (!program) {
    return (
      <StateScreen
        kind="empty"
        fallback={{
          heading: "Program not found.",
          body: "It may have been unpublished since you opened this link.",
          cta: "Back to programs",
        }}
        onPress={() => router.back()}
      />
    );
  }

  const isUnlocked =
    program.programId === 1 || program.programId === progress?.programId;
  const weeks = program.weeks ?? [];

  return (
    <Screen
      scroll
      padding={{ top: 24 }}
      contentContainerStyle={{ gap: 24, paddingBottom: 40 }}
      edges={["top", "left", "right", "bottom"]}
    >
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        hitSlop={12}
        className="self-start active:opacity-70"
      >
        <ThemedText
          type="overline"
          className="text-content-muted dark:text-content-muted-dark"
        >
          ← Programs
        </ThemedText>
      </Pressable>

      <View className="gap-2">
        <View className="flex-row items-center justify-between gap-3">
          <ThemedText
            type="overline"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {program.primaryDimension}
            {program.supportingDimension
              ? ` · ${program.supportingDimension}`
              : ""}
          </ThemedText>
          {isUnlocked ? null : (
            <ThemedText
              type="overline"
              className="text-content-muted dark:text-content-muted-dark"
            >
              Locked
            </ThemedText>
          )}
        </View>
        <ThemedText type="display">{program.name}</ThemedText>
        {program.unlockCondition ? (
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {program.unlockCondition}
          </ThemedText>
        ) : null}
      </View>

      <Section
        label="The plan"
        meta={
          weeks.length > 0 ? (
            <ThemedText
              type="overline"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {weeks.length} {weeks.length === 1 ? "week" : "weeks"}
            </ThemedText>
          ) : null
        }
      >
        {weeks.length > 0 ? (
          <View className="border-t border-border dark:border-border-dark">
            {weeks.map((week, index) => (
              <WeekRow
                key={week.weekNumber}
                week={week}
                isLast={index === weeks.length - 1}
                badgeStyles={config?.badgeStyles}
              />
            ))}
          </View>
        ) : (
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            No weeks added yet.
          </ThemedText>
        )}
      </Section>
    </Screen>
  );
}
