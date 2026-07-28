# Sanity Live Sync + TanStack Query Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate to `@tanstack/react-query` v5 and keep Sanity-backed queries fresh via a dev listener and prod AppState foreground invalidation.

**Architecture:** Prefix all Sanity query keys with `['sanity', …]`. One `SanitySyncProvider` under `QueryClientProvider` calls `invalidateSanityQueries` — in `__DEV__` from `client.listen()`, in production from `AppState` → `active`. Screens keep using existing hooks; only imports/keys/API shape change.

**Tech Stack:** Expo/React Native, `@tanstack/react-query` v5, `@sanity/client` listen API, React Native `AppState`, `react-native-sse` (EventSource polyfill for native listen).

## Global Constraints

- No new test framework — verify with `npm run typecheck` and `npm run lint` (both must stay at zero). From `good-partner/`.
- Sanity relationship vocabulary remains `thriving` / `drifting` / `strained`.
- Never ship a Sanity write (`sk…`) token; listen uses optional `EXPO_PUBLIC_SANITY_TOKEN` (viewer/read-only) only.
- Path aliases: `@/*` → `good-partner/src/*`.
- Do not invalidate Supabase or RevenueCat query keys from the Sanity sync path.
- Query `isLoading` may remain for first-load UI gates (v5 `isLoading` = pending+fetching). Mutation loading must use `isPending`.
- `invalidateQueries` / `useQuery` / `useMutation` must use the v5 object form.

---

## File map

| File | Responsibility |
|------|----------------|
| `good-partner/package.json` (+ lockfile) | Swap `react-query` → `@tanstack/react-query`; add `react-native-sse` |
| `good-partner/src/utils/query-client.ts` | TanStack `QueryClient` defaults |
| `good-partner/src/utils/sanity/invalidate.ts` | `invalidateSanityQueries` |
| `good-partner/src/utils/sanity/api/*.ts` | Prefixed `['sanity', …]` keys |
| `good-partner/src/components/sanity-sync-provider.tsx` | Dev listen + prod AppState |
| `good-partner/src/app/_layout.tsx` | Provider mount + TanStack import |
| Hooks / screens importing `react-query` | Import + API migration |
| `good-partner/.env.example` | Note token enables dev listener |
| `good-partner/docs/decisions/0001-react-query-v3-vs-tanstack.md` | Mark migrated |

---

### Task 1: Install TanStack Query + EventSource polyfill

**Files:**
- Modify: `good-partner/package.json`
- Modify: `good-partner/bun.lock` (or npm lock if that is what install writes)

**Interfaces:**
- Produces: `@tanstack/react-query` and `react-native-sse` available to import

- [ ] **Step 1: Remove legacy package and install replacements**

From `good-partner/`:

```bash
npm uninstall react-query
npx expo install @tanstack/react-query react-native-sse
```

Expected: `package.json` has `"@tanstack/react-query"` and `"react-native-sse"`, no `"react-query"`.

- [ ] **Step 2: Commit**

```bash
git add good-partner/package.json good-partner/bun.lock good-partner/package-lock.json 2>/dev/null
git commit -m "$(cat <<'EOF'
chore(deps): swap react-query for @tanstack/react-query

Also add react-native-sse so Sanity listen works on native (no EventSource).
EOF
)"
```

Only stage lockfiles that actually exist/changed.

---

### Task 2: Query client + Sanity key prefix + invalidate helper

**Files:**
- Modify: `good-partner/src/utils/query-client.ts`
- Modify: `good-partner/src/utils/sanity/api/app-config.ts`
- Modify: `good-partner/src/utils/sanity/api/onboarding-steps.ts`
- Modify: `good-partner/src/utils/sanity/api/programs.ts`
- Modify: `good-partner/src/utils/sanity/api/action.ts`
- Modify: `good-partner/src/utils/sanity/api/pages.ts`
- Create: `good-partner/src/utils/sanity/invalidate.ts`

