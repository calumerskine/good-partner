import React from "react";
import Svg, { Circle, Line, Path, SvgProps } from "react-native-svg";

type PrimitiveType = "dot" | "line" | "dashedCircle" | "sineWave" | "crosshair";

interface AnimationPrimitiveProps extends SvgProps {
  type: PrimitiveType;
  size?: number;
  color?: string;
}

export const AnimationPrimitive: React.FC<AnimationPrimitiveProps> = ({
  type,
  size = 100,
  color = "currentColor",
  ...props
}) => {
  const commonProps = {
    viewBox: "0 0 100 100",
    width: size,
    height: size,
    color: color,
    ...props,
  };

  switch (type) {
    case "dot":
      return (
        <Svg {...commonProps}>
          <Circle cx="50" cy="50" r="10" fill="currentColor" />
        </Svg>
      );

    case "line":
      return (
        <Svg {...commonProps}>
          <Line
            x1="10"
            y1="50"
            x2="90"
            y2="50"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </Svg>
      );

    case "dashedCircle":
      return (
        <Svg {...commonProps}>
          <Circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeDasharray="6 6"
          />
        </Svg>
      );

    case "sineWave":
      return (
        <Svg {...commonProps}>
          <Path
            d="M 10 50 Q 30 20, 50 50 T 90 50"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );

    case "crosshair":
      return (
        <Svg {...commonProps}>
          <Path
            d="M 50 20 L 50 80 M 20 50 L 80 50"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </Svg>
      );

    default:
      return null;
  }
};
