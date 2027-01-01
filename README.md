<div align="center">

<img src="public/icon.svg" alt="RouteMap Maker Logo" width="128" height="128" />

# RouteMap Maker

**Offline-first A4 vector route map editor built for Polio Microplanning & field health teams.**

Create print-ready **Landscape & Portrait** team route maps on **mobile phones, tablets, and desktops** — featuring automatic house numbering, smart footprint arrows, **English / Urdu / Sindhi** upright labels, interactive vertex editing, background sketch tracing, pre-export validation, and lossless **PDF / PNG / SVG / JSON** export.

![React](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Konva](https://img.shields.io/badge/Konva-10-0d83cd?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-Offline%20Ready-16a34a?style=flat-square)
![Capacitor](https://img.shields.io/badge/Capacitor-Android%209-119eff?style=flat-square&logo=capacitor&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-slate?style=flat-square)

[**User Guide (Full Feature Details)**](USER_GUIDE.md) · [**Local Development**](#-local-development) · [**Android APK Build**](#-automated-github-actions-android-builds) · [**Project Structure**](#-project-structure)

</div>

---

## Highlights

- **Offline-First & Cross-Platform** — Works seamlessly in mobile browsers, tablets, desktop browsers, installable PWA, and Capacitor Android APK. Everything auto-saves locally to **IndexedDB** with zero backend or account required.
- **Zero-Shift Canvas & Non-Blocking Panels** — Floating overlay context bars and tool trays keep the map area completely steady with no layout jump. On phones and tablets, the slide-over tools panel stays non-blocking so you can draw while it is open.
- **True A4 Landscape & Portrait Pages** — Switch any page between **297 × 210 mm (Landscape)** and **210 × 297 mm (Portrait)**; existing drawings auto-fit cleanly inside the working area.
- **Multilingual Upright Typography (EN / اردو / سنڌي)** — Built-in **English**, **Urdu**, and **Sindhi** support with upright, cross-device system & Naskh fonts (zero slanted Nastaliq). Script direction switches automatically as you type, and tapping anywhere outside saves and closes the text box instantly.
- **Smart House Placement & Numbering** — Place houses by **Tap**, **Street Swipe**, or **Block / Area Fill** (with smart capacity presets matched to the selected area). **Snap to Street** is enabled by default with anti-overlap protection across roads and turns.
- **Interactive Line & Vertex Editing** — Select any drawn road, street, boundary, canal, or arrow later to **drag any corner or middle point**, insert new points via midpoint **`+`** handles or **`+Pt`**, and remove points via double-tap / right-click or **`−Pt`**.
- **Strict Data Integrity & Pre-Export Validation** — Enforces at most **1 CVS, 1 TSC, 1 Start House, and 1 End House** symbol per page, auto-syncs the CVS symbol label from Page Info (falling back to End House when CVS is blank), and validates every page before export.
- **Auto-Matched Shape Borders** — Rectangle, Circle, Ellipse, and Area/Polygon shapes automatically pair every fill color with a stronger, slightly darker border of the same hue.
- **Multi-Format Lossless Export** — Export multi-page **A4 PDF**, crisp **PNG**, **pure-vector SVG 1.1** (with lossless round-trip re-import), **JSON project backup**, or print directly.

---

## Feature Overview

| Category | Capabilities |
| --- | --- |
| **Drawing & Lines** | Road, Street, U.C / Area / Team Boundaries, FootPrint, Arrow, Double Arrow, Canal, Railway · Icon-only floating drawing bar (`×` Cancel / `↶` Undo last point / `✓` Finish) · Full post-draw vertex add, drag, and delete |
| **Houses & Routing** | Auto-increment numbering · Tap, Swipe & dynamic Area Fill · Snap to Street (ON by default) · Overlap prevention · Statuses: Normal, Locked, Refusal, CVS · Auto Smart FootPrint arrows · 1-tap Reverse Route |
| **Microplan Symbols** | 25+ vector symbols including Mosque, School, Madarsa, Temple, Dargah, Health House, TSC, MMP, CVS, Settlement, AIC, Team (`T`), Shop, Market, Petrol Pump, Tower, Hotel, Pond, Garden, Tree, Hill, Water Tank, Compass · Single-per-page enforcement for CVS, TSC, Start House & End House |
| **Text & Fonts** | **English**, **Urdu (اردو)** & **Sindhi (سنڌي)** · Upright fonts pre-installed across phones/desktops (`system-ui`, `Noto Naskh Arabic`, `Noto Sans Arabic`, `Tahoma`, `Arial`) · Auto RTL/LTR detection · Tap-anywhere auto-save · Bold, color, size & highlight BG |
| **Shapes & Areas** | Rectangle, Circle, Ellipse, Polygon / Freehand Area · Adjustable opacity · Auto-derived darker matching outer border |
| **Page Info & Template** | Numeric keyboards (`Team No`, `Day No`, `Houses #`, `Sch:/M #`) · Enter/Next focus flow · Blank CVS auto-uses End House · Shared cross-page metadata sync · Optional Unlock Template mode to reposition panels & edit legend items |
| **Settlement Counts** | Voronoi nearest-settlement auto house counts · Live count badge on selection · Full breakdown modal with house number ranges · Optional `(N)` map label toggle |
| **Productivity & Touch** | Top-row **Trace Image** & **Edit Page Info** · Quick **Group Select** & **Resize Handles** toggles · Move-only default prevents accidental resizing · Pinch-to-zoom & pan · Full Undo/Redo history · Swipe Eraser · Layers panel (show/hide, lock, reorder) |
| **Validation & Export** | Pre-Export Check for missing U.C/Team/Village, blank pages, duplicate/skipped house numbers, duplicate CVS/TSC/Start/End symbols, missing CVS labels, and out-of-bounds items · PDF, PNG, lossless SVG, JSON backup, Print |

> Read the complete step-by-step manual in [**USER_GUIDE.md**](USER_GUIDE.md).

---

## Tech Stack

- **UI Framework:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **State & History:** Zustand 5 with per-page undo/redo stacks and debounced auto-save
- **Vector Canvas:** Konva 10 / React-Konva 19
- **Offline Storage & PWA:** IndexedDB (`idb`) + `vite-plugin-pwa` (Workbox service worker)
- **Export Engine:** `jsPDF` (multi-page A4 PDF), high-DPI Canvas PNG, SVG 1.1 with embedded lossless round-trip JSON
- **Native Android:** Capacitor 9 (`@capacitor/core`, `@capacitor/android`, `@capacitor/filesystem`, `@capacitor/share`)

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start dev server (http://localhost:3000)
npm run dev

# 3. Type-check
npm run lint

# 4. Build production bundle
npm run build
```

### Regenerating App & PWA Icons

The launcher icon features bold, high-contrast vector artwork (2 houses, winding road, school, tree, and red location pin) engineered to remain sharp in small mobile app drawers:

- `public/icon.svg` — Rounded squircle icon for web / browser / PWA (`any`)
- `public/icon-maskable.svg` — Full-bleed safe-zone icon for Android adaptive launchers (`maskable`)

To regenerate all PWA PNGs (`192×192`, `512×512`, `maskable-512×512`, `180×180 apple-touch-icon`) and Capacitor Android resources (`resources/`):

```bash
npm install --no-save --legacy-peer-deps sharp
npm run icons
npx @capacitor/assets generate --android
```

---

## Capacitor Android Setup

```bash
# 1. Build web bundle
npm run build

# 2. Add Android platform (first time only)
npx cap add android

# 3. Sync web assets and native plugins
npm run cap:sync

# 4. Generate launcher icons & splash screens
npx @capacitor/assets generate --android

# 5. Open in Android Studio
npm run cap:open
```

On Android, exported PDF/PNG/SVG/JSON files are saved to **`Documents/RouteMapMaker/`** and immediately open the native Android Share sheet (WhatsApp, Files, Print, Gallery).

---

## Automated GitHub Actions Android Builds

The CI workflow at `.github/workflows/build-android.yml` builds the Android app automatically on every push to `main`/`master`, version tag (`v*`), or manual dispatch.

- **Debug Build (default):** When signing secrets are not set, CI produces a downloadable **Debug APK** artifact (`RouteMap-Maker-Debug-APK`).
- **Signed Release Build (APK + AAB):** Configure these 4 repository secrets under **GitHub → Settings → Secrets and variables → Actions**:

| Secret | Description |
| --- | --- |
| `KEYSTORE_BASE64` | Base64-encoded `.jks` / `.keystore` file |
| `KEYSTORE_PASSWORD` | Keystore password |
| `KEY_ALIAS` | Key alias inside the keystore |
| `KEY_PASSWORD` | Key password |

```bash
# Generate a release keystore
keytool -genkey -v -keystore routemap-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias routemap

# Encode to Base64 (macOS / Linux)
base64 -i routemap-release.jks | tr -d '\n'

# Encode to Base64 (Windows PowerShell)
[Convert]::ToBase64String([IO.File]::ReadAllBytes("routemap-release.jks"))
```

> Never commit `*.jks`, `*.keystore`, or passwords to Git (already ignored in `.gitignore`).

Tag and push to publish an automated GitHub Release with attached APK + AAB:

```bash
git tag v1.0.0
git push origin v1.0.0
```

---

## Project Structure

```text
├── .github/workflows/
│   └── build-android.yml        # Automated Android Debug / Signed Release CI
├── public/
│   ├── icon.svg                 # Primary bold vector app icon
│   ├── icon-maskable.svg        # Safe-zone adaptive Android / PWA icon
│   ├── apple-touch-icon.png     # iOS home screen icon (180×180)
│   └── pwa-*.png                # Generated PWA icons (192 / 512 / maskable-512)
├── scripts/
│   └── generate-icons.mjs       # SVG → PWA & Capacitor PNG asset generator
├── src/
│   ├── components/
│   │   ├── bottom/              # MobileToolsBar & PageBar
│   │   ├── canvas/              # MapCanvas, MapObjectNode, MasterTemplateLayer, TraceImageNode
│   │   ├── common/              # ErrorBoundary, NumberInput, TraceImagePanel, PWAInstallButton
│   │   ├── modals/              # TemplateEdit, LegendReplace, ExportValidation, SettlementCounts
│   │   ├── sidebar/             # Floating / docked Tools & Layers sidebar
│   │   ├── symbols/             # Symbol & line preview SVGs
│   │   └── toolbar/             # TopToolbar, ContextBar & ContextMenu
│   ├── constants/               # A4 layouts, fonts, unique symbol rules, shape color helpers
│   ├── hooks/                   # PWA install prompt hook
│   ├── store/                   # Zustand editor state, undo/redo history & IndexedDB auto-save
│   ├── types/                   # TypeScript data models
│   └── utils/                   # Storage, validation, smart footprints, text shaping, SVG/PDF export
├── capacitor.config.ts          # Capacitor 9 Android configuration
├── USER_GUIDE.md                # Full end-user feature guide
└── README.md
```

---

## Contributing & License

Pull requests and field-team feedback are welcome. Please run `npm run lint && npm run build` before opening a PR.

Licensed under the **MIT License** — built for community health and polio microplanning teams.
