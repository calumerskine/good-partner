import { PickRow } from "@/components/ui/pick-row";

/** The ask's "Also tell me about offers": F5's `PickRow` as a checkbox (the lab's `pick(…, "check")`), with the
 *  kit's selection haptic. Unticked for a new user. */
export function OffersRow({ label, checked, onToggle }: { label: string; checked: boolean; onToggle(): void }) {
  return <PickRow kind="check" label={label} selected={checked} onPress={onToggle} />;
}
