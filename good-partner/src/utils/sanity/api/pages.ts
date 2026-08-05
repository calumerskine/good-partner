import { client } from "@/utils/sanity/client";
import {
  paywallPageQuery,
  profilePageQuery,
  todayPageQuery,
} from "@/utils/sanity/queries/pages";
import type { ProfilePage, TodayPage } from "@/utils/sanity/types/pages";
import type { PaywallPage } from "@/utils/sanity/types/paywall";

export const todayPageQueryKey = ["sanity", "todayPage"] as const;
export const profilePageQueryKey = ["sanity", "profilePage"] as const;
export const paywallPageQueryKey = ["sanity", "paywallPage"] as const;

export async function fetchTodayPage(): Promise<TodayPage> {
  return client.fetch<TodayPage>(todayPageQuery);
}

export async function fetchProfilePage(): Promise<ProfilePage> {
  return client.fetch<ProfilePage>(profilePageQuery);
}

export async function fetchPaywallPage(): Promise<PaywallPage> {
  return client.fetch<PaywallPage>(paywallPageQuery);
}