**Interfaces:**
- Produces:
  - `appConfigQueryKey = ['sanity', 'app-config'] as const`
  - `onboardingFlowQueryKey = ['sanity', 'onboarding-flow'] as const`
  - `programsQueryKey = ['sanity', 'programs'] as const`
  - `actionQueryKey = (actionId: string) => ['sanity', 'action', actionId] as const`
  - `todayPageQueryKey = ['sanity', 'todayPage'] as const`
  - `profilePageQueryKey = ['sanity', 'profilePage'] as const`
  - `invalidateSanityQueries(queryClient: QueryClient): Promise<void>`

- [ ] **Step 1: Update query-client import**

Replace full file `good-partner/src/utils/query-client.ts` with:

```ts
import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 2,
    },
  },
})
```

- [ ] **Step 2: Prefix Sanity query keys**

In each api file, change only the key constant:

`app-config.ts`: `export const appConfigQueryKey = ['sanity', 'app-config'] as const`

`onboarding-steps.ts`: `export const onboardingFlowQueryKey = ['sanity', 'onboarding-flow'] as const`

`programs.ts`: `export const programsQueryKey = ['sanity', 'programs'] as const`

`action.ts`: `export const actionQueryKey = (actionId: string) => ['sanity', 'action', actionId] as const`

`pages.ts`:

```ts
export const todayPageQueryKey = ['sanity', 'todayPage'] as const
export const profilePageQueryKey = ['sanity', 'profilePage'] as const
```

- [ ] **Step 3: Add invalidate helper**

Create `good-partner/src/utils/sanity/invalidate.ts`:

```ts
import type { QueryClient } from '@tanstack/react-query'

export function invalidateSanityQueries(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ['sanity'] })
}
```

- [ ] **Step 4: Typecheck keys compile in isolation**

Run from `good-partner/`:

```bash
npm run typecheck
```

Expected: FAIL on remaining `react-query` imports (not yet migrated). That is OK for this task if errors are only import-resolution from `'react-query'`. If key-related errors appear, fix them before continuing.

- [ ] **Step 5: Commit**

```bash
git add good-partner/src/utils/query-client.ts \
  good-partner/src/utils/sanity/invalidate.ts \
  good-partner/src/utils/sanity/api/app-config.ts \
  good-partner/src/utils/sanity/api/onboarding-steps.ts \
  good-partner/src/utils/sanity/api/programs.ts \
  good-partner/src/utils/sanity/api/action.ts \
  good-partner/src/utils/sanity/api/pages.ts
git commit -m "$(cat <<'EOF'
feat(sanity): prefix query keys and add invalidate helper

Enables one invalidateQueries({ queryKey: ['sanity'] }) for all CMS data.
EOF
)"
```

---

### Task 3: Migrate all react-query call sites to TanStack v5

**Files:**
- Modify: `good-partner/src/app/_layout.tsx` (import only in this task; provider mount in Task 4)
- Modify: `good-partner/src/app/today.tsx`
- Modify: `good-partner/src/app/profile.tsx`
- Modify: `good-partner/src/hooks/use-app-config.ts`
- Modify: `good-partner/src/hooks/use-programs.ts`
- Modify: `good-partner/src/hooks/use-action.ts`
- Modify: `good-partner/src/hooks/use-pages.ts`
- Modify: `good-partner/src/hooks/use-onboarding-steps.ts`
- Modify: `good-partner/src/hooks/use-user-progress.ts`
- Modify: `good-partner/src/hooks/use-completions.ts`
- Modify: `good-partner/src/hooks/use-event-queue.ts`
- Modify: `good-partner/src/hooks/use-subscription.ts`
- Modify: `good-partner/src/components/events/action-complete-event.tsx`
- Modify: `good-partner/src/components/onboarding/steps/paywall-step.tsx`

**Interfaces:**
- Consumes: prefixed Sanity keys from Task 2; `queryClient` from Task 2
- Produces: app typechecks with zero `'react-query'` imports

- [ ] **Step 1: Rewrite Sanity/Supabase query hooks to object form**

`use-app-config.ts`:

```ts
import { useQuery } from '@tanstack/react-query'
import { appConfigQueryKey, fetchAppConfig } from '@/utils/sanity/api/app-config'

export function useAppConfig() {
  return useQuery({ queryKey: appConfigQueryKey, queryFn: fetchAppConfig })
}
```

`use-programs.ts`:

