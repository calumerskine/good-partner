import { ThemedView } from '@/components/themed-view'
import { ThemedText } from '@/components/themed-text'
import { StyleSheet } from 'react-native'

export default function TodayScreen() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle">Today</ThemedText>
    </ThemedView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
