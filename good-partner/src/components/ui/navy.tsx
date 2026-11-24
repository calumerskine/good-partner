import { createContext, useContext } from "react";
import { View } from "react-native";
import { Depth, Radii } from "@/theme";
import { cn } from "@/utils/cn";

/**
 * True inside a `NavyCard` or a `NavyScreen`. A primitive that has a navy
 * variant (text, links, outline buttons, icon buttons) reads it instead of
 * taking a prop from every screen that happens to put it on the dark ground.
 */
const OnNavyContext = createContext(false);

export function useOnNavy(): boolean {
  return useContext(OnNavyContext);
}

/**
 * Ends the navy context for what is inside: a white `Card` or a `Ledge` face
 * stood on the navy ground is a light surface, and its text, links and outline
 * buttons must read as ink on light, not as the navy ink.
 */
export function OnNavyReset({ children }: { children: React.ReactNode }) {
  return <OnNavyProvider value={false}>{children}</OnNavyProvider>;
}

/**
 * Sets the navy context explicitly. A `Ledge` whose face is navy (an
 * `IconButton` on the navy ground, the dealt card's front) passes `true` so
 * what it holds still reads as navy ink with the token rim.
 */
export function OnNavyProvider({
  value,
  children,
}: {
  value: boolean;
  children: React.ReactNode;
}) {
  return <OnNavyContext.Provider value={value}>{children}</OnNavyContext.Provider>;
}

type NavyCardProps = {
  children: React.ReactNode;
  className?: string;
};

/**
 * The anchor: the one navy card a screen is allowed, for what is about you or
 * chosen for you (spec §1.2). It stands on a static `navy-2` slab and does not
 * travel — it is the one exception to "a slab means it presses". In dark it
 * wears a 2px `navy-track` outline so it separates from the paper.
 *
 * The outline is a border that is transparent in light, so the padding is the
 * reference's 22 / 20 / 18 less that 2px on every side and the content sits in
 * the same place in both schemes.
 */
export function NavyCard({ children, className }: NavyCardProps) {
  return (
    <OnNavyContext.Provider value>
      <View className={className} style={{ paddingBottom: Depth.anchor }}>
        <View
          pointerEvents="none"
          className="bg-navy-2 dark:bg-navy-2-dark"
          style={{
            position: "absolute",
            top: Depth.anchor,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: Radii.anchor,
          }}
        />
        <View
          className="gap-[16px] border-[2px] border-transparent bg-navy px-[18px] pb-[16px] pt-[20px] dark:border-navy-track-dark dark:bg-navy-dark"
          style={{ borderRadius: Radii.anchor }}
        >
          {children}
        </View>
      </View>
    </OnNavyContext.Provider>
  );
}

/**
 * The night ground: full-bleed navy under the whole screen. Welcome and
 * program complete only (spec §1.3).
 */
export function NavyScreen({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <OnNavyContext.Provider value>
      <View className={cn("flex-1 bg-navy dark:bg-navy-dark", className)}>
        {children}
      </View>
    </OnNavyContext.Provider>
  );
}