```ts
import { useQuery } from '@tanstack/react-query'
import { programsQueryKey, fetchPrograms } from '@/utils/sanity/api/programs'

export function usePrograms() {
  return useQuery({ queryKey: programsQueryKey, queryFn: fetchPrograms })
}
```

`use-action.ts`:

```ts
import { useQuery } from '@tanstack/react-query'
import { actionQueryKey, fetchAction } from '@/utils/sanity/api/action'

export function useAction(actionId: string | undefined) {
  return useQuery({
    queryKey: actionQueryKey(actionId ?? ''),
    queryFn: () => fetchAction(actionId!),
    enabled: !!actionId,
  })
}
```

`use-pages.ts`:

```ts
import { useQuery } from '@tanstack/react-query'
import {
  fetchProfilePage,
  fetchTodayPage,
  profilePageQueryKey,
  todayPageQueryKey,
} from '@/utils/sanity/api/pages'

export function useTodayPage() {
  return useQuery({ queryKey: todayPageQueryKey, queryFn: fetchTodayPage })
}

export function useProfilePage() {
  return useQuery({ queryKey: profilePageQueryKey, queryFn: fetchProfilePage })
}
```

`use-onboarding-steps.ts`:

```ts
import { useQuery } from '@tanstack/react-query'
import {
  fetchOnboardingFlow,
  onboardingFlowQueryKey,
} from '@/utils/sanity/api/onboarding-steps'

export function useOnboardingFlow() {
  return useQuery({
    queryKey: onboardingFlowQueryKey,
    queryFn: fetchOnboardingFlow,
    staleTime: 1000 * 60 * 1,
    retry: 2,
  })
}
```

`use-user-progress.ts`:

```ts
import { useQuery } from '@tanstack/react-query'
import {
  userProgressQueryKey,
  fetchUserProgress,
} from '@/utils/supabase/api/user-progress'

export function useUserProgress() {
  return useQuery({
    queryKey: userProgressQueryKey,
    queryFn: fetchUserProgress,
  })
}
```

`use-completions.ts`:

```ts
import { useQuery } from '@tanstack/react-query'
import {
  completedActionsQueryKey,
  fetchCompletedActions,
} from '@/utils/supabase/api/completions'

export function useCompletedActions(programId: number | undefined) {
  return useQuery({
    queryKey: completedActionsQueryKey(programId ?? 0),
    queryFn: () => fetchCompletedActions(programId!),
    enabled: programId != null,
  })
}
```

`use-event-queue.ts`:

```ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  eventQueueQueryKey,
  fetchEventQueue,
  acknowledgeEvent,
} from '@/utils/supabase/api/event-queue'
import { userProgressQueryKey } from '@/utils/supabase/api/user-progress'

export function useEventQueue() {
  return useQuery({
    queryKey: eventQueueQueryKey,
    queryFn: fetchEventQueue,
  })
}

export function useAcknowledgeEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: acknowledgeEvent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: eventQueueQueryKey })
      queryClient.invalidateQueries({ queryKey: userProgressQueryKey })
    },
  })
}
```

- [ ] **Step 2: Rewrite subscription hooks**

Replace `good-partner/src/hooks/use-subscription.ts` body imports and hooks with:

```ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Purchases from 'react-native-purchases'
import type { PurchasesPackage } from 'react-native-purchases'
import { isRevenueCatConfigured } from '@/utils/revenuecat'
import { isPremium, syncSubscription } from '@/utils/supabase/api/subscription'

export const offeringQueryKey = ['revenuecat-offering'] as const
export const customerInfoQueryKey = ['revenuecat-customer-info'] as const

export function useOffering(offeringId?: string) {
  return useQuery({
    queryKey: [...offeringQueryKey, offeringId ?? 'current'],
    queryFn: async () => {
      const offerings = await Purchases.getOfferings()
      return (offeringId ? offerings.all[offeringId] : offerings.current) ?? null
    },
    enabled: isRevenueCatConfigured,
  })
}

export function useCustomerInfo() {
  return useQuery({
    queryKey: customerInfoQueryKey,
    queryFn: () => Purchases.getCustomerInfo(),
    enabled: isRevenueCatConfigured,
  })
}

export function useIsPremium(): boolean {
  const { data } = useCustomerInfo()
  return data ? isPremium(data) : false
}

export function usePurchase() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (pkg: PurchasesPackage) => {
      const { customerInfo } = await Purchases.purchasePackage(pkg)
      await syncSubscription(customerInfo)
      return isPremium(customerInfo)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerInfoQueryKey })
    },
  })
}

export function useRestorePurchases() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const customerInfo = await Purchases.restorePurchases()
      await syncSubscription(customerInfo)
      return isPremium(customerInfo)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerInfoQueryKey })
    },
  })
}
```

