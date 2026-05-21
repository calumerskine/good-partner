import React from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';

interface InteractionProps {
  translationX: SharedValue<number>;
  translationY: SharedValue<number>;
  isActive: SharedValue<boolean>;
  children: React.ReactNode;
}

export const MAX_DRAG_BOUND = 80;

const HIT_SLOP = 15;
const VELOCITY_THRESHOLD = 2000;

export const TactileGestureProvider: React.FC<InteractionProps> = ({
  translationX,
  translationY,
  isActive,
  children,
}) => {
  // Track gesture start position — replaces the old PanGestureHandler context pattern,
  // which doesn't exist in RNGH v2's new Gesture API.
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  const panGesture = Gesture.Pan()
    .runOnJS(false)
    .hitSlop(HIT_SLOP)
    .onBegin(() => {
      isActive.value = true;
    })
    .onStart(() => {
      startX.value = translationX.value;
      startY.value = translationY.value;
    })
    .onChange((event) => {
      const targetX = startX.value + event.translationX;
      const targetY = startY.value + event.translationY;
      const distance = Math.sqrt(targetX * targetX + targetY * targetY);
      if (distance > MAX_DRAG_BOUND) {
        const angle = Math.atan2(targetY, targetX);
        translationX.value = Math.cos(angle) * MAX_DRAG_BOUND;
        translationY.value = Math.sin(angle) * MAX_DRAG_BOUND;
      } else {
        translationX.value = targetX;
        translationY.value = targetY;
      }
    })
    .onFinalize((event) => {
      isActive.value = false;
      const velocityMagnitude = Math.sqrt(
        event.velocityX * event.velocityX + event.velocityY * event.velocityY
      );
      const springConfig =
        velocityMagnitude > VELOCITY_THRESHOLD
          ? { damping: 5, stiffness: 300, mass: 0.5 }
          : { damping: 15, stiffness: 150, mass: 1 };
      translationX.value = withSpring(0, springConfig);
      translationY.value = withSpring(0, springConfig);
    });

  return <GestureDetector gesture={panGesture}>{children}</GestureDetector>;
};
