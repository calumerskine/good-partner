1. Overview
Restructure onboarding from a 10-step pipeline into a 4-step flow aligned with the revised "Option B" product vision. CMS-driven via Sanity. No welcome screen. No standalone dimensions/spider/program-generation screens — merged into a combined results step.
2. Types (src/utils/sanity/types/onboarding.ts)
2.1 Step Type Inventory
Remove from OnboardingStep union:
- QuizPreambleStep — folded into QuizStep.preamble
- WelcomeStep
- DimensionsStep
- SpiderGraphStep
- ProgramGenerationStep
- ProgramDisplayStep
- CommitmentContractStep
- CompletionStep
Keep:
- QuizStep — modified (add preamble, showProgressBar)
- AccountCreationStep — unchanged
- PaywallStep — kept in types for future, not in active flow
Add:
- ResultsStep
- ProgramOverviewStep
2.2 QuizStep — Add Preamble
export type QuizStep = {
  _type: "quizStep";
  _key: string;
  title: string;
  subtitle?: string;
  preamble?: {
    title: string;
    subtitle?: string;
    estimatedTime?: string;
    ctaText: string;
  };
  showProgressBar?: boolean;
  questions: OnboardingQuestion[];
};
The preamble field replaces the standalone QuizPreambleStep type. It is an optional sub-screen rendered before the first question.
2.3 ResultsStep — New
export type ResultsStep = {
  _type: "resultsStep";
  _key: string;
  title: string;
  subtitle?: string;
  aiAnalysisEnabled?: boolean;
  programCards: {
    _key: string;
    ctaLabel: string;
  };
};
Combines: spider graph, animated dimension score bars, 3 ranked program cards with "Start this program" CTAs.
2.4 ProgramOverviewStep — New
export type ProgramOverviewStep = {
  _type: "programOverviewStep";
  _key: string;
  title: string;
  tagline?: string;
  freeWeekCta: string;       // "Create account & start Week 1"
  firstActionPreview?: string;
};
No weekThemes here — they are read dynamically from answers.selectedProgram.weeks (the Program document type).
2.5 AccountCreationStep — Unchanged
Keeps email + password + social auth (Apple, Google). No magic link.
2.6 OnboardingStep Union (final)
export type OnboardingStep =
  | QuizStep
  | ResultsStep
  | ProgramOverviewStep
  | AccountCreationStep
  | PaywallStep;
