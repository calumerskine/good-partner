import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Sheet } from "@/components/sheet";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Link, LinkRow } from "@/components/ui/link";
import { Notice } from "@/components/ui/notice";
import { SheetHeader } from "@/components/ui/sheet-header";
import { useCopy } from "@/hooks/use-copy";
import { useDeleteAccount } from "@/hooks/use-delete-account";
import { haptics } from "@/utils/haptics";

/** Room on the right of the sheet's header for the `Sheet`'s pinned close button. */
const CLEAR_OF_CLOSE = "pr-[52px]";

/**
 * Delete the account (the lab's `sheet` `delete`). It cannot be undone, so the safe way out is the main button and
 * the delete is the quiet red one. A subscriber is told the store goes on billing. Success needs nothing from here:
 * the shell goes to Welcome.
 */
export function DeleteAccountSheet({
  open,
  subscriber,
  onClose,
}: {
  open: boolean;
  /** `premium`: deleting the account does not cancel the subscription. */
  subscriber: boolean;
  onClose(): void;
}): ReactNode {
  const copy = useCopy();
  const account = copy.me.account;
  const del = useDeleteAccount();
  const [failed, setFailed] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setFailed(false);
  }
  const pending = del.isPending;

  const go = async () => {
    if (pending) return;
    setFailed(false);
    try {
      await del.mutateAsync();
    } catch {
      haptics.warn();
      setFailed(true);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={account.deleteTitle} locked={pending}>
      <View className={CLEAR_OF_CLOSE}>
        <SheetHeader title={account.deleteTitle} sub={account.deleteBody} />
      </View>
      {subscriber ? <ThemedText type="body">{account.deleteSubscription}</ThemedText> : null}
      {failed ? <Notice text={copy.me.account.deleteFailed} /> : null}
      <View className="gap-[8px]">
        <Button onPress={onClose} disabled={pending}>
          {copy.me.kept.cancel}
        </Button>
        {/* The lab's quiet red link (`.r1links .danger`); inert and half faded while it runs. */}
        <LinkRow>
          <View pointerEvents={pending ? "none" : "auto"} style={pending ? { opacity: 0.5 } : undefined}>
            <Link tone="danger" onPress={() => void go()}>
              {account.deleteCta}
            </Link>
          </View>
        </LinkRow>
      </View>
    </Sheet>
  );
}