- [ ] **Step 3: Update screens / components**

`_layout.tsx`: change import to `import { QueryClientProvider } from '@tanstack/react-query'`.

`action-complete-event.tsx`:

```ts
import { useMutation } from '@tanstack/react-query'
// ...
const reflect = useMutation({ mutationFn: saveReflection })
```

`paywall-step.tsx`:

- Import `useQueryClient` from `@tanstack/react-query`
- `queryClient.invalidateQueries({ queryKey: customerInfoQueryKey })`
- `nextLoading={purchase.isPending || restore.isPending}`

`profile.tsx`:

```ts
import { useQuery } from '@tanstack/react-query'
// ...
const { data: profileRow, isLoading: profileLoading } = useQuery({
  queryKey: ['profile-row', session?.user?.id],
  queryFn: () => fetchProfileRow(session!.user!.id),
  enabled: !!session?.user?.id,
})
```

`today.tsx`:

- Import `useMutation`, `useQueryClient` from `@tanstack/react-query`
- Every `invalidateQueries(x)` → `invalidateQueries({ queryKey: x })`
- `loading={completeAction.isPending}`

- [ ] **Step 4: Grep for leftover react-query**

```bash
rg "from ['\"]react-query['\"]" good-partner/src
```

Expected: no matches.

- [ ] **Step 5: Typecheck and lint**

```bash
cd good-partner && npm run typecheck && npm run lint
```

Expected: both exit 0.

- [ ] **Step 6: Commit**

```bash
git add good-partner/src
git commit -m "$(cat <<'EOF'
feat: migrate to @tanstack/react-query v5

Object-form queries/mutations and isPending on mutation loading UI.
EOF
)"
```

---

### Task 4: SanitySyncProvider (dev listen + prod AppState)

**Files:**
- Create: `good-partner/src/components/sanity-sync-provider.tsx`
- Modify: `good-partner/src/app/_layout.tsx`
- Modify: `good-partner/.env.example`
- Modify: `good-partner/docs/decisions/0001-react-query-v3-vs-tanstack.md` (status line only)

**Interfaces:**
- Consumes: `invalidateSanityQueries` from Task 2; `QueryClient` via `useQueryClient`
- Produces: `<SanitySyncProvider>{children}</SanitySyncProvider>` that renders children unchanged

- [ ] **Step 1: Implement provider**

Create `good-partner/src/components/sanity-sync-provider.tsx`:

```tsx
import { useEffect, type ReactNode } from 'react'
import { AppState, type AppStateStatus, Platform } from 'react-native'
import { useQueryClient } from '@tanstack/react-query'
import { createClient } from '@sanity/client'
import { invalidateSanityQueries } from '@/utils/sanity/invalidate'

const LISTEN_TYPES = [
  'config',
  'onboardingFlow',
  'program',
  'action',
  'todayPage',
  'profilePage',
] as const

function ensureEventSource() {
  if (Platform.OS === 'web') return
  const g = globalThis as typeof globalThis & { EventSource?: unknown }
  if (g.EventSource) return
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const RNEventSource = require('react-native-sse').default
  g.EventSource = RNEventSource
}

function createListenClient() {
  const token = process.env.EXPO_PUBLIC_SANITY_TOKEN
  return createClient({
    projectId: process.env.EXPO_PUBLIC_SANITY_PROJECT_ID!,
    dataset: process.env.EXPO_PUBLIC_SANITY_DATASET ?? 'production',
    apiVersion: process.env.EXPO_PUBLIC_SANITY_API_VERSION ?? '2026-05-15',
    useCdn: false,
    ...(token ? { token } : {}),
  })
}

export function SanitySyncProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (__DEV__) {
      ensureEventSource()
      const listenClient = createListenClient()
      const subscription = listenClient
        .listen(
          `*[_type in $types]`,
          { types: [...LISTEN_TYPES] },
          {
            includeResult: false,
            events: ['mutation', 'welcome', 'reconnect'],
            tag: 'gp-dev-sanity-sync',
          },
        )
        .subscribe({
          next: (update) => {
            if (update.type === 'mutation') {
              void invalidateSanityQueries(queryClient)
            }
          },
          error: (err) => {
            console.warn(
              '[SanitySync] listen failed — set EXPO_PUBLIC_SANITY_TOKEN (viewer) for live CMS updates',
              err,
            )
          },
        })
      return () => subscription.unsubscribe()
    }

    const onChange = (state: AppStateStatus) => {
      if (state === 'active') {
        void invalidateSanityQueries(queryClient)
      }
    }
    const sub = AppState.addEventListener('change', onChange)
    return () => sub.remove()
  }, [queryClient])

  return children
}
```

