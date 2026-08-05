# Modern Editorial — Brand & Visual Direction Spec

**App:** Good Partner  
**Version:** 1.0.0  
**Archetype:** Private, Grounded, High-Performance Utility  
**Core Metaphor:** Modern Editorial / Warm Craft (The Personal Field Journal)

---

## 1. Visual Manifesto & Thesis

Good Partner is a private self-improvement tool designed for single-person relationship progress. Its visual identity avoids the visual clichés of both consumer intimacy apps (sappy romanticism, pastels, hearts) and traditional productivity apps (neon streaks, aggressive gamification, clinical blue UI).

**Modern Editorial** bridges two worlds:
1. **Warm Craft:** A quiet, tactile, personal space resembling high-end editorial typography or a leather-bound notebook.
2. **Precision Utility:** Fast, responsive haptics, hairline grid geometry, and sharp mono data elements that make daily actions feel effortless and precise.

### Non-Negotiable Rules
- **No Sappy Tropes:** Never use floating hearts, pink pastels, or decorative romantic icons.
- **No Heavy Shadows or Skeuomorphism:** Flat, warm canvas surfaces (`#F9F7F2`) framed by razor-thin borders (`#E7E2D9`) replace paper textures and drop shadows.
- **High-Contrast Typography Pairing:** Expressive serif headings for warmth and human tone paired with high-legibility sans-serif for interactive UI and fast scanning.
- **Strict Spatial Discipline:** Flat layouts, predictable 8px grid alignment, and discrete privacy-first mobile presentation.

---

## 2. Color System & Roles

The color palette uses desaturated, earth-inspired tones that stay comfortable during low-light or quick daily check-ins.

### Surface Tokens
- **Canvas (`--gp-color-surface-canvas` / `#F9F7F2`):** Primary background color (Warm Parchment). Used globally across screens.
- **Subtle (`--gp-color-surface-subtle` / `#F2EEE7`):** Secondary grouped section backgrounds, selected options, and inset containers.
- **Card (`--gp-color-surface-card` / `#FFFFFF`):** High-contrast background for interactive action cards and elevated elements.

### Text Tokens
- **Primary (`--gp-color-text-primary` / `#1C1917`):** Deep Ink / Espresso. Provides maximum readability without the harshness of pure black `#000000`.
- **Secondary (`--gp-color-text-secondary` / `#57534E`):** Muted slate for body rationale, metadata, and supporting labels.
- **Tertiary (`--gp-color-text-tertiary` / `#8C857B`):** Placeholder text, disabled controls, and inactive markers.

### Accent Palette
- **Primary Accent — Terracotta (`#C85A32`):** Represents momentum, focus, completed daily ticks, and primary call-to-action buttons.
- **Secondary Accent — Cypress (`#2D4A3E`):** Represents completion, program stability, radar chart vectors, and success badges.

### Relationship Dimensions Vocabulary & Colors
The six core dimensions key directly off these specific accent assignments:
- `presence` → `#C85A32` (Terracotta)
- `expression` → `#D97706` (Amber)
- `initiative` → `#2D4A3E` (Cypress)
- `resilience` → `#4B5563` (Slate)
- `curiosity` → `#7C3AED` (Violet)
- `reliability` → `#1E40AF` (Deep Blue)

---

## 3. Typography Rules

| Role | Font Family | Size / Weight | Usage |
| :--- | :--- | :--- | :--- |
| **Display / Headings** | `Fraunces` / `Instrument Serif` | 22px – 36px / Semibold (600) | Screen titles, daily action headlines, celebration milestones |
| **Body & UI** | `Geist` / `Inter` | 14px – 16px / Regular (400) & Medium (500) | Action instructions, rationale text, buttons, form options |
| **Data & Metadata** | `Geist Mono` | 12px – 14px / Regular (400) | Streaks, completion counts, dimension scores, timestamps |

---

## 4. Layout, Geometry & Micro-Interactions

### Corner Radii & Borders
- **Standard Card Radius:** `8px` (`--gp-radius-md`). Keeps cards structured without feeling overly rounded or childish.
- **Pill Badges:** `9999px` (`--gp-radius-full`). Used strictly for dimension tags and status counters.
- **Borders:** Hairline `1px` (`--gp-color-border-subtle`) for dividers; `2px` solid (`--gp-color-border-strong`) for focused form controls.

### Motion & Haptics
- **Action Completion:** Spring animation (150ms transform scale down to `0.98` on touch), accompanied by a light haptic impact.
- **Progress Transitions:** Linear 250ms progress bar updates during multi-step quizzes.

---

## 5. Screen Layout & Component Architecture

### A. Daily Loop (Home Screen)
- **Header:** Discrete text greeting ("Good morning") with active streak count rendered in monospace typography on the right.
- **Center Canvas:** The **Daily Action Card** rendered on white (`#FFFFFF`) with a subtle `1px` border against the warm parchment canvas.
- **CTA:** Full-width Terracotta button (`#C85A32`) at `48px` touch height.

### B. Progress Screen
- **Streak Ruler:** Horizontal scroll or static tick bar. Completed days appear as solid Terracotta ticks (`2px × 20px`), while upcoming days render as faint hairline outlines.
- **Radar Chart:** 6-axis polygon overlay in Cypress (`#2D4A3E`) with a 15% fill opacity. Weakest dimensions feature a small Terracotta status dot next to their label.

### C. Privacy & Discrete Visual Presentation
- **App Icon & Lockup:** Minimalist typographic logomark (`GP`) or abstract geometric mark.
- **Notifications:** Neutral copy ("Your daily action is ready") with no overt mention of relationship issues or scoring metrics.