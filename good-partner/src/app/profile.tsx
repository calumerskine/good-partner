import { ThemedView } from '@/components/themed-view'
import { ThemedText } from '@/components/themed-text'
import { StyleSheet } from 'react-native'

export default function ProfileScreen() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle">Profile coming soon</ThemedText>
    </ThemedView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
