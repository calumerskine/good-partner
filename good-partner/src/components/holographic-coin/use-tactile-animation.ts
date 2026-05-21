import {
  useAnimatedStyle,
  useDerivedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

interface AnimationConfig {
  perspective?: number;
  maxRotationX?: number;
  maxRotationY?: number;
  compressionScale?: number;
  springConfigWobble?: { damping: number; stiffness: number; mass?: number };
  springConfigPress?: { damping: number; stiffness: number; mass?: number };
}

export const useTactileAnimation = (
  translationX: SharedValue<number>,
  translationY: SharedValue<number>,
  isActive: SharedValue<boolean>,
  layout: { width: number; height: number },
  config: AnimationConfig = {}
) => {
  const PERSPECTIVE = config.perspective ?? 400;
  const MAX_ROTATION_X = config.maxRotationX ?? 20;
  const MAX_ROTATION_Y = config.maxRotationY ?? 20;
  const COMPRESSION_SCALE = config.compressionScale ?? 0.95;
  const SPRING_CONFIG_WOBBLE = config.springConfigWobble ?? { damping: 12, stiffness: 100, mass: 1 };
  const SPRING_CONFIG_PRESS = config.springConfigPress ?? { damping: 20, stiffness: 180 };

  const halfWidth = layout.width / 2;
  const halfHeight = layout.height / 2;

  const rotateX = useDerivedValue(() => {
    if (!isActive.value) return withSpring(0, SPRING_CONFIG_WOBBLE);
    const normalizedY = Math.min(Math.max(translationY.value / halfHeight, -1), 1);
    return withSpring(-normalizedY * MAX_ROTATION_X, SPRING_CONFIG_PRESS);
  });

  const rotateY = useDerivedValue(() => {
    if (!isActive.value) return withSpring(0, SPRING_CONFIG_WOBBLE);
    const normalizedX = Math.min(Math.max(translationX.value / halfWidth, -1), 1);
    return withSpring(normalizedX * MAX_ROTATION_Y, SPRING_CONFIG_PRESS);
  });

  const scale = useDerivedValue(() => {
    const targetScale = isActive.value ? COMPRESSION_SCALE : 1;
    const currentConfig = isActive.value ? SPRING_CONFIG_PRESS : SPRING_CONFIG_WOBBLE;
    return withSpring(targetScale, currentConfig);
  });

  return useAnimatedStyle(() => ({
    transform: [
      { perspective: PERSPECTIVE },
      { rotateX: `${rotateX.value}deg` },
      { rotateY: `${rotateY.value}deg` },
      { scale: scale.value },
    ],
  }));
};
