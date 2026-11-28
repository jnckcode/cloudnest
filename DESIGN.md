---
name: CloudNest
description: Lightweight personal cloud storage and file manager with a Nordic Studio Darkroom matte charcoal & sage-teal UI optimized for Armbian SBCs.
colors:
  primary: "#3ba88f"
  primary-hover: "#2f8f79"
  primary-ink: "#0b1613"
  primary-text: "#7ee0c9"
  primary-tint: "rgba(59, 168, 143, 0.14)"
  primary-glow: "rgba(59, 168, 143, 0.25)"
  accent-cyan: "#56b6c2"
  accent-emerald: "#4ead7a"
  accent-amber: "#d8a657"
  accent-rose: "#d9646d"
  bg-dark: "#17181c"
  bg-surface: "#1b1d22"
  bg-card: "#1f2127"
  bg-card-hover: "#262932"
  bg-elevated: "#22252c"
  bg-glass: "rgba(25, 27, 32, 0.94)"
  text-main: "#eceef2"
  text-muted: "#a2a8b5"
  text-dim: "#8b92a1"
  border-color: "rgba(255, 255, 255, 0.08)"
  border-color-hover: "rgba(59, 168, 143, 0.45)"
  icon-folder: "#d8a657"
  icon-image: "#3ba88f"
  icon-video: "#d17aa6"
  icon-audio: "#4ead7a"
  icon-code: "#8f9cf0"
  icon-pdf: "#d9646d"
  icon-text: "#7aa2f7"
  code-bg: "#121317"
  code-text: "#bfe3d5"
typography:
  display:
    fontFamily: "Onest, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Onest, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontFamily: "Onest, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1.1rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Onest, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Onest, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.72rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.08em"
  mono:
    fontFamily: "JetBrains Mono, monospace"
    fontSize: "0.85rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  xl: "18px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.25rem"
  xl: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0.65rem 1rem"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.text-main}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0.65rem 1rem"
  button-danger:
    backgroundColor: "{colors.accent-rose}"
    textColor: "#ffffff"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0.65rem 1rem"
  button-icon:
    backgroundColor: "rgba(255, 255, 255, 0.04)"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.md}"
    size: "36px"
  file-card:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.text-main}"
    borderColor: "{colors.border-color}"
    rounded: "{rounded.md}"
  selection-bar:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.text-main}"
    borderColor: "{colors.border-color-hover}"
    rounded: "{rounded.lg}"
---

# CloudNest Design System — Nordic Studio Darkroom

## Aesthetic Direction
**Nordic Studio Darkroom** is a calm, low-glare dark workspace built for long file-management sessions on Armbian SBCs and desktop/mobile browsers.
- **No neon or radial blob glows:** Matte warm-charcoal surfaces (`#17181c`, `#1b1d22`, `#1f2127`, `#22252c`) separated by `1px` hairlines (`rgba(255, 255, 255, 0.08)`).
- **Single disciplined accent:** Sage-Teal (`#3ba88f`) with dark ink (`#0b1613`) on filled primary CTAs and soft mint (`#7ee0c9`) for active text states.
- **Typography:** `Onest` for UI, headings, and labels; `JetBrains Mono` with `tabular-nums` for file sizes, drive capacities, timestamps, and paths.
- **Contextual Workspace Chrome:** Desktop selection actions live in `#selection-bar` above the sticky `#floating-actions` pill; mobile keeps `#floating-actions` accessible while hiding desktop-only selection bars.
