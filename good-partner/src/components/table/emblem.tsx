import { View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";

type EmblemProps = {
  /** The disc's side. The reference stands it at 110 out of the book's fold. */
  size: number;
};

/** `.emblem`: an 8px slab of its ledge under the disc, a 6px ring of the night around it. */
const SLAB = 8;
const RING = 6;

/**
 * The emblem: the two-shapes mark on a lavender disc, the program's last
 * picture. Stands up out of the book's fold on the finale's last spread. Here
 * standing, at rest; it rises on `spring-stand` in Task 26. Decoration only.
 */
export function Emblem({ size }: EmblemProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const outer = size + RING * 2;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: outer, height: outer + SLAB }}
    >
      {/* The ring is the night's colour, so the disc reads cut out of the ground. */}
      <View
        className="absolute left-0 top-0 rounded-full bg-navy dark:bg-navy-dark"
        style={{ width: outer, height: outer + SLAB }}
      />
      <View
        className="absolute rounded-full bg-action-ledge dark:bg-action-ledge-dark"
        style={{ left: RING, top: RING + SLAB, width: size, height: size }}
      />
      <View
        className="absolute items-center justify-center rounded-full bg-action-face dark:bg-action-face-dark"
        style={{ left: RING, top: RING, width: size, height: size }}
      >
        <Icon name="pair" size={Math.round(size * 0.56)} color={Families.action[scheme].on} />
      </View>
    </View>
  );
}
