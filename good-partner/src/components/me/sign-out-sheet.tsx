import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Sheet } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { Link, LinkRow } from "@/components/ui/link";
import { Notice } from "@/components/ui/notice";
import { SheetHeader } from "@/components/ui/sheet-header";
import { useCopy } from "@/hooks/use-copy";
import { useSignOut } from "@/hooks/use-sign-out";
import { haptics } from "@/utils/haptics";

/** Room on the right of the sheet's header for the `Sheet`'s pinned close button. */
const CLEAR_OF_CLOSE = "pr-[52px]";

/**
 * Sign out (the lab's `sheet` `signout`). A confirmed account keeps its progress, so Sign out is the main button and
 * Cancel the quiet link. An account that lives only on this phone (an email never confirmed, or a guest) is gone
 * once signed out: Cancel is then the main button, and Sign out the quiet one, red. Success needs nothing from here:
 * the shell leaves for Welcome.
 */
export function SignOutSheet({ open, loses, onClose }: { open: boolean; loses: boolean; onClose(): void }): ReactNode {
  const copy = useCopy();
  const kept = copy.me.kept;
  const signOut = useSignOut();
  const [failed, setFailed] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setFailed(false);
  }
  const pending = signOut.isPending;

  const go = async () => {
    if (pending) return;
    setFailed(false);
    try {
      await signOut.mutateAsync();
    } catch {
      haptics.warn();
      setFailed(true);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={copy.me.identity.signOutTitle} locked={pending}>
      <View className={CLEAR_OF_CLOSE}>
        <SheetHeader
          title={copy.me.identity.signOutTitle}
          sub={loses ? copy.me.identity.signOutUnconfirmed : copy.me.identity.signOutBody}
        />
      </View>
      {failed ? <Notice text={copy.me.identity.signOutFailed} /> : null}
      {loses ? (
        <View className="gap-[8px]">
          <Button onPress={onClose} disabled={pending}>
            {kept.cancel}
          </Button>
          {/* The lab's quiet red link (`.r1links .danger`); inert and half faded while it runs. */}
          <LinkRow>
            <View pointerEvents={pending ? "none" : "auto"} style={pending ? { opacity: 0.5 } : undefined}>
              <Link tone="danger" onPress={() => void go()}>
                {kept.signOut}
              </Link>
            </View>
          </LinkRow>
        </View>
      ) : (
        <View className="gap-[8px]">
          <Button onPress={() => void go()} loading={pending}>
            {kept.signOut}
          </Button>
          <LinkRow>
            <View pointerEvents={pending ? "none" : "auto"} style={pending ? { opacity: 0.5 } : undefined}>
              <Link tone="quiet" onPress={onClose}>
                {kept.cancel}
              </Link>
            </View>
          </LinkRow>
        </View>
      )}
    </Sheet>
  );
}
