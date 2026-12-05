import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { DevTimeScaleButton } from '@/components/dev/time-scale'
import { UiCapture } from '@/components/dev/ui-capture'
import { Region } from '@/components/stage/region'
import { Stage, useStageController } from '@/components/stage/stage'
import { StateView } from '@/components/state-view'
import { ThemedText } from '@/components/themed-text'
import { useAppConfig, useChrome } from '@/hooks/use-app-config'
import { useAuth } from '@/hooks/use-auth'

function DevCaptureButton({ onPress }: { onPress: () => void }) {
  const insets = useSafeAreaInsets()
  return (
    <Pressable
      accessibilityLabel="Open UI capture"
      testID="open-ui-capture"
      onPress={onPress}
      className="absolute right-3 z-50 rounded-sm bg-content px-2 py-1 dark:bg-content-dark"
      style={{ top: insets.top + 4 }}
    >
      <ThemedText type="overline" className="text-canvas dark:text-canvas-dark">
        UI
      </ThemedText>
    </Pressable>
  )
}

/**
 * The ground between D0 and F4: the auth and config gates, one empty stage
 * resting on `today`, and the dev buttons. F4 replaces this file with the shell.
 */
function AppShell() {
  const { isLoading: authLoading } = useAuth()
  const { data: config, isLoading: configLoading, isError: configError, refetch } = useAppConfig()
  const chrome = useChrome()
  const controller = useStageController('today')
  const [uiCapture, setUiCapture] = useState(false)

  if (authLoading || configLoading) return null

  if (configError || !config) {
    return (
      <View className="flex-1 justify-center bg-canvas px-6 dark:bg-canvas-dark">
        <StateView
          kind="error"
          heading={chrome.genericError.heading}
          body={chrome.genericError.body}
          action={{ label: chrome.retry, onPress: () => void refetch() }}
        />
      </View>
    )
  }

  if (__DEV__ && uiCapture) return <UiCapture onClose={() => setUiCapture(false)} />

  return (
    <View className="flex-1">
      <Stage controller={controller}>
        <Region id="today">
          <View className="flex-1 bg-canvas dark:bg-canvas-dark" />
        </Region>
      </Stage>
      {__DEV__ ? <DevCaptureButton onPress={() => setUiCapture(true)} /> : null}
      {__DEV__ ? <DevTimeScaleButton /> : null}
    </View>
  )
}

export default function Index() {
  return <AppShell />
}
