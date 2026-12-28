# GO Classes Social Studio — macOS Browser-Only Edition

*Created by Mrinal for internal use at GO Classes. Refactored for macOS without Instagram, ManyChat, or Android/ADB dependencies.*

## Active Destinations (6 Browser-Only Platforms)

1. **LinkedIn** — Company Page posts (text, images, video, PDF)
2. **X (Twitter)** — Timeline posts (text, images, video)
3. **YouTube · GATE DA** — Community posts & video/Shorts uploads
4. **YouTube · GATE CS** — Community posts & video/Shorts uploads
5. **WhatsApp Channel** — Channel updates (text, single image, video)
6. **Telegram Channel** — Channel posts (text, photo albums, video, PDF)

> **Removed in this macOS build:** Instagram Feed/Story/Music, ManyChat comment-to-DM automation, Android Studio, ADB, Appium, scrcpy, and Windows-only scripts. Pasting legacy caption bundles containing `=====INSTAGRAM=====`, `=====INSTAGRAM_STORY=====`, or `=====MANYCHAT=====` safely ignores those sections with a warning.

## Requirements (macOS)

- **macOS** (Apple Silicon or Intel)
- **Node.js 22 or newer** (`brew install node@22` or [nodejs.org](https://nodejs.org/))
- **Google Chrome** (recommended; Brave Browser, Microsoft Edge, or Playwright Chromium are also supported)

## Quick Start on MacBook

```bash
npm start
```

Or double-click `start-macos.command`. If macOS Gatekeeper blocks the `.command` file the first time, clear the quarantine flag once:

```bash
xattr -d com.apple.quarantine start-macos.command
```

Studio starts at `http://localhost:3000` in **TEST mode** by default (nothing is published until you switch to LIVE and type `POST`).

## macOS Browser Optimizations

- Launches Chrome at desktop width (`1440x900`) so X, LinkedIn, and YouTube render full desktop controls without collapsing sidebars.
- Robust X login detection works across both wide and compact layouts (`AppTabBar_Profile_Link`, `aria-label="Profile"`, `SideNav_AccountSwitcher_Button`, `UserAvatar-Container-<handle>`, and DOM state fallback).
- Three-tier macOS caption insertion (Clipboard shortcut → synthetic `ClipboardEvent('paste')` → CDP `insertText`) prevents Cocoa `Cmd+V` paste failures in Draft.js (X), Lexical (WhatsApp), Quill (LinkedIn), Telegram, and YouTube.
- Dedicated isolated browser profile stored under `data/browser-profiles/` so your personal Chrome profile is untouched. When finishing manual sign-in on macOS, quit the sign-in browser with **Cmd+Q** (or click **Finish sign-in & check** in Studio).

## License & Attribution

Copyright (c) 2026 Mrinal. All rights reserved. See `LICENSE` for terms. The copyright notice, author attribution, and visible `"Created by Mrinal"` credit must be retained in all copies, modifications, and deployments.
