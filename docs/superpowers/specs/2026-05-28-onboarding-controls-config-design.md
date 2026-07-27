# Onboarding Controls Config Design

**Date:** 2026-05-28
**Status:** Draft

## Problem

The onboarding journey's back button and CTA button are inconsistently configurable across step types:
- Only `programOverviewStep` has a CMS field for back button label (`backCtaLabel`)
- CTA labels are configurable on some steps (`welcomeStep.ctaText`, `quizStep.preamble.ctaText`, `programOverviewStep.freeWeekCta`, `paywallStep.ctaLabel`) but not others
- Back button visibility is hardcoded to `isFirst` — no per-step show/hide control
- CTA button is always visible — no way to hide it for steps that supply their own actions (e.g., account creation)
- `account-creation-step.tsx` passes `showControls={false}` to `ScreenShell` but that prop is not implemented

## Solution

Add a shared optional `controlsConfig` object to every CMS step type, and wire it through `ScreenShell` to give each step independent control over back/CTA behavior.

## Approach: Shared Controls Config Object

### CMS Schema

New Sanity object type `controlsConfig`:

| Field | Type | Description |
|-------|------|-------------|
| `showControls` | boolean | Hides the entire bottom controls bar (back + CTA). For steps that have their own action buttons. |
| `showBack` | boolean | Override back button visibility. `true` = force-show (even on first step, if `onBack` exists), `false` = force-hide. Unset = default (hidden on `isFirst`). |
| `backLabel` | string | Custom back button label. Defaults to `"Back"`. |
| `ctaLabel` | string | Custom CTA button label. Defaults to `"Continue"` / `"Get Started"`. |

This type is added as a field on all 6 step schemas: `welcomeStep`, `quizStep`, `resultsStep`, `programOverviewStep`, `accountCreationStep`, `paywallStep`.

### TypeScript Types

```typescript
export type ControlsConfig = {
  showControls?: boolean;
  showBack?: boolean;
  backLabel?: string;
  ctaLabel?: string;
};
```

Added to each step type as `controlsConfig?: ControlsConfig`.

### ScreenShell Component

`ScreenShellProps` accepts a single `controlsConfig?: ControlsConfig` prop.

Updated logic:
- `showControls ?? true` — default to shown. `false` skips entire bottom bar.
- Back button visible when: `showBack === true && !!onBack` (force), or `!isFirst && onBack` (default, only if `showBack !== false`)
- Labels: `backLabel` / `ctaLabel` from props, falling back to existing defaults

Steps pass the entire `controlsConfig` object (or just a partial) rather than drilling individual props.

### Step Components

Each step component reads `step.controlsConfig` and passes the object to `ScreenShell` as `<ScreenShell controlsConfig={s.controlsConfig} ...>`.

Label priority: `controlsConfig.ctaLabel` > step-specific field (e.g., `ctaText`, `freeWeekCta`) > default.

### Backward Compatibility

`controlsConfig` is optional on every step. Existing CMS documents with no `controlsConfig` continue to work exactly as before. Step-specific fields (`ctaText`, `freeWeekCta`, `backCtaLabel`) remain as fallbacks below `controlsConfig`.

## Files Changed

**New:**
- `studio-gp/schemaTypes/onboarding/controlsConfig.ts`

**Modified:**
- `studio-gp/schemaTypes/onboarding/index.ts` — export new type
- `studio-gp/schemaTypes/onboarding/welcomeStep.ts` — add `controlsConfig` field
- `studio-gp/schemaTypes/onboarding/quizStep.ts` — add `controlsConfig` field
- `studio-gp/schemaTypes/onboarding/resultsStep.ts` — add `controlsConfig` field
- `studio-gp/schemaTypes/onboarding/programOverviewStep.ts` — add `controlsConfig` field
- `studio-gp/schemaTypes/onboarding/accountCreationStep.ts` — add `controlsConfig` field
- `studio-gp/schemaTypes/onboarding/paywallStep.ts` — add `controlsConfig` field
- `good-partner/src/utils/sanity/types/onboarding.ts` — add `ControlsConfig` type to all step types
- `good-partner/src/components/onboarding/screen-shell.tsx` — add `controlsConfig` prop + logic
- `good-partner/src/components/onboarding/steps/welcome-step.tsx` — pass `controlsConfig`
- `good-partner/src/components/onboarding/steps/quiz-step.tsx` — pass `controlsConfig`
- `good-partner/src/components/onboarding/steps/results-step.tsx` — pass `controlsConfig`
- `good-partner/src/components/onboarding/steps/program-overview-step.tsx` — pass `controlsConfig`
- `good-partner/src/components/onboarding/steps/account-creation-step.tsx` — pass `controlsConfig`, remove hardcoded `showControls={false}`
- `good-partner/src/components/onboarding/steps/paywall-step.tsx` — pass `controlsConfig`

## Edge Cases Handled

- **`showBack={true}` on first step with no `onBack`**: Back button won't render — `!!onBack` guard prevents a broken button
- **`showControls` undefined**: Treated as `true` (show controls) via `?? true`
- **Empty labels with no fallback**: Frontend uses bulletproof defaults (`"Back"`, `"Continue"`, `"Get Started"`) at every level
- **`account-creation-step.tsx`**: Currently passes `showControls={false}` (unimplemented). Replaced by reading `controlsConfig.showControls` from the step data

## Future Considerations

- Existing step-specific CTA fields (`ctaText`, `freeWeekCta`, `backCtaLabel`, etc.) can be deprecated in CMS descriptions in favor of `controlsConfig` but remain for backward compatibility
- No changes needed to `wizard.tsx` — controls behavior is encapsulated in `ScreenShell` and per-step components
