import { createClient } from "@sanity/client";

const projectId = process.env.EXPO_PUBLIC_SANITY_PROJECT_ID!;
const dataset = process.env.EXPO_PUBLIC_SANITY_DATASET ?? "production";
const apiVersion = process.env.EXPO_PUBLIC_SANITY_API_VERSION ?? "2026-05-15";

/**
 * Read-only content client. The app never writes to Sanity, so no write (`sk…`)
 * token may be bundled here. If the dataset is private, supply a *read-only*
 * token via EXPO_PUBLIC_SANITY_TOKEN; for a public dataset leave it unset.
 */
const token = process.env.EXPO_PUBLIC_SANITY_TOKEN;

export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  ...(token ? { token } : {}),
  // CDN is safe for read-only content and avoids needing credentials.
  useCdn: !token,
  perspective: "published",
});
