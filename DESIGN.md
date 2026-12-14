# DESIGN.md — Samir's Newsletter (Impeccable Design System)

## 1. Aesthetic Direction
- **Identity**: Authoritative Australian Broadsheet & Canberra Policy Intelligence Wire (*Financial Times* × *AFR* × *The Economist*).
- **Primary Modes**: `Read` (editorial front page, briefings, legislative analysis) + `Operate` (policy diff workbench, PR comparator, visa & occupation reference ledgers, AI Research Desk).
- **Anti-Slop Guardrails**:
  - Zero reflex fonts (`Inter`, `DM Sans`, `Fraunces` banned).
  - Zero side-stripe accent borders (`border-l-2` / `border-l-4` banned).
  - Zero decorative gradients or glassmorphism blur cards.
  - Zero uniform 4-box SaaS KPI grids or flat identical card walls.
  - Perceptually uniform OKLCH palette with warm archival newsprint paper and deep Canberra navy ink.

## 2. Typography
- **Display & Headlines**: `Newsreader` (optical editorial serif, tight tracking `-0.02em`, crisp italics).
- **Body & UI**: `Source Sans 3` (humanist editorial sans, high tabular & small-size legibility).
- **Data, Codes & Timestamps**: `IBM Plex Mono` (visa subclasses, ANZSCO codes, timestamps, register IDs).

## 3. OKLCH Color Palette
- **Paper Canvas (Light)**: `oklch(97.6% 0.008 82)` (`--paper`)
- **Elevated Sheet (Light)**: `oklch(99.3% 0.004 82)` (`--sheet`)
- **Primary Ink**: `oklch(20% 0.032 252)` (`--ink`)
- **Secondary Ink**: `oklch(44% 0.022 250)` (`--ink-muted`)
- **Hairline Rule**: `oklch(86% 0.012 80)` (`--rule`)
- **Strong Section Rule**: `oklch(22% 0.035 252)` (`--rule-strong`)
- **Eucalyptus Accent**: `oklch(45% 0.095 178)` (`--accent-eucalyptus`)
- **Sovereign Ochre**: `oklch(66% 0.115 80)` (`--accent-ochre`)
- **Alert Vermilion**: `oklch(52% 0.195 27)` (`--accent-alert`)
- **Dark Canvas**: `oklch(15% 0.022 252)` with warm paper ink `oklch(94% 0.01 82)`.
