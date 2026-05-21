import React from 'react';
import { Modal, View, StyleSheet, Pressable, Text } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSharedValue, useDerivedValue } from 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { LinearGradient } from 'expo-linear-gradient';

import { useTactileAnimation } from './use-tactile-animation';
import { TactileGestureProvider, MAX_DRAG_BOUND } from './tactile-gesture-provider';
import { HolographicCoin } from './holographic-coin';

const COIN_SIZE = 280;

interface HolographicCoinScreenProps {
  visible: boolean;
  onDismiss: () => void;
}

export const HolographicCoinScreen: React.FC<HolographicCoinScreenProps> = ({
  visible,
  onDismiss,
}) => {
  const translationX = useSharedValue(0);
  const translationY = useSharedValue(0);
  const isActive = useSharedValue(false);

  // Normalise pan translation [-MAX_DRAG_BOUND, MAX_DRAG_BOUND] → [-1, 1]
  // so the shader light direction tracks the tilt direction
  const lightDir = useDerivedValue(() => ({
    x: Math.min(Math.max(translationX.value / MAX_DRAG_BOUND, -1), 1),
    y: Math.min(Math.max(translationY.value / MAX_DRAG_BOUND, -1), 1),
  }));

  const animatedStyle = useTactileAnimation(
    translationX,
    translationY,
    isActive,
    { width: COIN_SIZE, height: COIN_SIZE }
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <GestureHandlerRootView style={styles.root}>
        <LinearGradient colors={['#1a1a2e', '#0d0d1a']} style={styles.gradient}>
          <Pressable style={styles.dismissButton} onPress={onDismiss} hitSlop={12}>
            <Text style={styles.dismissText}>×</Text>
          </Pressable>

          <View style={styles.coinContainer}>
            <TactileGestureProvider
              translationX={translationX}
              translationY={translationY}
              isActive={isActive}
            >
              <Animated.View style={animatedStyle}>
                <HolographicCoin
                  colorSrc={require('@/assets/images/coin-color.png')}
                  normalSrc={require('@/assets/images/coin-normal.png')}
                  width={COIN_SIZE}
                  height={COIN_SIZE}
                  lightDir={lightDir}
                />
              </Animated.View>
            </TactileGestureProvider>
          </View>
        </LinearGradient>
      </GestureHandlerRootView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dismissButton: {
    position: 'absolute',
    top: 56,
    right: 24,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dismissText: {
    color: '#fff',
    fontSize: 22,
    lineHeight: 26,
  },
  coinContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
