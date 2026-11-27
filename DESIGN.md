---
name: CloudNest
description: Lightweight personal cloud storage and file manager with an obsidian glassmorphic command deck UI optimized for Armbian SBCs.
colors:
  primary: "#6366f1"
  primary-hover: "#4f46e5"
  primary-glow: "rgba(99, 102, 241, 0.25)"
  accent-cyan: "#06b6d4"
  accent-emerald: "#10b981"
  accent-amber: "#f59e0b"
  accent-rose: "#f43f5e"
  bg-dark: "#090d16"
  bg-surface: "#0f172a"
  bg-card: "rgba(30, 41, 59, 0.7)"
  bg-card-hover: "rgba(51, 65, 85, 0.8)"
  bg-glass: "rgba(15, 23, 42, 0.75)"
  text-main: "#f8fafc"
  text-muted: "#94a3b8"
  text-dim: "#8b9cb6"
  border-color: "rgba(255, 255, 255, 0.08)"
  border-color-hover: "rgba(99, 102, 241, 0.4)"
  icon-video: "#ec4899"
  icon-code: "#a78bfa"
  icon-pdf: "#f87171"
  icon-text: "#60a5fa"
  code-bg: "#050811"
  code-text: "#a7f3d0"
typography:
  display:
    fontFamily: "Outfit, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Outfit, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1.1rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif"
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
  lg: "16px"
  xl: "24px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.25rem"
  xl: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0.65rem 1rem"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "rgba(255, 255, 255, 0.05)"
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
    rounded: "{rounded.md}"
    padding: "1rem 0.75rem"
  input-field:
    backgroundColor: "rgba(255, 255, 255, 0.05)"
    textColor: "{colors.text-main}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0.7rem 1rem"
  modal-dialog:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.text-main}"
    rounded: "{rounded.lg}"
---

# Design System: CloudNest

## Overview

**Creative North Star: "The Obsidian Command Deck"**

CloudNest is a high-density, dark-first personal cloud workspace engineered to feel like a precision server cockpit. Built in pure vanilla HTML, CSS, and JavaScript for single-board computers (Armbian, Raspberry Pi, Orange Pi), the interface balances dense file-management utility with calm, translucent glass layering and crisp indigo highlights.

Surfaces sit on a deep obsidian canvas with subtle radial ambient light, while interactive controls respond with tactile, fast micro-feedback (`150ms` lift and glow). Browser-native alerts, confirms, and prompts are strictly excluded so every interaction stays inside one cohesive visual world.

**Key Characteristics:**
- Translucent dark glassmorphism (`backdrop-filter: blur(16px)`–`20px`) layered over an obsidian-slate base.
- High-density desktop file grid and list views that adapt cleanly into an off-canvas mobile drawer.
- Semantic color coding for file types, drive utilization gauges, toast statuses, and destructive actions.
- Tactile `150ms` hover lifts, glowing focus rings, and spring-eased modal entrances without heavy animation bloat.

## Colors

A dark-canvas palette anchored by Electric Indigo (`primary`), paired with Deep Obsidian (`bg-dark`) and Slate Surface (`bg-surface`) neutrals plus functional status and file-type accents.

### Primary
- **Electric Indigo** (`primary`): Primary action buttons, active navigation indicators, selected file cards, focus rings, and progress fills.
- **Deep Indigo** (`primary-hover`): Gradient endpoint and hover depth for primary actions.
- **Indigo Aura** (`primary-glow`): Soft ambient halo for selected cards, focus states, and brand badges.

### Secondary
- **Telemetry Cyan** (`accent-cyan`): Gradient partner in the brand mark and storage usage bars, plus image file iconography.
- **Online Emerald** (`accent-emerald`): Server online indicator dot, success toasts, success dialog icons, and audio file iconography.
- **Folder Amber** (`accent-amber`): Directory folder icons and warning toasts or dialog badges.
- **Destructive Rose** (`accent-rose`): Delete/logout actions, danger modal top accents, error toasts, invalid input borders, and PDF file icons.

### Neutral
- **Deep Obsidian** (`bg-dark`): Root viewport backdrop and login screen canvas with subtle radial indigo/cyan ambiance.
- **Slate Surface** (`bg-surface`): Sidebar shell, status bar, standard modal containers, and login card surface.
- **Translucent Card** (`bg-card` / `bg-card-hover`): File cards and drive cards layered over the main viewport.
- **Frosted Top Glass** (`bg-glass`): Sticky top bar (`backdrop-filter: blur(16px)`).
- **Crisp Alabaster** (`text-main`): Primary headings, file names, and input values.
- **Cool Slate** (`text-muted` / `text-dim`): Secondary labels, breadcrumbs, section titles, and file metadata.
- **Hairline White** (`border-color` / `border-color-hover`): `1px` translucent borders separating glass surfaces.

