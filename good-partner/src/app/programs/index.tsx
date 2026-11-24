import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Screen } from "@/components/screen";
import { StateScreen } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { Copy } from "@/constants/copy";
import { BottomTabInset } from "@/theme";
import { usePrograms } from "@/hooks/use-programs";
import { useUserProgress } from "@/hooks/use-user-progress";
import { programsQueryKey } from "@/utils/sanity/api/programs";
import { useQueryClient } from "@tanstack/react-query";
import type { Program } from "@/utils/sanity/types/program";

/** Zero-padded so the column of ordinals aligns, like the log on Today. */
function padId(programId: number) {
  return String(programId).padStart(2, "0");
}

/**
 * One program as a ledger row — ordinal, name, meta. Locked
 * programs are dimmed rather than badged: an extra "LOCKED" tag on every row
 * but one is noise, and the dimming already says it.
 */
function ProgramRow({
  program,
  isUnlocked,
}: {
  program: Program;
  isUnlocked: boolean;
}) {
  const weeks = program.weeks?.length ?? 0;

  return (
    <Pressable
      onPress={() => router.push(`/programs/${program._id}`)}
      accessibilityRole="button"
      className={`flex-row gap-5 border-b border-border dark:border-border-dark py-4 active:opacity-70 ${
        isUnlocked ? "" : "opacity-40"
      }`}
    >
      <ThemedText
        type="ledgerNumber"
        className="pt-1 text-content-muted dark:text-content-muted-dark"
      >
        {padId(program.programId)}
      </ThemedText>
      <View className="flex-1 gap-2">
        <ThemedText type="subhead">{program.name}</ThemedText>
        <ThemedText
          type="overline"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {program.primaryDimension}
          {weeks > 0 ? ` · ${weeks} ${weeks === 1 ? "week" : "weeks"}` : ""}
        </ThemedText>
      </View>
    </Pressable>
  );
}

export default function ProgramsScreen() {
  const { data: programs, isLoading, isError } = usePrograms();
  const { data: progress } = useUserProgress();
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
          heading: "Couldn't load programs.",
          cta: Copy.chrome.retryCta,
        }}
        onPress={() =>
          queryClient.invalidateQueries({ queryKey: programsQueryKey })
        }
      />
    );
  }

  if (!programs?.length) {
    return (
      <StateScreen
        kind="empty"
        fallback={{
          heading: "No programs yet.",
          body: "Add program documents in Sanity Studio and they'll appear here.",
        }}
      />
    );
  }

  return (
    <Screen
      scroll
      padding={{ top: 24 }}
      bottomInset={BottomTabInset}
      contentContainerStyle={{ gap: 24, paddingBottom: 40 }}
      edges={["top", "left", "right", "bottom"]}
    >
      <View className="gap-2">
        <ThemedText
          type="overline"
          className="text-content-muted dark:text-content-muted-dark"
        >
          Programs
        </ThemedText>
        <ThemedText type="subhead">
          {programs.length} {programs.length === 1 ? "program" : "programs"}
        </ThemedText>
      </View>

      <View className="border-t border-border dark:border-border-dark">
        {programs.map((program) => (
          <ProgramRow
            key={program._id}
            program={program}
            isUnlocked={
              program.programId === 1 ||
              program.programId === progress?.programId
            }
          />
        ))}
      </View>
    </Screen>
  );
}
