import { client } from "@/utils/sanity/client";
import { appConfigQuery } from "@/utils/sanity/queries/app-config";
import type { AppConfig } from "@/utils/sanity/types/app-config";

export const appConfigQueryKey = ["sanity", "app-config"] as const;

export async function fetchAppConfig(): Promise<AppConfig | null> {
  return client.fetch<AppConfig | null>(appConfigQuery);
}