3. Flattening Logic (wizard.tsx) — Fixed
3.1 The Bug
Current flattenSteps spreads ...step for each question, duplicating preamble onto all 13 question steps:
// BUGGY — preamble duplicated on every question
return (step.questions ?? []).map((question) => ({
  ...step,
  questions: [question],
}));
3.2 The Fix
Only attach preamble to the first flattened question. Strip it from the rest:
function flattenSteps(steps: OnboardingStep[], skipPreamble: boolean): OnboardingStep[] {
  return steps.flatMap((step): OnboardingStep[] => {
    if (step._type !== 'quizStep') return [step]
    const questions = step.questions ?? []
    if (questions.length === 0) return []
    const first = {
      ...step,
      questions: [questions[0]],
      preamble: skipPreamble ? undefined : step.preamble,
    }
    const rest = questions.slice(1).map((q) => ({
      ...step,
      questions: [q],
      preamble: undefined,
    }))
    return [first, ...rest]
  })
}
- skipPreamble = true when session !== null (authenticated users skip preamble)
- Only the first question step carries preamble
- QuizStepScreen renders preamble when step.preamble is truthy — only renders once
3.3 Why Not Use a Ref Guard
A useRef guard in QuizStepScreen wouldn't work because each flattened step mounts as a new component instance — the ref resets. The flattening fix is the correct approach.
4. Score Calculation — Fixed
4.1 The Problem
Current DimensionsStepScreen calls calculateScores() in a useEffect on mount (L63–78). If ResultsStepScreen does the same, the spider graph would render with empty scores on the first frame, then flash-filled on re-render.
4.2 The Fix: Calculate Before Transition
The wizard intercepts the transition from the last quiz question and calculates scores before advancing:
function handleNext() {
  const next = currentStep + 1
  const current = steps[currentStep]
  // If leaving the last quiz question, pre-calculate dimension scores
  if (current._type === 'quizStep') {
    const quizSteps = steps.filter(s => s._type === 'quizStep')
    const isLastQuiz = quizSteps.indexOf(current as any) === quizSteps.length - 1
    if (isLastQuiz) {
      const { dimensionScores, blindspotDimension, openText } =
        calculateScores({ questions: allQuestions, answers })
      setAnswers(prev => ({
        ...prev,
        dimensionScores,
        blindspotDimension,
        openText,
      }))
    }
  }
  setDirection('forward')
  setCurrentStep(next)
  if (next < steps.length) {
    saveState(getStepId(steps[next]), answers)
  }
}
Result: ResultsStepScreen receives answers.dimensionScores already populated on first render. No flash. No mount-effect mutation.
4.3 Guard in ResultsStepScreen
Despite the above, ResultsStepScreen still guards defensively:
const dimensionScores = answers.dimensionScores as Record<string, number> | undefined
if (!dimensionScores) return <LoadingSkeleton />
5. Wizard Changes
5.1 Remove Welcome-Skip Logic
- Remove minStep = session ? 1 : 0 — no welcome step to skip
- Hydration: if authenticated user has saved state, restore position; otherwise start at 0 (first quiz question)
- handleBack: remove session-based minStep guard — back is always allowed to step 0
5.2 flattenSteps Now Takes skipPreamble
const steps = useMemo(() => flattenSteps(flow?.steps ?? [], !!session), [flow, session])
5.3 handleGoToStart — Corrected
const handleGoToStart = useCallback(() => {
  setDirection('forward')
  setCurrentStep(0)   // was 1 — step 0 is now first quiz question, not welcome
}, [])
Authenticated users skip preamble via skipPreamble flag in flattening, so they land directly on the first question.
5.4 handleSkipToSignIn — Preserved
Triggered from quiz preamble's "Already have an account? Sign in" link. Only shown for unauthenticated users (skipPreamble === false). Jumps to accountCreationStep and sets _signInMode: true.
// Only show skip-to-sign-in link when not authenticated
// QuizStepScreen checks: if (step.preamble && onSkipToSignIn) { render link }
5.5 isFirst / isLast
- isFirst: currentStep === 0
- isLast: currentStep === steps.length - 1
6. Account Creation Termination — Fixed
6.1 The Problem
Current AccountCreationStepScreen calls onNext() on successful auth (L99–100). In the new flow, account creation is the last step. onNext() advances to steps.length → loading spinner with no destination.
6.2 The Fix
All success paths in AccountCreationStepScreen call onComplete() instead of onNext() when this is the final step:
// In both the mount effect and handleAuth callback:
if (alreadyComplete || hasQuizData) {
  if (isLast) {
    onComplete()
  } else {
    onNext()
  }
}
Since account creation is always the last step in the new flow, this effectively means all auth-success paths call onComplete().
For _signInMode paths returning users: after successful auth, if profile already has onboarding_completed_at, onComplete() → user enters the app. If profile hasn't completed but has quiz data... this shouldn't happen with _signInMode (they're returning to finish onboarding). But if it does, save and onComplete().
7. GROQ Query
*[_type == "onboardingFlow"][0] {
  _id,
  title,
  steps[] {
    _type,
    _key,
    title,
    subtitle,
    // QuizStep
    preamble { title, subtitle, estimatedTime, ctaText },
    showProgressBar,
    questions[] {
      _key, key, title, type, dimension, isBlindSpot, isOpenText,
      subtext, placeholder,
      options[] { value, label, score, mapsToDimension }
    },
    // ResultsStep
    aiAnalysisEnabled,
    programCards[] { _key, ctaLabel },
    // ProgramOverviewStep
    tagline,
    freeWeekCta,
    firstActionPreview,
    // AccountCreationStep (no new fields)
    // PaywallStep (kept for future)
    features,
    ctaLabel,
    body
  }
}
Removed: loadingMessages, testimonials (were for deleted programGenerationStep). No weekThemes here — read from program document.
8. Data Flow
8.1 Program Data
ResultsStepScreen uses usePrograms() hook (existing pattern). Loading state is handled:
const { data: programs, isLoading } = usePrograms()
if (isLoading || !programs) return <LoadingSkeleton />
const ranked = rankPrograms({ dimensionScores, relationshipState, programs })
Same pattern as current ProgramGenerationStepScreen. Programs are cached by the query hook.
8.2 Week Themes
ProgramOverviewStepScreen reads from the selected program, not from CMS static config:
const selectedProgram = answers.selectedProgram as Program
// Render weeks from: selectedProgram.weeks
The Program type in program.ts already has weeks: ProgramWeek[] with weekNumber, theme, primaryFocus. No schema change needed.
9. Quiz Progress Bar
Track progress relative to total quiz questions, not wizard step index:
{showProgressBar && (
  <ProgressBar current={questionIndex + 1} total={totalQuestions} />
)}
Where questionIndex is derived from the flattened step order. Passed via wizard as part of answers or computed:
// In QuizStepScreen, derive from the step's position in the quiz sequence
const questionIndex = allQuestions.findIndex(q => q.key === question.key)
const totalQuestions = allQuestions.length
This is robust against future conditional routing or skipping.
10. Components: Create / Modify / Delete
Create
File	Purpose
src/components/onboarding/steps/results-step.tsx	Spider graph + score bars + program cards
src/components/onboarding/steps/program-overview-step.tsx	Program detail + CTA
Modify
File	Changes
src/utils/sanity/types/onboarding.ts	Type restructure per §2
src/components/onboarding/steps/quiz-step.tsx	Add preamble sub-screen, progress bar, integrate onSkipToSignIn link
src/components/onboarding/step-registry.tsx	Remove old mappings, add new
src/components/onboarding/wizard.tsx	Fixes per §3, §4, §5
src/components/onboarding/steps/account-creation-step.tsx	Call onComplete() when isLast per §6
src/utils/sanity/queries/onboarding.ts	Update GROQ per §7
Delete
File	Reason
welcome-step.tsx	Replaced by quiz preamble
dimensions-step.tsx	Merged into results step
spider-graph-step.tsx	Merged into results step
program-generation-step.tsx	Merged into results step
program-display-step.tsx	Replaced by program overview
commitment-contract-step.tsx	Removed
completion-step.tsx	Removed from onboarding
quiz-preamble-step.tsx	Folded into quizStep
Keep Unchanged
File	Notes
account-creation-step.tsx	Only termination logic change (§6)
paywall-step.tsx	Future use
calculate-scores.ts	Logic unchanged, call site moves to wizard
match-program.ts	Logic unchanged, call site moves to results step
program.ts, action.ts, app-config.ts, pages.ts	No changes
11. CMS Flow Order
quizStep (1 CMS entry → wizard produces: [preamble] + 13 question steps)
→ resultsStep
→ programOverviewStep
→ accountCreationStep
Onboarding ends here. Post-onboarding (separate screens, not in wizard):
- Action 1 delivery in main app
- Week 1 calendar
- Week 1 completion + reflection (deferred)
- Paywall / unlock Week 2 (deferred)
12. Edge Cases
Edge case	Handled by
Preamble renders 13 times	flattenSteps strips preamble from questions 2–13
Authenticated user sees "Sign in" link	skipPreamble flag in flattening removes preamble entirely
Scores flash empty on results step	Pre-calculated in wizard's handleNext before transition
Account creation passes end of array	onComplete() called when isLast
Returning user with partial quiz	Saved state restores to exact step via getStepId
No programs returned by usePrograms	Loading/error state in ResultsStepScreen
User picks different program card	answers.selectedProgram updated, wizard stays on results step
Programs have fewer than 4 weeks	Dynamic render from selectedProgram.weeks — adapts to any length