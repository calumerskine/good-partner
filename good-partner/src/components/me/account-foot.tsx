import type { ReactNode } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Link, LinkRow } from "@/components/ui/link";

export type AccountFootProps = {
  /** Manage subscription's label, or null when there is nothing to manage. */
  manage: string | null;
  signOut: string;
  deleteAccount: string;
  onManage(): void;
  onSignOut(): void;
  onDelete(): void;
};

/**
 * The account, last on the tab in every state but loading (the lab's `account`): Manage subscription for a
 * subscriber, then Sign out and Delete account as two links as quiet as each other. Both stores require a way to
 * delete the account from inside the app.
 */
export function AccountFoot({ manage, signOut, deleteAccount, onManage, onSignOut, onDelete }: AccountFootProps): ReactNode {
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
        <Link tone="quiet" onPress={onDelete}>
          {deleteAccount}
        </Link>
      </LinkRow>
    </View>
  );
}
