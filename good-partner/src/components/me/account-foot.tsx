import type { ReactNode } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Link, LinkRow } from "@/components/ui/link";
import { Notice } from "@/components/ui/notice";

export type AccountFootProps = {
  /** Manage subscription's label, or null when there is nothing to manage. */
  manage: string | null;
  signOut: string;
  /** "Sign out other devices", or null when the account cannot be signed in elsewhere (ruling 30). */
  signOutOthers: string | null;
  deleteAccount: string;
  /** The other devices were signed out: the line that says so, for the life of the region. */
  done: string | null;
  onManage(): void;
  onSignOut(): void;
  onSignOutOthers(): void;
  onDelete(): void;
};

/**
 * The account, last on the tab in every state but loading (the lab's `account`): Manage subscription for a
 * subscriber, then Sign out, Sign out other devices (a confirmed account) and Delete account as links as quiet as
 * each other. Both stores require a way to delete the account from inside the app.
 */
export function AccountFoot({
  manage,
  signOut,
  signOutOthers,
  deleteAccount,
  done,
  onManage,
  onSignOut,
  onSignOutOthers,
  onDelete,
}: AccountFootProps): ReactNode {
  return (
    <View className="gap-[12px]">
      {manage !== null ? (
        <Button variant="outline" intent="neutral" onPress={onManage}>
          {manage}
        </Button>
      ) : null}
      <LinkRow>
        <Link tone="quiet" onPress={onSignOut}>
          {signOut}
        </Link>
        {signOutOthers !== null ? (
          <Link tone="quiet" onPress={onSignOutOthers}>
            {signOutOthers}
          </Link>
        ) : null}
        <Link tone="quiet" onPress={onDelete}>
          {deleteAccount}
        </Link>
      </LinkRow>
      {done !== null ? <Notice text={done} /> : null}
    </View>
  );
}
