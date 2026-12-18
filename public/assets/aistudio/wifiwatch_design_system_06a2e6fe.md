---
name: "WiFiWatch - Cybersecurity Dark"
description: "A dark-mode network monitoring design system built on deep navy surfaces, crisp cyan accents, and high-legibility technical typography."
---

## Overview

WiFiWatch is a local network device monitor designed for clarity, precision, and calm situational awareness. The interface draws from modern cybersecurity and network-operations tools, pairing deep navy surfaces with a bright cyan primary action color and unambiguous semantic status pills so students and network administrators can spot new or offline devices at a glance.

## Colors

The palette is strictly dark-mode, preserving the exact surface hierarchy and status hues specified for WiFiWatch. Tonal separation between the main canvas, persistent sidebar, and elevated cards replaces heavy borders.

- **Surface Hierarchy:** Deep Navy (`#0B1220`) anchors the main workspace, Sidebar Navy (`#111A2E`) frames navigation, and Card Navy (`#17233B`) elevates summary metrics and the device table.
- **Accent & Semantic Roles:** Cyan (`#32D6FF`) drives primary actions like "Scan Network" and active navigation highlights. Success Green (`#35D07F`), Warning Amber (`#F7B84B`), and Danger Red (`#FF5C70`) are reserved exclusively for connection status and device state pills.

```yaml
colors:
  primary: "#32D6FF"
  on-primary: "#0B1220"
  primary-container: "#003642"
  on-primary-container: "#B4EBFF"
  surface: "#0B1220"
  on-surface: "#F4F7FB"
  surface-sidebar: "#111A2E"
  on-surface-sidebar: "#F4F7FB"
  surface-card: "#17233B"
  on-surface-card: "#F4F7FB"
  surface-elevated: "#1E2D4A"
  on-surface-elevated: "#F4F7FB"
  text-secondary: "#98A7BD"
  border-subtle: "#263656"
  success: "#35D07F"
  on-success: "#0B1220"
  success-container: "#103229"
  on-success-container: "#35D07F"
  warning: "#F7B84B"
  on-warning: "#0B1220"
  warning-container: "#332818"
  on-warning-container: "#F7B84B"
  danger: "#FF5C70"
  on-danger: "#0B1220"
  danger-container: "#351A28"
  on-danger-container: "#FF5C70"
  info-container: "#0F3147"
  on-info-container: "#32D6FF"
```

## Typography

**Red Hat Text** provides crisp geometric structure for headings and metric figures, **Radio Canada Big** ensures effortless legibility for table rows and controls, and **Spline Sans Mono** renders IP addresses, MAC addresses, and scan timestamps with tabular alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Text"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Red Hat Text"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Red Hat Text"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Red Hat Text"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Red Hat Text"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Radio Canada Big"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Radio Canada Big"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Radio Canada Big"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Radio Canada Big"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

A desktop shell pairs a fixed-width 240px left sidebar with a fluid main workspace (`max-w-7xl`). A 4px base grid governs all padding, card gutters, and table row density so controls align cleanly across breakpoints.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  page-margin: 24px
  sidebar-w: 240px
```

## Elevation & Depth

Depth is communicated through stepped navy surface tones (`#0B1220` -> `#111A2E` -> `#17233B`) paired with subtle 1px `#263656` hairline borders and soft diffused dark shadows (`0 8px 24px rgba(4, 8, 18, 0.35)`). Avoid heavy drop shadows or glowing neon blobs.

## Shapes

Cards, inputs, and buttons use clean rounded corners to soften the technical data density while remaining structured and crisp.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are immediate and purposeful. Button hover and filter transitions settle within 120ms, while scanning progress bars animate smoothly without shifting layout geometry.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, technical, and reassuring. Use clear network terminology ("Authorized Network Only", "Scan Network", "Last Seen") without marketing fluff.
- **Capitalisation:** Title Case for page headings, navigation items, and table headers; sentence case for subtitles, empty-state guidance, and status messages.
- **Formatting:** Use tabular monospace figures for IPv4 addresses, MAC addresses, device counts, and timestamps.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
