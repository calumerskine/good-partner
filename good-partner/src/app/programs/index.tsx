import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { ThemedText } from "@/components/themed-text";
import { usePrograms } from "@/hooks/use-programs";
import { useUserProgress } from "@/hooks/use-user-progress";
import type { Program } from "@/utils/sanity/types/program";
import { Screen } from "@/components/screen";
import { cn } from "@/utils/cn";

function ProgramCard({
  program,
  isUnlocked,
}: {
  program: Program;
  isUnlocked: boolean;
}) {
  return (
    <Pressable
      onPress={() => router.push(`/programs/${program._id}`)}
      className={cn("rounded-2xl p-5 gap-1.5", !isUnlocked && "opacity-40")}
    >
      <View className="flex-row justify-between items-center">
        <ThemedText type="smallBold" className="flex-1">
          {program.name}
        </ThemedText>
        {!isUnlocked && (
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark"
          >
            Locked
          </ThemedText>
        )}
      </View>
      <View className="flex-row justify-between">
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {program.primaryDimension}
        </ThemedText>
        {program.weeks.length > 0 && (
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {program.weeks.length} weeks
          </ThemedText>
        )}
      </View>
    </Pressable>
  );
}

export default function ProgramsScreen() {
  const { data: programs, isLoading, isError } = usePrograms();
  const { data: progress } = useUserProgress();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText type="small">Loading programs…</ThemedText>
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

  return (
    <Screen
      scroll
      padding={{ top: 32, x: 16 }}
      contentContainerStyle={{ padding: 16, gap: 24 }}
      edges={["top", "left", "right", "bottom"]}
    >
      <ThemedText type="subtitle">Programs</ThemedText>
      {programs?.map((program) => {
        const isUnlocked =
          program.programId === 1 || program.programId === progress?.programId;
        return (
          <ProgramCard
            key={program._id}
            program={program}
            isUnlocked={isUnlocked}
          />
        );
      })}
      {!programs?.length && (
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          No programs found — add program documents in Sanity Studio
        </ThemedText>
      )}
    </Screen>
  );
}
