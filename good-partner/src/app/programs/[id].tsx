import { Pressable, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ThemedText } from "@/components/themed-text";
import { usePrograms } from "@/hooks/use-programs";
import { useUserProgress } from "@/hooks/use-user-progress";
import { Screen } from "@/components/screen";
import { cn } from "@/utils/cn";
import type { ProgramWeek } from "@/utils/sanity/types/program";

const intensityStyles: Record<
  NonNullable<ProgramWeek["intensityTarget"]>,
  { badge: string; label: string }
> = {
  easy: {
    badge: "bg-green-100 dark:bg-green-900",
    label: "text-green-600 dark:text-green-300",
  },
  moderate: {
    badge: "bg-orange-100 dark:bg-orange-900",
    label: "text-orange-400 dark:text-orange-300",
  },
  vulnerable: {
    badge: "bg-rose-100 dark:bg-rose-900",
    label: "text-rose-700 dark:text-rose-300",
  },
};

function IntensityBadge({
  intensity,
}: {
  intensity: NonNullable<ProgramWeek["intensityTarget"]>;
}) {
  const styles = intensityStyles[intensity];
  return (
    <View className={cn("rounded-full px-2.5 py-0.5", styles.badge)}>
      <ThemedText type="small" className={styles.label}>
        {intensity}
      </ThemedText>
    </View>
  );
}

function WeekCard({ week }: { week: ProgramWeek }) {
  return (
    <View className="rounded-2xl p-4 gap-2 bg-canvas-subtle dark:bg-canvas-subtle-dark">
      <View className="flex-row justify-between items-center">
        <ThemedText type="smallBold">
          Week {week.weekNumber}: {week.theme}
        </ThemedText>
        {week.intensityTarget && (
          <IntensityBadge intensity={week.intensityTarget} />
        )}
      </View>
      <ThemedText
        type="small"
        className="text-content-muted dark:text-content-muted-dark"
      >
        {week.primaryFocus}
      </ThemedText>
      {week.supportingFocus && (
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {week.supportingFocus}
        </ThemedText>
      )}
    </View>
  );
}

export default function ProgramDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: programs, isLoading, isError } = usePrograms();
  const { data: progress } = useUserProgress();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText type="small">Loading…</ThemedText>
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText type="small">Failed to load programs</ThemedText>
      </View>
    );
  }

  const program = programs?.find((p) => p._id === id);

  if (!program) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText type="small">Program not found</ThemedText>
      </View>
    );
  }

  const isUnlocked =
    program.programId === 1 || program.programId === progress?.programId;

  return (
    <Screen
      scroll
      padding={{ top: 16, x: 16 }}
      contentContainerStyle={{ padding: 16, gap: 24 }}
      edges={["top", "left", "right", "bottom"]}
    >
      {/* Back */}
      <Pressable onPress={() => router.back()} className="self-start -ml-1">
        <ThemedText
          type="small"
          className="text-primary dark:text-primary-dark"
        >
          ← Programs
        </ThemedText>
      </Pressable>

      {/* Header */}
      <View className="gap-2">
        <View className="flex-row justify-between items-start">
          <ThemedText type="subtitle" className="flex-1">
            {program.name}
          </ThemedText>
          {!isUnlocked && (
            <View className="rounded-full px-2.5 py-0.5 bg-canvas-subtle dark:bg-canvas-subtle-dark ml-2 mt-2">
              <ThemedText
                type="small"
                className="text-content-muted dark:text-content-muted-dark"
              >
                Locked
              </ThemedText>
            </View>
          )}
        </View>

        {/* Dimension pills */}
        <View className="flex-row gap-2 flex-wrap mt-1">
          <View className="rounded-full px-3 py-1 bg-primary dark:bg-primary-dark">
            <ThemedText
              type="small"
              className="text-canvas dark:text-canvas-dark"
            >
              {program.primaryDimension}
            </ThemedText>
          </View>
          {program.supportingDimension ? (
            <View className="rounded-full px-3 py-1 border border-primary dark:border-primary-dark">
              <ThemedText
                type="small"
                className="text-primary dark:text-primary-dark"
              >
                {program.supportingDimension}
              </ThemedText>
            </View>
          ) : null}
        </View>

        {/* Unlock condition */}
        {program.unlockCondition ? (
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark mt-1"
          >
            {program.unlockCondition}
          </ThemedText>
        ) : null}
      </View>

      {/* Weeks */}
      {(program.weeks ?? []).length > 0 ? (
        <View className="gap-3">
          <ThemedText type="smallBold">
            {(program.weeks ?? []).length} week
            {(program.weeks ?? []).length !== 1 ? "s" : ""}
          </ThemedText>
          {(program.weeks ?? []).map((week) => (
            <WeekCard key={week.weekNumber} week={week} />
          ))}
        </View>
      ) : (
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          No weeks added yet
        </ThemedText>
      )}
    </Screen>
  );
}
