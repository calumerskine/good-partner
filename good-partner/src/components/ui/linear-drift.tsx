import React from "react";
import { MotiView } from "moti";

interface LinearDriftProps {
  children: React.ReactNode;
  /** Total travel distance in pixels. Negative values drift upwards. Defaults to -40. */
  distance?: number;
  /** Duration of the total drift loop in milliseconds. Defaults to 3000. */
  duration?: number;
}

export const LinearDrift: React.FC<LinearDriftProps> = ({
  children,
  distance = -40,
  duration = 3000,
}) => {
  return (
    <MotiView
      from={{
        opacity: 0,
        transform: [{ translateY: 0 }],
      }}
      animate={{
        // Moti sequence allows staggering property steps smoothly
        opacity: [
          { value: 1, duration: duration * 0.2, type: "timing" }, // Fade in quickly
          { value: 1, duration: duration * 0.6, type: "timing" }, // Hold solid through middle
          { value: 0, duration: duration * 0.2, type: "timing" }, // Fade out at the end
        ],
        transform: [
          {
            translateY: [
              {
                value: distance,
                duration: duration,
                type: "timing",
              },
            ],
          },
        ],
      }}
      transition={{
        loop: true,
        repeatReverse: false, // Instantly resets to start position for a constant drift waterfall
      }}
    >
      {children}
    </MotiView>
  );
};
