# Design Concept: Direction 01: Quiet Wilderness Sanctuary

## 1. Visual Philosophy

**Quiet Wilderness Sanctuary** draws inspiration from the unhurried poise of Africa’s finest conservation hospitality brands: **Singita**, **Wilderness Destinations**, and **Great Plains Conservation**: paired with **Emil Kowalski’s** invisible interaction and motion discipline.

Rather than feeling like a software dashboard or travel aggregator, every page lets authentic wildlife film, generous warm plaster negative space, quiet hairline dividers, and human storytelling breathe without box clutter, stat counters, or noisy badges.

## 2. Design System Tokens

### Palette (Warm Plaster, Unbleached Linen, Deep Stone Charcoal, Raw Terracotta Clay, Acacia Dusk)

| Token | Hex / Value | Usage |
| --- | --- | --- |
| `--bg-plaster` | `#F4F1EC` | Primary warm limestone plaster canvas |
| `--bg-linen` | `#EAE4DA` | Secondary unbleached linen bands, Africa Map ocean/ground, sticky rate ledger |
| `--bg-paper` | `#FCFBF8` | Crisp sheets, form inputs, drawers, Specialist Studio surfaces |
| `--bg-dusk` | `#1D1C19` | Single atmospheric contrast chapter (When to Go), hero film scrim, architectural footer |
| `--hairline` | `rgba(43, 41, 38, 0.12)` | Subtle architectural borders and editorial dividers |
| `--ink-primary` | `#262421` | Warm deep stone charcoal primary typography |
| `--ink-secondary` | `#5E5850` | Body prose and editorial notes |
| `--ink-muted` | `#867E74` | Quiet metadata and secondary captions |
| `--clay` | `#B87352` | Raw terracotta clay primary actions, active pins, active month indicator (`#9F5F41` hover, `#FFFFFF` ink) |
| `--olive` | `#6B7A5E` | Muted savannah olive secondary seasonal & published status accents |

### Typography
- **Editorial Serif (`Cormorant_Garamond`, weights 300/400/500/600, italic 400)**: Thin, poetic, museum-grade display typography for hero statements, section headlines, journey titles, pull quotes, and large slide-over sanctuary menu links.
- **Humanist UI Sans (`Jost`, weights 300/400/500/600)**: Clean geometric/humanist spirit for navigation, buttons, form controls, tabular pricing (`tabular-nums`), and airy reading prose (`max-w-[62ch]`).

### Navigation & Editorial Restraint
- **Single Minimal Top Header (`76px` desktop / `64px` mobile)**: Transparent with white typography floating over the `100dvh` wildlife film hero on `/`, transitioning smoothly (`240ms --ease-out`) to translucent warm plaster on scroll.
- **No App Chrome**: Zero left sidebar rail, zero developer `⌘K` bar, zero mobile bottom tab bar, and zero tourist-facing admin links (`Specialist Studio` lives quietly in the footer legal bar).
- **Serene Overlays**: Full-height right slide-over Menu drawer, Saved Journeys Shortlist drawer, and quiet top Editorial Search sheet.

## 3. Interaction & Motion Craft (Emil Kowalski Discipline)

- **Custom Easing Curves**: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`, and `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`. Zero `ease-in` curves and zero `transition: all`.
- **Tactile Press Feedback**: Every pressable button and link uses `:active { transform: scale(0.97); }` (`160ms var(--ease-out)`).
- **Natural Scale Entrances**: Modals and search sheets enter from `scale(0.96)` / `scale(0.985)` + `opacity: 0` (never `scale(0)`), with origin-aware `transform-origin`.
- **Interruptible CSS Transitions**: Drawers, accordions, toasts, and the 12-month Acacia Dusk sliding indicator rely on interruptible CSS transitions rather than restarting keyframes.
- **Editorial Clip-Path Reveal**: Lead photography enters smoothly via `clip-path: inset(0 0 100% 0)` → `inset(0 0 0 0)` once on viewport intersection.
- **Pointer-Fine Hover Gating**: Image zooms (`scale(1.03)`) and hairline hover shifts are strictly wrapped inside `@media (hover: hover) and (pointer: fine)` to eliminate sticky touch hovers.
- **Reduced Motion Accessibility**: Full `@media (prefers-reduced-motion: reduce)` support across both CSS transitions and SVG map camera animations.
