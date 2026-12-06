import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Sheet } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { Link, LinkRow } from "@/components/ui/link";
import { Notice } from "@/components/ui/notice";
import { SheetHeader } from "@/components/ui/sheet-header";
import { useCopy } from "@/hooks/use-copy";
import { useSignOutOthers } from "@/hooks/use-sign-out";
import { haptics } from "@/utils/haptics";

/** Room on the right of the sheet's header for the `Sheet`'s pinned close button. */
const CLEAR_OF_CLOSE = "pr-[52px]";

/**
 * Sign out of the other devices (ledger ruling 30): the sign-out sheet's form for a confirmed account, with this
 * phone kept signed in. Nothing is lost, so the action is the main button and Cancel the quiet link. Success closes
 * the sheet and `onDone` puts the line under the foot.
 */
export function SignOutOthersSheet({ open, onClose, onDone }: { open: boolean; onClose(): void; onDone(): void }): ReactNode {
  const copy = useCopy();
  const id = copy.me.identity;
  const others = useSignOutOthers();
  const [failed, setFailed] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setFailed(false);
  }
  const pending = others.isPending;

  const go = async () => {
    if (pending) return;
    setFailed(false);
    try {
      await others.mutateAsync();
      haptics.success();
      onDone();
      onClose();
    } catch {
      haptics.warn();
      setFailed(true);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={id.signOutOthersTitle} locked={pending}>
      <View className={CLEAR_OF_CLOSE}>
        <SheetHeader title={id.signOutOthersTitle} sub={id.signOutOthersBody} />
      </View>
      {failed ? <Notice text={id.signOutOthersFailed} /> : null}
      <View className="gap-[8px]">
        <Button onPress={() => void go()} loading={pending}>
          {id.signOutOthersCta}
        </Button>
        <LinkRow>
          <Link tone="quiet" disabled={pending} onPress={onClose}>
            {copy.me.kept.cancel}
          </Link>
        </LinkRow>
      </View>
    </Sheet>
  );
}
