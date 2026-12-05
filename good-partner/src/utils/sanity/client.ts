import { createClient } from "@sanity/client";

const projectId = process.env.EXPO_PUBLIC_SANITY_PROJECT_ID!;
// The app reads only the v1 revision's shape, which lives in `revision`.
const dataset = process.env.EXPO_PUBLIC_SANITY_DATASET ?? "revision";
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
  // CDN can serve stale published docs for a few seconds after a Studio
  // publish. In __DEV__ we hit the API so the 2s sync poll shows edits.
  // Production keeps the CDN unless a private-dataset token forces API.
  useCdn: __DEV__ ? false : !token,
  perspective: "published",
});
