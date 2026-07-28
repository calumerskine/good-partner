# 0001 — `react-query` v3 vs `@tanstack/react-query`

**Date:** 2026-07-27
**Status:** Done — migrated to `@tanstack/react-query` v5 (2026-07-28)
**Context:** Phase 1 tech-debt item, "Foundation Fixes"

## Context

The app fetches all remote data through hooks built on the legacy `react-query`
v3 package (`src/hooks/*`). Phase 1 asked whether to stay on v3 or move to the
renamed successor, `@tanstack/react-query`.

## Findings

- Installed version is `react-query@3.39.3`, the final v3 release (mid-2023).
  The package is renamed and no longer maintained; fixes land only in
  `@tanstack/react-query`.
- **v3 declares `peerDependencies.react` as `^16.8.0 || ^17.0.0 || ^18.0.0`.**
  This app runs **React 19.2.3**, so it is already outside the supported peer
  range. It currently works, but nothing upstream guarantees it keeps working —
  and no fix will be issued if React 19 or React Compiler breaks it.
- The usage surface is small and entirely conventional: **12 files**, using only
  `useQuery`, `useMutation`, `useQueryClient`, `QueryClient`, and
  `QueryClientProvider`. There is no use of v3-specific escape hatches.

## Decision

**Migrate to `@tanstack/react-query` v5.** Do it as the first task after Phase 1,
not before — Phase 1 is about getting the foundation green, and this is not a
release blocker on its own.

The deciding factor is the peer-range mismatch: the risk of sitting on an
unmaintained library that does not claim to support the React version we ship is
larger than the cost of a migration this small.

## Migration checklist

1. `npx expo install @tanstack/react-query` and remove `react-query`.
2. Update the 12 importing files (`src/hooks/*`, `src/app/_layout.tsx`,
   `src/app/today.tsx`, `src/app/profile.tsx`, `src/utils/query-client.ts`).
3. Apply the v3 → v5 API changes:
   - Positional args become a single object: `useQuery(key, fn, opts)` →
     `useQuery({ queryKey, queryFn, ...opts })`.
   - `cacheTime` → `gcTime`.
   - For **mutations**, `isLoading` → `isPending` (queries keep `isPending` for
     first load; `isLoading` no longer means what it did in v3).
   - `onSuccess`/`onError` are removed from *query* options (they remain valid
     on mutations, including per-call in `mutate`).
4. Run `npm run typecheck` and `npm run lint`; both must stay at zero.
5. Re-verify the end-to-end loop from Phase 2 (quiz → enroll → complete action →
   event queue renders), since `today.tsx` relies on an optimistic mutation.

## Consequences

- Until the migration lands, the app ships on a dependency whose declared React
  support does not include the React version in use. Accepted knowingly for the
  Phase 1 window.
- After migrating, devtools and any future concurrent-React features become
  available; v3 offers neither.