Note: Sanity listen update objects use `type` for the SSE event kind (`mutation` | `welcome` | …). If TypeScript complains that `update.type` is wrong, narrow with `'type' in update && update.type === 'mutation'` or check `update.transition` presence (`appear` | `update` | `disappear`) instead — invalidate on any mutation-shaped event.

- [ ] **Step 2: Mount inside QueryClientProvider**

In `good-partner/src/app/_layout.tsx`, import and wrap:

```tsx
import { SanitySyncProvider } from '@/components/sanity-sync-provider'

// inside TabLayout return:
<QueryClientProvider client={queryClient}>
  <SanitySyncProvider>
    <AuthProvider>
      <AnimatedSplashOverlay />
      <AppShell />
    </AuthProvider>
  </SanitySyncProvider>
</QueryClientProvider>
```

- [ ] **Step 3: Document env + decision status**

In `.env.example`, under the Sanity token comment, add:

```
# Also enables the __DEV__ Sanity listen socket (CMS publish → instant refetch).
```

In `0001-react-query-v3-vs-tanstack.md`, change status to:

`**Status:** Done — migrated to `@tanstack/react-query` v5 (2026-07-28)`

- [ ] **Step 4: Typecheck and lint**

```bash
cd good-partner && npm run typecheck && npm run lint
```

Expected: both exit 0.

- [ ] **Step 5: Commit**

```bash
git add good-partner/src/components/sanity-sync-provider.tsx \
  good-partner/src/app/_layout.tsx \
  good-partner/.env.example \
  good-partner/docs/decisions/0001-react-query-v3-vs-tanstack.md
git commit -m "$(cat <<'EOF'
feat(sanity): live sync via listen in dev and AppState in prod

Invalidates Sanity query keys so CMS publishes show up without a reload.
EOF
)"
```

---

### Task 5: Manual verification checklist

No code changes. Confirm behaviour:

- [ ] **Step 1: Dev listen**

1. Ensure `EXPO_PUBLIC_SANITY_TOKEN` (viewer) is in `.env.local`.
2. `npx expo start`, open Today.
3. In Studio, edit `todayPage` copy and publish.
4. Expected: Today copy updates without killing the app.

- [ ] **Step 2: Prod path smoke**

Temporarily force the AppState branch (or a release build): background app → publish → foreground. Expected: Sanity queries refetch.

- [ ] **Step 3: Isolation**

Complete an action; confirm event queue / progress still update. Sanity sync must not have broken those invalidations.

---

## Spec coverage (self-review)

| Spec requirement | Task |
|------------------|------|
| TanStack v5 migration | 1, 3 |
| Prefix Sanity keys | 2 |
| `invalidateSanityQueries` | 2 |
| Dev `client.listen` | 4 |
| Prod AppState `active` | 4 |
| Mount under QueryClientProvider | 4 |
| `.env.example` note | 4 |
| Decision doc update | 4 |
| typecheck/lint green | 3, 4 |
| No Supabase/RC invalidation from sync | 4 (helper only uses `['sanity']`) |
| Non-goals (drafts, Live API, polling) | omitted by design |
