---
# One entry in the projects collection; see watchtower.md for how the
# fields are used. Detail page: /projects/my-dashboard/.
title: "My Dashboard"
summary: "A personal dashboard for running your day, built with React, TypeScript and Vite."
order: 3
stack:
  - "React"
  - "TypeScript"
  - "Vite"
  - "Clerk (optional sign-in)"
  - "Vitest and Testing Library"
  - "Playwright"
repo: "https://github.com/JamesVillanueva-Dev/my-dashboard"
featured: true
---
## Overview

My Dashboard leads with a **Today** zone: what's happening next, one focus for the day, and a single timeline that merges calendar events with dated tasks. Below it is a grid of panels.

## Features

- Panels for tasks (with optional Google Calendar sync), calendar, weather, news, notes, and an embedded YouTube music player.
- Bookmark shortcuts in the nav bar.
- Panels can be reordered by dragging or from the keyboard: focus a handle, then use the arrow keys.
- The layout is saved separately for desktop and mobile.

## How it works

Everything runs client-side, with no backend. Data stays in the browser's localStorage.

Sign-in with Clerk is optional. When it's on, each account's data is kept separate, and the dashboard's settings and content are mirrored into the Clerk account, so they follow you to a new device. There are two documented limits: Clerk caps account metadata at 8 KB, and conflicts are last-write-wins.

## Testing

Tests use Vitest with Testing Library, and Playwright.

## Design decisions

Design decisions are recorded as architecture decision records (ADRs) in the repo.
