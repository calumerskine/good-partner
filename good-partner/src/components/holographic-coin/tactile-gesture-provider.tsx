import React from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { withSpring, type SharedValue } from 'react-native-reanimated';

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
  const panGesture = Gesture.Pan()
    .runOnJS(false)
    .hitSlop(HIT_SLOP)
    .onBegin(() => {
      isActive.value = true;
    })
    .onStart(function (_event: any, context: any, ...args: any[]) {
      context.startX = translationX.value;
      context.startY = translationY.value;
    } as any)
    .onChange(function (event: any, context: any, ...args: any[]) {
      const targetX = context.startX + event.translationX;
      const targetY = context.startY + event.translationY;
      const distance = Math.sqrt(targetX * targetX + targetY * targetY);
      if (distance > MAX_DRAG_BOUND) {
        const angle = Math.atan2(targetY, targetX);
        translationX.value = Math.cos(angle) * MAX_DRAG_BOUND;
        translationY.value = Math.sin(angle) * MAX_DRAG_BOUND;
      } else {
        translationX.value = targetX;
        translationY.value = targetY;
      }
    } as any)
    .onFinalize(function (event: any) {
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
