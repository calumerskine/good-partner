import { client } from "@/utils/sanity/client";
import { profilePageQuery } from "@/utils/sanity/queries/pages";
import type { ProfilePage } from "@/utils/sanity/types/pages";

export const profilePageQueryKey = ["profilePage"] as const;

export async function fetchProfilePage(): Promise<ProfilePage> {
  return client.fetch<ProfilePage>(profilePageQuery);
}
