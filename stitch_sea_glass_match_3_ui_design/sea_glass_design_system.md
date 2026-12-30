---
name: "Sea Glass — Coastal Match-3 Design System"
description: "Tidepool Emerald & Shell design system for Sea Glass, pairing sunlit oyster surfaces, kelp emerald, and warm conch gold with tactile driftwood-and-glass framing."
---

## Overview

Sea Glass is a sunlit, coastal match-3 puzzle game in the vein of classic casual puzzle adventures, built around beachcombing, tidepool treasures, and a cast of charming seaside characters. The visual language balances **Tactile / Skeuomorphic** warmth—frosted sea-glass tiles, weathered driftwood borders, and bevelled pill buttons—with crisp, high-legibility HUD surfaces so players can read the board and level goals in a single glance.

The primary audience is casual mobile puzzle players who enjoy rewarding progression, expressive character companions, and calm coastal atmosphere without visual clutter.

## Colors

The palette pairs **Kelp Emerald** (`#00513D` / `#176B53`) as the primary interactive anchor with **Conch Gold** (`#D99B26`) for rewards, stars, and high-value highlights, set against **Pale Oyster** (`#F7FAF6`) surfaces. Mode-agnostic sea-glass gem and board tokens sit at the top level so the match-3 board and frosted glass overlays stay consistent across every screen.

- **Primary (Kelp Emerald):** Main action buttons, active navigation, and primary HUD badges.
- **Secondary (Conch Gold):** Coins, stars, move-counter highlights, and reward callouts.
- **Tertiary (Coral Shell):** Hearts/lives, red sea-glass gems, and urgent low-move warnings.
- **Sea-Glass Board Tokens:** Dedicated board frame (`board-frame`), checkerboard cells (`board-dark`, `board-cell`), and frosted sea-glass overlay (`frost-glass`) for the match-3 grid.

```yaml
colors:
  accent: "#D99B26"
  seafoam: "#37846B"
  frost-glass: "#8CE0E8"
  board-frame: "#8B5E34"
  board-frame-light: "#C4925A"
  board-dark: "#1A2E35"
  board-cell: "#233C45"
  gem-ruby: "#D9383A"
  gem-amber: "#E5A01D"
  gem-amethyst: "#8B4FD9"
  gem-sapphire: "#2474D6"
  gem-emerald: "#22A05B"
  light:
    primary: "#00513D"
    on-primary: "#FFFFFF"
    primary-container: "#176B53"
    on-primary-container: "#9BE9CA"
    secondary: "#7F5700"
    on-secondary: "#FFFFFF"
    secondary-container: "#FDBA45"
    on-secondary-container: "#6F4B00"
    tertiary: "#73342C"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#904B42"
    on-tertiary-container: "#FFCEC7"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7FAF6"
    on-background: "#181C1A"
    surface: "#F7FAF6"
    surface-dim: "#D7DBD7"
    surface-bright: "#F7FAF6"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F4F0"
    surface-container: "#EBEFEB"
    surface-container-high: "#E6E9E5"
    surface-container-highest: "#E0E3E0"
    on-surface: "#181C1A"
    surface-variant: "#DAE5DE"
    on-surface-variant: "#3F4944"
    outline: "#6F7974"
    outline-variant: "#BEC9C2"
    inverse-surface: "#2D312F"
    inverse-on-surface: "#EEF2EE"
    inverse-primary: "#89D6B8"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#89D6B8"
    on-primary: "#003829"
    primary-container: "#176B53"
    on-primary-container: "#9BE9CA"
    secondary: "#FDBA45"
    on-secondary: "#432C00"
    secondary-container: "#C08508"
    on-secondary-container: "#342100"
    tertiary: "#FFB4A9"
    on-tertiary: "#561E18"
    tertiary-container: "#904B42"
    on-tertiary-container: "#FFCEC7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101412"
    on-background: "#E0E3E0"
    surface: "#101412"
    surface-dim: "#101412"
    surface-bright: "#363A38"
    surface-container-lowest: "#0B0F0D"
    surface-container-low: "#181C1A"
    surface-container: "#1C201E"
    surface-container-high: "#272B29"
    surface-container-highest: "#323633"
    on-surface: "#E0E3E0"
    surface-variant: "#3F4944"
    on-surface-variant: "#BEC9C2"
    outline: "#89938D"
    outline-variant: "#3F4944"
    inverse-surface: "#E0E3E0"
    inverse-on-surface: "#2D312F"
    inverse-primary: "#176B53"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

Sea Glass uses **Outfit** for expressive, friendly game headlines and level titles, **DM Sans** for crisp UI labels and character dialogue, and **JetBrains Mono** for tabular move counters, resource balances, and objective tallies. Every level above `32px` defines a `-mobile` counterpart for portrait phone screens.

```yaml
typography:
  display-lg:
    fontFamily: "Outfit"
    fontSize: 40px
    fontWeight: 800
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 30px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Outfit"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Outfit"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Outfit"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "DM Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "DM Sans"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-lg:
    fontFamily: "JetBrains Mono"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.5px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile portrait (`390px`) uses a **Fluid Grid** with `12px`–`16px` outer page gutters so the 9-column match-3 board maximizes thumb reach while keeping top resource/goal pills and bottom booster trays comfortably spaced. All spacing values follow a `4px` base step.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 12px
```

## Elevation & Depth

Sea Glass uses **Driftwood & Glass** layering: frosted translucent HUD pills sit above illustrated coastal scenery, framed by subtle `2px` warm borders (`outline-variant` or `board-frame-light`) and soft bottom-lip shadows on interactive buttons to give a tactile game-button feel without heavy dark drop shadows.

## Shapes

Containers use `16px` (`md`) rounded frames for cards, HUD trays, and the match-3 board, paired with `9999px` (`full`) pill buttons for primary Play CTAs, resource counters, and level badges.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel snappy and buoyant like bobbing sea glass: button presses and tile taps respond within `120ms`, while HUD banners and modal sheets glide in over `240ms` with smooth deceleration.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, encouraging, and nautical-playful without cheesy pirate clichés. Examples: `"Clear the frosted sea glass!"`, `"Pip spotted a match!"`, `"Level 14 — Tidepool Cove"`.
- **Capitalisation:** Title Case for level names, screen headers, and primary CTA buttons (`Play Level 14`, `Unlock Cove`); Sentence case for character tips and objective descriptions.
- **Terminology:** Use **Sea Glass** (frosted tiles), **Gems** (match pieces), **Boosters** (power-ups), **Moves** (remaining turns), and **Shells** or **Coins** (currency).
- **Numbers:** Always use `tabular-nums` (`mono-lg` / `mono-md`) for move counts, objective progress, coins, and lives.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
