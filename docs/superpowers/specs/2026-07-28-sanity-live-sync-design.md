# Sanity Live Sync + TanStack Query Migration

Date: 2026-07-28

## Problem

All app content is fetched from Sanity via React Query (legacy `react-query` v3).
After a CMS publish, the client keeps serving cached data until the 5-minute
`staleTime` expires or the query is remounted. Editors cannot see changes while
developing against a live Studio, and production users only pick up updates by
chance.

Separately, `react-query@3.39.3` is unmaintained and declares React peer support
only through v18; the app runs React 19. Migration to `@tanstack/react-query` v5
is already decided (`good-partner/docs/decisions/0001-react-query-v3-vs-tanstack.md`)
and is included here so invalidation uses the current API.

**Context commit:** `0ea5a1a` (`feat: revenuecat, cms`) is the latest move of
UI copy / screen states into Sanity; earlier hooks landed at `c9f4e83`.

## Goal

Keep the full client up to date with published Sanity changes:

- **Dev:** near-instant updates via a Sanity listener (SSE stream from
  `client.listen()`).
- **Prod:** refetch Sanity queries when the app returns to the foreground
  (AppState `active`).

## Non-goals

- Draft / preview perspective, Visual Editing, Stega, or Presentation Tool.
- Live Content API sync-tag tracking (more precise, deferred).
- Production polling / intervals while the app stays open.
- Invalidating Supabase or RevenueCat queries.
- Changing GROQ queries or Sanity schemas.

## Design

### 1. Migrate to `@tanstack/react-query` v5

Replace `react-query` with `@tanstack/react-query` across the existing call
sites (~12 files: hooks, `_layout`, `today`, `profile`, `query-client`,
event / paywall mutation users).

API adjustments (from decision 0001):

- Positional `useQuery(key, fn, opts)` → `useQuery({ queryKey, queryFn, ...opts })`.
- Mutation `isLoading` → `isPending` where used.
- Keep query defaults in `src/utils/query-client.ts` (≈5m `staleTime`, `retry: 2`).
  Invalidation forces refetch regardless of `staleTime`.

Verification: `npm run typecheck` and `npm run lint` stay at zero.

### 2. Prefix Sanity query keys

Every Sanity-backed key becomes `['sanity', …]` so one invalidate covers them:

| Current key | New key |
|-------------|---------|
| `['app-config']` | `['sanity', 'app-config']` |
| `['onboarding-flow']` | `['sanity', 'onboarding-flow']` |
| `['programs']` | `['sanity', 'programs']` |
| `['action', id]` | `['sanity', 'action', id]` |
| `['todayPage']` | `['sanity', 'todayPage']` |
| `['profilePage']` | `['sanity', 'profilePage']` |

Defined next to the existing exports in `src/utils/sanity/api/*`. Supabase and
RevenueCat keys are unchanged.

Helper:

```ts
// src/utils/sanity/invalidate.ts
export function invalidateSanityQueries(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ['sanity'] })
}
```

### 3. Shared live/sync provider

One small component mounted inside `QueryClientProvider` in `_layout.tsx`
(e.g. `SanitySyncProvider`). It owns environment-specific refresh; screens stay
unaware.

#### Dev — listener

When `__DEV__`:

1. Build a listen client from the same project/dataset/apiVersion as the read
   client, with `useCdn: false` and `EXPO_PUBLIC_SANITY_TOKEN` when present
   (viewer / read-only). Reuse the existing env var; document that the listen
   path needs it for reliable connections.
2. Subscribe with `client.listen()` to document types the app reads:
   `config`, `onboardingFlow`, `program`, `action`, `todayPage`, `profilePage`
   (exact `_type` strings as defined in Studio).
3. Options: `includeResult: false` (bandwidth), mutation events only.
4. On each mutation event → `invalidateSanityQueries(queryClient)`.
5. Unsubscribe on unmount.

If the token is missing or the subscription errors, log once in `__DEV__` and
leave the app on normal fetch behaviour (no crash).

#### Prod — AppState foreground

When not `__DEV__`:

1. Listen to React Native `AppState`.
2. On transition to `'active'` → `invalidateSanityQueries(queryClient)`.
3. Remove the listener on unmount.

No interval. Background → inactive transitions are ignored.

### 4. Read client unchanged

`src/utils/sanity/client.ts` stays CDN + `perspective: 'published'` for fetches.
The listen client is separate and only used inside the sync provider in dev.

## Data flow

```
Studio publish
    │
    ├─ __DEV__ ── listen SSE ──► invalidateSanityQueries
    │                                    │
    └─ prod ── AppState active ──────────┤
                                         ▼
                              active Sanity useQuery hooks refetch
                                         ▼
                              UI updates (Today, Profile, Wizard, …)
```

## Error handling

| Case | Behaviour |
|------|-----------|
| Dev listen fails / no token | One `__DEV__` warning; app continues with cached + normal fetches |
| Network error on refetch | Existing react-query `retry: 2`; screens keep prior data / error UI |
| App never leaves foreground (prod) | No mid-session CMS refresh (accepted; choice A) |

## Testing / verification

1. Typecheck + lint green after TanStack migration.
2. Dev: with Studio open and token set, publish a `todayPage` copy change →
   Today screen updates without reload.
3. Prod-shaped build / `__DEV__ === false` path: background the app, publish,
   foreground → Sanity queries refetch.
4. Confirm Supabase progress / event-queue queries are **not** invalidated by
   the Sanity sync path.

## Files expected to change

- `good-partner/package.json` (+ lockfile) — swap dependency
- `good-partner/src/utils/query-client.ts`
- `good-partner/src/app/_layout.tsx`
- All `react-query` import sites → `@tanstack/react-query`
- `good-partner/src/utils/sanity/api/*` — key prefixes
- New: `good-partner/src/utils/sanity/invalidate.ts`
- New: `good-partner/src/components/sanity-sync-provider.tsx` (or equivalent)
- `good-partner/.env.example` — note that the read token enables the dev listener
- `good-partner/docs/decisions/0001-…` — mark migration done (optional one-liner)

## Open follow-ups (explicitly deferred)

- Live Content API + sync tags for precise prod invalidation without waiting for
  backgrounding.
- Draft perspective for in-Studio preview on device.