### Named Rules
**The Semantic Accent Rule.** Reserve `accent-emerald`, `accent-amber`, and `accent-rose` strictly for system status, file-type recognition, and destructive confirmations; never use them as generic decorative fills.

## Typography

**Display Font:** `Outfit` (with `sans-serif` fallback)
**Body Font:** `Inter` (with `-apple-system, BlinkMacSystemFont, sans-serif` fallback)
**Label/Mono Font:** `JetBrains Mono` (with `monospace` fallback)

**Character:** Geometric `Outfit` provides crisp technical presence for brand marks and dialog headings, while `Inter` maximizes scanability across dense file lists, properties tables, and compact mobile controls. `JetBrains Mono` isolates paths, share URLs, and code previews.

### Hierarchy
- **Display** (`700`, `1.75rem`, line-height `1.2`, tracking `-0.02em`): Login brand title and top-level brand identity (`1.25rem` in sidebar).
- **Headline** (`700`, `1.25rem`, line-height `1.3`): Custom glassmorphic modal and prompt dialog titles.
- **Title** (`600`, `1.1rem`, line-height `1.4`): Standard modal headers (Properties, Share Link, Settings, Change Password).
- **Body** (`400`–`500`, `0.875rem`, line-height `1.5`): File names (`0.825rem`), navigation items, buttons, and dialog body copy.
- **Label** (`700`, `0.7rem`–`0.72rem`, tracking `0.08em`, uppercase): Sidebar section titles and settings group headers.
- **Mono** (`400`, `0.82rem`–`0.85rem`, line-height `1.5`): Code preview blocks and readonly share link inputs.

### Named Rules
**The Scan-First Type Rule.** Keep file names single-line with ellipsis truncation in grid and list views so high-density directories remain scannable without vertical row jitter.

## Layout

CloudNest uses a full-viewport (`100vh × 100vw`, `overflow: hidden`) two-column shell on desktop: a fixed `260px` sidebar paired with a flexible main workspace (`1fr`) containing a `64px` glass top bar, scrollable file viewport (`1.5rem` padding), and `32px` bottom status bar.

- **Grid View:** Responsive auto-fill CSS grid (`repeat(auto-fill, minmax(160px, 1fr))`, `1rem` gap; tightening to `minmax(130px, 1fr)` and `0.75rem` gap below `640px`).
- **List View:** Vertical flex stack with `0.35rem` gap and horizontal row cards (`0.6rem 1rem` padding).
- **Responsive Breakpoints:**
  - `<= 768px`: Single-column layout; sidebar becomes an off-canvas slide-in drawer (`285px` / `85vw` max) with a blurred backdrop (`z-index: 90`–`100`); top bar search narrows to `140px`.
  - `<= 640px`: Compact file cards, full-width mobile modals (`0.75rem` viewport padding), full-width upload drawer (`360px` on desktop → `calc(100vw - 1.5rem)` on mobile), and full-width bottom toasts.
  - `<= 480px`: Tighter viewport padding (`0.75rem`), `110px` search box, and `34px` icon buttons.

### Named Rules
**The Viewport Shell Rule.** Keep navigation, search, and status anchored to the viewport edges while scrolling only the file canvas and modal bodies.

## Elevation & Depth

CloudNest uses a **hybrid translucent layering and ambient shadow** model. Base cards rest flat on translucent dark surfaces separated by `1px` hairline borders (`border-color`), while interactive overlays, context menus, drawers, and modals rise above the workspace with backdrop blur and deep ambient shadows.

### Shadow Vocabulary
- **Subtle Card Lift** (`box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3)`): Applied on `.file-card:hover` alongside a `-2px` vertical lift.
- **Floating Surface Shadow** (`box-shadow: 0 16px 32px -8px rgba(0, 0, 0, 0.5)`): Context menus, standard modals, upload queue drawer, and toast notifications.
- **Command Dialog Shadow** (`box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.05)`): Custom glassmorphic confirm/prompt/alert modals (`z-index: 2500`), adding a subtle crimson ambient glow (`0 0 30px rgba(244, 63, 94, 0.15)`) for danger dialogs.

### Named Rules
**The Glass-Over-Obsidian Rule.** Elevated overlays (top bar, context menu, modal backdrops, and custom dialogs) must pair semi-opaque slate surfaces with `backdrop-filter: blur(...)` so underlying workspace context stays subtly legible.

## Shapes

CloudNest pairs crisp `1px` translucent borders with a four-step rounded corner scale (`sm: 6px`, `md: 10px`, `lg: 16px`, `xl: 24px`).

