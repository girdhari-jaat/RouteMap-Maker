# RouteMap Maker

Fast, **offline-first A4 vector route map editor** built for **Pakistan Polio Microplanning teams**. Design accurate Landscape and Portrait team route maps on mobile phones, tablets, or desktops — with automatic house numbering, smart footprint arrows, Urdu/English RTL labels, background sketch tracing, and print-ready PDF/PNG/SVG export.

<p align="center">
  <img src="public/icon.svg" alt="RouteMap Maker Icon" width="120" />
</p>

## Key Features

- **A4 Landscape & Portrait Pages** — Switch any page between Landscape (297 × 210 mm) and Portrait (210 × 297 mm) via long-press on the page tab, or choose orientation when adding a new page. Objects auto-fit inside the active drawing area.
- **Ready-to-Edit Demo Map** — First launch loads a sample Polio Route Map on `Page-1` (without overwriting existing saved projects). Use **File → New Blank Project** to start from a clean sheet.
- **Automatic House Numbering** — Place houses by **Tap**, **Street Swipe**, or **Area Box Fill** with Start (`S`), End (`E`), Locked, Refusal, and CVS statuses.
- **Snap to Street** — Toggle from the **3-dot (`⋯`)** menu to automatically align newly placed houses neatly along the nearest road or street.
- **Smart FootPrint Arrows** — Automatic blue dashed arrows appear cleanly on route turns and gaps, and flip direction automatically when using **Reverse Route**.
- **Settlement-Wise Auto House Count** — Assigns each house to the nearest **Settlement** symbol with a summary modal, live count badge on selection, and an optional map label toggle.
- **Group Select & Move-Only Protection** — Select and drag multiple items together cleanly. Resize handles are **OFF by default** so dragging never accidentally resizes items; toggle **Resize** whenever needed.
- **Urdu (RTL) & English Text + Smart Placement** — Nastaliq Urdu and DM Sans English labels with optional highlight backgrounds. New text labels automatically avoid overlapping drawings, and symbol labels flip above when a house sits below them.
- **Rich Microplan Symbols & Lines** — Roads, Streets, U.C / Area / Team Boundaries, FootPrint, Watercourse, Canal, Railway, School, Madarsa, Mosque, Temple, Health House, TSC, Settlement, AIC, Team (`T`), Shops, Trees, and more.
- **Background Trace Image** — Import a photo or rough sketch behind the map to trace roads accurately (excluded from exports).
- **Pre-Export Validation** — Automatically checks for missing U.C/Team/Village info, duplicate or skipped house numbers, missing Start/End houses, and out-of-bounds items before PNG, PDF, SVG, or Print export.
- **100% Offline & Multi-Format Export** — Saves automatically to IndexedDB. Export **PDF (All Pages A4)**, **PNG**, **Lossless Vector SVG**, **Project JSON backup**, or **Print**.

> **For step-by-step usage instructions**, see [USER_GUIDE.md](USER_GUIDE.md).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Zustand
- **Canvas Engine:** Konva / React-Konva
- **Offline Storage & PWA:** IndexedDB (`idb`), `vite-plugin-pwa`
- **Export:** `jsPDF`, native Canvas PNG, pure-vector SVG 1.1 with lossless JSON round-trip metadata
- **Mobile Wrapper:** Capacitor 9 (`@capacitor/core`, `@capacitor/android`, `@capacitor/filesystem`, `@capacitor/share`)

---

## Local Development

```bash
# Install dependencies
npm install

# Start development server (http://localhost:3000)
npm run dev

# Type-check
npm run lint

# Build production web bundle
npm run build
```

---

## App Icon Generation (Script-Based SVG → PNG & Android Assets)

The app icon is defined as pure vector SVG in:

- `public/icon.svg` — Rounded squircle icon for web/PWA
- `public/icon-maskable.svg` — Full-bleed safe-zone icon for Android adaptive launchers

