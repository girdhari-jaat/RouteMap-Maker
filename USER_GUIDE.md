# RouteMap Maker — Complete User Guide & Feature Manual

Welcome to **RouteMap Maker**! This manual explains every tool, shortcut, validation rule, and export option so you can draw crisp, print-ready A4 route maps quickly on **mobile phones**, **tablets**, and **desktop computers**.

> **100% Offline & Auto-Saved:** Every change saves automatically on your device (IndexedDB). Once opened or installed as a PWA / Android APK, you do not need internet access to draw, validate, or export maps.

---

## Table of Contents

1. [First Launch & Demo Map](#1-first-launch--demo-map)
2. [Interface & Toolbar Layout](#2-interface--toolbar-layout)
3. [Managing Pages & A4 Orientation](#3-managing-pages--a4-orientation)
4. [Page Info & Template Panel](#4-page-info--template-panel)
5. [Lines, Roads & Vertex Editing](#5-lines-roads--vertex-editing)
6. [Houses, Auto Numbering & Snap to Street](#6-houses-auto-numbering--snap-to-street)
7. [Symbols & Unique-Per-Page Rules](#7-symbols--unique-per-page-rules)
8. [Settlement-Wise Auto House Counts](#8-settlement-wise-auto-house-counts)
9. [Text Labels (English, Urdu & Sindhi)](#9-text-labels-english-urdu--sindhi)
10. [Shapes & Auto-Matched Borders](#10-shapes--auto-matched-borders)
11. [Selection, Group Select & Resize Handles](#11-selection-group-select--resize-handles)
12. [Background Trace Image](#12-background-trace-image)
13. [Layers, Undo/Redo & Eraser](#13-layers-undoredo--eraser)
14. [Pre-Export Check & Export Formats](#14-pre-export-check--export-formats)
15. [PWA Install, App Icons & Android](#15-pwa-install-app-icons--android)
16. [Troubleshooting](#16-troubleshooting)

---

## 1. First Launch & Demo Map

- On first launch, **Page-1 (A4 Landscape)** opens with a sample Polio Route Map containing roads, streets, landmarks, numbered houses, smart footprint arrows, and labels.
- Existing saved projects are **never overwritten** by the demo map.
- To begin from scratch at any time, open **File → New Blank Project**.

---

## 2. Interface & Toolbar Layout

### Top Bar (Two Clean Rows on Mobile Portrait, Single Row on Tablet/Desktop)
- **Topmost Row:**
  - **Sidebar / Tools Toggle** (on mobile & tablet — opens a **floating, non-blocking** panel so you can continue drawing on the canvas even while the panel is open)
  - **File** menu (New, Save, Import/Export JSON, Import/Export SVG, PNG, PDF, Print)
  - **Trace Image** (`Image+`) — load and adjust a background guide image
  - **Edit Page Info** (`Pencil`) — open the full template info form
  - **Export buttons** (`SVG`, `PNG`, `PDF`, `Print`) and **3-dot (`⋯`)** menu
- **Tool / Utility Row:**
  - **Undo / Redo**
  - **Group Select** toggle (`BoxSelect` icon) — turn ON to drag a box or tap multiple objects together
  - **Resize Handles** toggle (`Scaling` icon) — OFF by default so moving items never accidentally resizes them
  - **Grid** & **Snap to Grid** toggles (also accessible inside `⋯` on compact tablet screens)

### Floating Context Bar (Zero Layout Jump)
- Appears directly over the top edge of the canvas whenever a tool or object is selected — **without pushing or shaking the map area**.
- Shows quick controls specific to the active selection (size, line style, arrows, `+Pt`/`−Pt`, colors, background, status, lock, layer order, duplicate, delete).

### Bottom Controls
- **Mobile Tool Bar & Floating Tray:** 7 thumb-friendly tools — **Select**, **Lines**, **Text**, **House**, **Symbols**, **Shape**, and **Erase**. Tool options float above the bar with **no canvas flicker**.
- **Zoom Pill (bottom-left)** and **Drawing Confirmation Bar (bottom-right):** While drawing lines or areas, 3 clean icon-only buttons sit above the bottom bar:
  - **`×` (Red)** — cancel active drawing
  - **`↶` (Orange Undo)** — immediately remove the last placed point and preview
  - **`✓` (Green)** — finish and save the line/area
- **Page Bar:** Switch between Day pages, tap **`+`** to add a new page, or **long-press / right-click / click `⋯`** on any tab to Rename, switch orientation, Duplicate, or Delete.

---

## 3. Managing Pages & A4 Orientation

- **Add Page:** Tap **`+`** in the Page Bar and choose **A4 Landscape** (`297 × 210 mm`) or **A4 Portrait** (`210 × 297 mm`).
- **Switch Orientation:** Open a page tab's menu and choose **Portrait** or **Landscape**. Existing drawings automatically scale to stay cleanly inside the new drawing boundary.
- **Portrait Layout:** Info Panel, Compass, and 2-column Legend neatly align along the bottom strip to maximize vertical map drawing space.

---

## 4. Page Info & Template Panel

Edit template details in **two ways**:
1. Tap the **Pencil icon** on the **top row** (or **`⋯` → Edit Page Info Form**).
2. Tap directly on any field on the white map border (`U.C`, `AIC`, `Team No`, `Day No`, `Village`, `1st House`, `End House`, `CVS`, `Direction`).

### Smart Form Features
- **Numeric Keyboards:** `Team No`, `Day No`, `Houses #`, and `Sch:/M #` automatically open the **numeric keypad** on phones/tablets and preserve leading zeros (such as `04`).
- **Fast Keyboard Navigation:** Pressing **Enter / Next** jumps smoothly to the next field; pressing **Done** on the last field (**CVS**) saves and closes the form.
- **Auto CVS Fallback:** If the **CVS** field is left blank, the map header, SVG/PDF exports, and any placed **CVS symbol** automatically use the **End House** name.
- **Auto Counts & Sync:** `Houses #` and `Sch:/M #` auto-count unless manually overridden. Shared details (`U.C`, `Village`, `AIC`, `AIC No`, `Team No`) sync across pages automatically.
- **Unlock Template (Optional):** Open **`⋯` → Unlock Template** to drag the Info Panel, Compass, Header, or Legend, or replace Legend items. Use **Lock Template** or **Reset Template Layout** when finished.

---

## 5. Lines, Roads & Vertex Editing

### Available Line Types
- **Road** (wide double-line road)
- **Street** (yellow street lane)
- **U.C Boundary**, **Area Boundary**, **Team Boundary**
- **FootPrint** (blue dashed route arrow)
- **Arrow** / **Double Arrow**
- **Canal** (water channel — old duplicate canal icon removed)
- **Railway**

### Drawing & Editing Points Later
1. Select **Lines**, pick a preset, and tap points on the canvas.
2. Use the floating bottom-right **`×` / `↶` / `✓`** buttons (or double-tap) to cancel, undo the last point immediately, or finish.
3. **Reshape ANY drawn line later** (in **Select** mode):
   - **Move / Reposition any point:** Drag any white endpoint dot or blue middle dot.
   - **Increase (Add) points:** Tap any faint **`+` handle** halfway along a segment — or tap **`+Pt`** in the Context Bar to split the longest segment.
   - **Decrease (Remove) points:** Double-tap / double-click / right-click any point on the line — or tap **`−Pt`** in the Context Bar (lines keep at least 2 points).

---

## 6. Houses, Auto Numbering & Snap to Street

### Three Placement Modes
- **Tap:** Place one house per tap.
- **Swipe:** Drag along a road or street to drop evenly spaced, snug houses automatically (automatically skips overlapping positions).
- **Block / Area Fill:** Drag a rectangle box over a block. The popup dynamically calculates **only the number of houses that comfortably fit** inside that exact area — choose a preset or custom count (capped at area capacity) and tap **Place**.

### Smart Placement & Routing Tools
- **Snap to Street (ON by default):** Houses placed near a road or street automatically align along the side you tapped and avoid overlapping existing houses when crossing streets. Toggle via **`⋯` → Snap to Street**.
- **House Statuses:** Select any house to switch between **`Normal`**, **`Refusal`**, **`Locked`**, and **`CVS`** from the Context Bar or right-click menu. *(**Start House** and **End House** are intentionally hidden from those menus because only 1 is allowed per page and they attach automatically.)*
- **Smart FootPrint Arrows:** Toggle **FootPrint ON/OFF** inside the House tray to draw automatic blue dashed route arrows across turns and gaps.
- **Reverse Route:** Open **`⋯` → Reverse Route** to reverse house numbering, swap Start/End badges, and flip footprint arrow directions in a single undoable step.

---

## 7. Symbols & Unique-Per-Page Rules

Available symbols include: **House Hold**, **Settlement**, **C.Vaccine: Site (CVS)**, **Shop**, **Mosque**, **Dargah/Mazar**, **Temple**, **School**, **Madarsa**, **Health House**, **TSC**, **MMP**, **Brick Kiln**, **Start House**, **End House**, **Tree**, **Tree 2**, **Flower**, **Garden**, **Hill**, **Pond**, **Water Tank**, **Market**, **Petrol Pump**, **Tower**, **Hotel**, **Team (`T`)**, **AIC**, and **Compass**.

### Single-Per-Page Rules
The following symbols are strictly limited to **1 per page** (duplicates via placement, Duplicate, or Copy/Paste are blocked with a notice and existing symbol selected):
- **C.Vaccine: Site (`CVS`)** — label **automatically fills** from Page Info's **CVS** field (or **End House** if CVS is blank) and stays synced whenever Page Info changes.
- **TSC**
- **Start House**
- **End House**

### Labels & Smart Positioning
- Placing **School**, **TSC**, **Settlement**, **AIC**, or **Team (`T`)** immediately prompts for a label. Double-tap later to edit.
- If a house sits directly beneath a symbol, the symbol's label automatically flips **above** so it remains readable.

---

## 8. Settlement-Wise Auto House Counts

- Place **Settlement** symbols near house clusters — every house is automatically assigned to its **nearest Settlement**.
- **Tap any Settlement** to view its live house count badge in the Context Bar.
- Open **`⋯` → Settlement Counts** to inspect every Settlement's count and house number range.
- Enable **Show counts next to Settlement labels** if you want `(N)` displayed on the map and exports.

---

## 9. Text Labels (English, Urdu & Sindhi)

1. Choose **EN**, **اردو**, or **سنڌي** in the side tools panel or mobile text tray.
2. Tap anywhere on the map to place a label — the app automatically finds a clear nearby spot to prevent overlapping drawings.
3. **Clean Inline Editing:** No cluttered EN/Urdu or Done buttons appear under the text box:
   - Typing automatically detects **English (LTR)** vs **Urdu / Sindhi (RTL)** and updates direction, alignment, and font.
   - **Tap anywhere else on the canvas** to automatically save and close the text box (empty text boxes are removed cleanly).
4. **Upright Cross-Device Fonts (Zero Slanted Nastaliq):**
   - **Simple (English):** Crisp built-in device font (`system-ui`, `Segoe UI`, `Roboto`, `Arial`) with `DM Sans` fallback.
   - **اردو / سنڌي (Classic):** Straight upright `"Noto Naskh Arabic"` with pre-installed `"Noto Sans Arabic"`, `Tahoma`, `Arial` fallbacks on every phone and desktop browser.
   - **اردو / سنڌي (Simple):** Clean upright sans-serif Arabic/Urdu/Sindhi stack.
   - Older saved maps that referenced slanted Nastaliq automatically upgrade to upright fonts on display and export.
5. Customize **Size**, **Bold**, **Text Color**, and subtle highlight **BG** from the Context Bar.

---

## 10. Shapes & Auto-Matched Borders

- Choose **Rectangle**, **Circle**, **Ellipse**, or **Area / Polygon**.
- Adjust **Opacity** and pick any **Fill Color** from the sidebar or Context Bar.
- **Automatic Matching Border:** Whenever you pick or change a fill color, the shape's outer border automatically becomes a **stronger, slightly darker shade of the same hue** for crisp, professional map contrast.
- Selected **Area / Polygon** shapes also support dragging corners, adding points (`+` midpoint handles), and removing points (double-tap / right-click).

---

## 11. Selection, Group Select & Resize Handles

- **Move-Only by Default:** Dragging selected items moves them safely without accidental stretching or distortion.
- **Resize Handles Toggle (`Scaling` icon in top bar):** Turn ON whenever you want corner resize/rotate handles.
- **Group Select Toggle (`BoxSelect` icon in top bar):** Turn ON on touch devices (or hold `Shift` + click / drag a selection box on desktop) to select and drag multiple items together in a single undoable move.

---

## 12. Background Trace Image

Tap the **Trace Image (`Image+`)** icon on the **topmost row** to place a satellite map, Google Maps screenshot, or hand-drawn sketch behind your drawing:
- Adjust **Opacity**, **Scale**, **Rotation**, **Lock**, and **Fit to Draw Area**.
- Trace images are guides only and are **never included** in PNG, PDF, SVG, or Print outputs.

---

## 13. Layers, Undo/Redo & Eraser

- **Layers Panel (Sidebar):** Show/hide, lock/unlock, or inspect layer groups independently.
- **Undo / Redo:** Top bar buttons (or `Ctrl+Z` / `Ctrl+Y`). Batch actions (Swipe houses, Area fill, Reverse Route, Group Drag) undo in one clean step.
- **Eraser Tool:** Tap **Erase** and tap or swipe across any unlocked item to delete quickly.

---

## 14. Pre-Export Check & Export Formats

Before every **PNG**, **PDF**, **SVG**, or **Print** export, the **Pre-Export Check** scans every exported page for:
- Missing **U.C**, **Team No**, or **Village** name
- Blank pages or **0 houses**
- **Duplicate** or **missing sequence** house numbers
- **Duplicate unique symbols** — more than 1 **CVS**, **TSC**, **Start House**, or **End House**
- **Duplicate house statuses** (multiple Start / End / CVS houses)
- **CVS symbol missing a label** (when Page Info CVS & End House are both blank)
- Missing **Start House** or **End House** (when 2+ houses exist)
- Houses placed **outside the drawing area**

Review any warnings/errors and choose **Cancel** to fix or **Export Anyway**.

### Supported Export Formats
- **PDF (All Pages A4):** Multi-page print-ready PDF preserving each page's Landscape/Portrait orientation.
- **PNG (Current Page):** Crisp high-resolution image ideal for WhatsApp sharing.
- **SVG (Current Page):** Pure vector output compatible with CorelDRAW, Illustrator, and Inkscape — supports lossless re-import via **File → Import SVG**.
- **JSON Backup:** Full editable backup via **File → Export Project (JSON)** / **Import Project (JSON)**.
- **Android APK Storage:** Exports save to **`Documents/RouteMapMaker/`** and open the native Share sheet automatically.

---

## 15. PWA Install, App Icons & Android

- Install directly from your browser using the **Install** button (or **Add to Home Screen** on iOS Safari).
- Both the **app icon** and **PWA icons** (`192×192`, `512×512`, `maskable-512×512`, `180×180`) use a bold, high-contrast map design featuring **2 houses, a winding road, a school, a tree, and a prominent red location pin** for instant visibility in mobile app drawers.
- Regenerate all PNG and Capacitor Android assets anytime with `npm run icons` (after installing `sharp`).

---

## 16. Troubleshooting

- **Can't draw while the side tools panel is open?** On tablet and phone screens, the panel floats cleanly without blocking the canvas — draw right next to it or toggle it closed anytime with the menu button.
- **Can't move or edit an object?** Check whether the object or its Layer group is **Locked**.
- **Line needs a smoother curve or fewer bends?** Select the line, tap **`+`** midpoint handles (or **`+Pt`**) to add points, drag any middle point to reshape, and double-tap a point (or **`−Pt`**) to remove it.
- **CVS symbol text isn't updating?** Edit the **CVS** (or **End House**) field in **Page Info** — the CVS symbol updates automatically.
- **Need to back up before clearing browser data or reinstalling?** Run **File → Export Project (JSON)** first.
