import { View } from "react-native";
import { SunIcon } from "lucide-react-native";
import { ThemedText } from "@/components/themed-text";
import { useAction } from "@/hooks/use-action";
import { useUserProgress } from "@/hooks/use-user-progress";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/screen";
import { useTodayPage } from "@/hooks/use-pages";

export default function TodayScreen() {
  const page = useTodayPage();
  const { data: progress, isLoading: progressLoading } = useUserProgress();
  const { data: action, isLoading: actionLoading } = useAction(
    progress?.todayActionId ?? undefined,
  );
  const isLoading = progressLoading || actionLoading;

  if (page.isLoading || isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          Loading…
        </ThemedText>
      </View>
    );
  }

  if (!progress) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText type="small">Failed to load your progress</ThemedText>
      </View>
    );
  }

  const progressPercent =
    progress.totalActions > 0
      ? progress.completedActions / progress.totalActions
      : 0;

  return (
    <Screen padding={{ top: 32, x: 24 }}>
      {/* Week header */}
      <View className="gap-6">
        <View>
          <View className="gap-4">
            <ThemedText type="subtitle">
              Week {progress.currentWeek}: {progress.weekTheme ?? "Week theme"}
            </ThemedText>
            <ThemedText className="text-content-muted dark:text-content-muted-dark">
              {progress.programName}
            </ThemedText>
          </View>
          {/* Progress bar */}
          <View className="gap-4 flex flex-row items-center justify-between">
            <View className="h-2 rounded overflow-hidden bg-canvas-subtle dark:bg-canvas-subtle-dark flex-1">
              <View
                style={{ width: `${progressPercent * 100}%` }}
                className="h-full rounded bg-primary dark:bg-primary-dark"
              />
            </View>
            <ThemedText
              type="small"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {progress.completedActions}/{progress.totalActions}
            </ThemedText>
          </View>
        </View>
        {/* Action card */}
        {action ? (
          <View className="rounded-[20px] p-6 gap-5 bg-canvas-subtle dark:bg-canvas-subtle-dark">
            <View className="flex-row items-center gap-2">
              <SunIcon size={16} color="gray" />
              <ThemedText
                type="small"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {page.data?.actionTitle}
              </ThemedText>
            </View>
            <ThemedText type="subtitle">{action.title}</ThemedText>
            <ThemedText>{action.description}</ThemedText>
            <View className="mt-4">
              <Button onPress={() => {}}>Mark as complete</Button>
            </View>
          </View>
        ) : (
          <View className="rounded-[20px] p-6 gap-3">
            <ThemedText
              type="small"
              className="text-content-muted dark:text-content-muted-dark"
            >
              No action available — seed an action document in Sanity to see it
              here
            </ThemedText>
          </View>
        )}
      </View>
    </Screen>
  );
}