To regenerate all PWA PNGs (`192`, `512`, `maskable-512`, `apple-touch-icon`) and Capacitor Android resources (`resources/`):

```bash
npm install --no-save --legacy-peer-deps sharp
npm run icons
npx @capacitor/assets generate --android
```

---

## Capacitor Android Setup

```bash
# 1. Build web app
npm run build

# 2. Add Android platform (first time only)
npx cap add android

# 3. Sync web assets & plugins to Android
npm run cap:sync

# 4. Generate launcher icons & splash screens
npx @capacitor/assets generate --android

# 5. Open in Android Studio
npm run cap:open
```

Exported files on Android are saved directly to **`Documents/RouteMapMaker/`** and automatically open the native Share sheet (WhatsApp, Files, Print, Gallery).

---

## Automated GitHub Actions Android Builds (Release & Debug)

The workflow in `.github/workflows/build-android.yml` builds your Android app automatically on every push to `main`/`master`, version tags (`v*`), or manual dispatch.

### Debug Build (No Secrets Needed)
If signing secrets are **not** configured, GitHub Actions automatically builds a **Debug APK** and uploads it as the `RouteMap-Maker-Debug-APK` artifact.

### Signed Release Build (APK + AAB)
To automatically build a **signed Release APK** and **Google Play App Bundle (AAB)**, generate a keystore and add these 4 repository secrets under **GitHub → Settings → Secrets and variables → Actions**:

| Secret Name | Value |
| --- | --- |
| `KEYSTORE_BASE64` | Base64-encoded `.jks` / `.keystore` file |
| `KEYSTORE_PASSWORD` | Keystore password |
| `KEY_ALIAS` | Key alias inside the keystore |
| `KEY_PASSWORD` | Key password |

#### Create a keystore & encode it to Base64

```bash
keytool -genkey -v -keystore routemap-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias routemap

# macOS / Linux
base64 -i routemap-release.jks | tr -d '\n'

# Windows (PowerShell)
[Convert]::ToBase64String([IO.File]::ReadAllBytes("routemap-release.jks"))
```

> **Never commit `*.jks`, `*.keystore`, or passwords to Git.** They are already excluded in `.gitignore`.

#### Publishing a GitHub Release
When all 4 secrets are configured and you push a version tag:

```bash
git tag v1.0.0
git push origin v1.0.0
```

GitHub Actions will automatically build the signed APK + AAB and publish a **GitHub Release** with both files attached.

---

## Project Structure

```text
├── .github/workflows/
│   └── build-android.yml      # Automated Android Debug / Signed Release CI
├── public/
│   ├── icon.svg               # Primary vector app icon
│   ├── icon-maskable.svg      # Adaptive/maskable Android vector icon
│   └── pwa-*.png              # Generated PWA icons
├── scripts/
│   └── generate-icons.mjs     # SVG → PWA & Capacitor PNG asset generator
├── src/
│   ├── components/
│   │   ├── bottom/            # MobileToolsBar & PageBar
│   │   ├── canvas/            # MapCanvas, MapObjectNode, MasterTemplateLayer
│   │   ├── common/            # TraceImagePanel, OfflineIndicator, PWAInstallButton
│   │   ├── modals/            # Template, Legend, Validation & Settlement modals
│   │   ├── sidebar/           # Desktop Tools & Layers panel
│   │   ├── symbols/           # Symbol & line preview SVGs
│   │   └── toolbar/           # TopToolbar, ContextBar & ContextMenu
│   ├── constants/             # A4 layouts, presets, symbols, legend & layers
│   ├── store/                 # Zustand editor state, history & auto-save
│   ├── types/                 # TypeScript data models
│   └── utils/                 # Demo map, smart footprints, validation, SVG/PDF export
├── capacitor.config.ts        # Capacitor 9 Android configuration
├── USER_GUIDE.md              # Detailed end-user guide
└── README.md
```

---

## License

MIT — built for community health and polio microplanning teams.
