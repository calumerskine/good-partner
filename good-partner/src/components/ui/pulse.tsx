import React from "react";
import { MotiView } from "moti";

interface PulseProps {
  children: React.ReactNode;
  /** Duration of a single pulse cycle (in and out) in milliseconds. Defaults to 2000. */
  duration?: number;
  /** Minimum scale factor. Defaults to 0.8. */
  minScale?: number;
  /** Maximum scale factor. Defaults to 1.2. */
  maxScale?: number;
}

export const Pulse: React.FC<PulseProps> = ({
  children,
  duration = 2000,
  minScale = 0.8,
  maxScale = 1.2,
}) => {
  return (
    <MotiView
      from={{
        transform: [{ scale: minScale }],
        opacity: 0.6,
      }}
      animate={{
        transform: [{ scale: maxScale }],
        opacity: 1,
      }}
      transition={{
        type: "timing",
        duration: duration / 2, // Half time scaling up, half time scaling down
        loop: true,
      }}
    >
      {children}
    </MotiView>
  );
};
