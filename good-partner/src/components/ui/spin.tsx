import React from "react";
import { MotiView } from "moti";

interface SpinProps {
  children: React.ReactNode;
  /** Duration for one full 360° rotation in milliseconds. Defaults to 4000. */
  duration?: number;
  /** Direction of the rotation. Defaults to 'clockwise'. */
  direction?: "clockwise" | "counter-clockwise";
}

export const Spin: React.FC<SpinProps> = ({
  children,
  duration = 4000,
  direction = "clockwise",
}) => {
  const finalDegree = direction === "clockwise" ? "360deg" : "-360deg";

  return (
    <MotiView
      from={{ transform: [{ rotate: "0deg" }] }}
      animate={{ transform: [{ rotate: finalDegree }] }}
      transition={{
        type: "timing",
        duration,
        loop: true,
        repeatReverse: false, // Ensures continuous looping in one direction
      }}
    >
      {children}
    </MotiView>
  );
};