- **Small (`6px`):** Breadcrumb pills, toast notifications (upgraded to `10px` in custom toasts), upload item cards, and inline error badges.
- **Medium (`10px`):** Standard buttons, icon buttons, search/form inputs, file cards, drive cards, context menus, and brand logo badge.
- **Large (`16px`):** Standard modal dialogs, dropzone overlay border, and custom dialog icon badges (`52px × 52px`).
- **Extra Large (`24px`):** Login card and custom glassmorphic `ModalDialog` containers.
- **Pills & Dots:** `26px` radius toggle switches and `50%` circular status indicators.

### Named Rules
**The Hairline Frame Rule.** Frame every dark surface and card with a `1px` translucent white border (`border-color`) rather than heavy opaque dividers so dark layers remain distinct against `#090d16`.

## Components

Controls feel **tactile and responsive**: fast `150ms cubic-bezier(0.4, 0, 0.2, 1)` transitions, subtle `-1px` to `-2px` hover lifts on primary actions and file cards, and glowing indigo focus rings.

### Buttons
- **Shape:** Rounded medium (`10px` radius).
- **Primary:** Indigo gradient (`primary` to `primary-hover`), white text, `0.65rem 1rem` padding, and `primary-glow` shadow; lifts `-1px` on hover.
- **Secondary:** Translucent `5%` white fill with `1px` hairline border; brightens to `10%` white on hover.
- **Danger:** Rose gradient (`accent-rose` to `#e11d48`) with rose glow shadow; reserved for destructive confirmations (delete, sign out).
- **Icon Button:** `36px × 36px` square (`34px` on `<= 480px`), `4%` white fill, `1px` border; `.danger-icon` shifts to rose on hover.

### Cards / Containers
- **Corner Style:** Rounded medium (`10px`) for `.file-card` and `.drive-card`; extra-large (`24px`) for `.login-card` and `.custom-dialog-card`.
- **Background:** `bg-card` (`rgba(30, 41, 59, 0.7)`), shifting to `bg-card-hover` on hover, or `15%` indigo tint + `primary` border + `2px` glow ring when `.selected`.
- **Internal Padding:** `1rem 0.75rem` (grid card), `0.6rem 1rem` (list row), `0.6rem` (drive card).

### Inputs / Fields
- **Style:** `5%` white fill, `1px` hairline border (`border-color` or `rgba(255, 255, 255, 0.15)` in custom prompts), `10px` radius, `0.7rem 1rem` padding (`0.45rem` vertical in top-bar search).
- **Focus:** Shifts to `8%` white fill, `primary` border, and `0 0 0 3px` `primary-glow` ring.
- **Error:** Shifts border to `accent-rose` with `rgba(244, 63, 94, 0.2)` ring and inline rose error pill below.

### Navigation
- **Sidebar Nav:** Vertical list of `.nav-item` links (`0.6rem 0.75rem` padding, `10px` radius); active item uses `14%` indigo tint, light indigo (`#a5b4fc`) text for WCAG AA contrast, `600` weight, and a full `1px` indigo border.
- **Breadcrumbs:** Horizontal trail of ghost `.breadcrumb-item` pills (`6px` radius) separated by chevron icons.

### Signature Components
- **Custom Glassmorphic `ModalDialog`:** Promise-based `confirm()`, `prompt()`, and `alert()` overlays (`24px` radius, `blur(20px)`, `52px` icon badge, `Escape`/`Enter` keyboard support, danger top-border variant).
- **Storage Drive Gauge:** Compact `.drive-card` with USB/drive icon, `6px` gradient progress track (`primary` → `accent-cyan`), and used/free GB metadata.
- **Upload Queue Drawer & Toast Stack:** Fixed bottom-right upload drawer (`360px`) with per-file progress tracks, paired with bottom-left glassmorphic status toasts (`success`, `error`, `warning`, `info`).

## Do's and Don'ts

### Do:
- **Do** use `ModalDialog.confirm()`, `ModalDialog.prompt()`, and `showToast()` for every user confirmation, input, and feedback state.
- **Do** preserve `1px` translucent borders (`border-color`) and `backdrop-filter: blur(...)` on floating menus, top bars, and modals.
- **Do** include `Escape` key dismissal and visible `:focus` / focus-ring feedback on every modal, dialog, and input.
- **Do** keep typography in `Outfit` (headings), `Inter` (UI/body), and `JetBrains Mono` (paths/code/URLs).

### Don't:
- **Don't** use browser-native `alert()`, `confirm()`, or `prompt()` anywhere in the UI.
- **Don't** introduce heavy frontend CSS/JS frameworks or external UI kits; keep styles in pure CSS custom properties (`public/css/main.css`, `public/css/components.css`).
- **Don't** apply `accent-rose` or `accent-emerald` to non-semantic decorative elements.
- **Don't** break the `100vh` viewport shell by letting the outer `body` scroll instead of `.viewport-area`.

