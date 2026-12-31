# RouteMap Maker — User Guide

Welcome to **RouteMap Maker**! This guide explains how to create, edit, validate, and print A4 Polio Team Route Maps quickly on **mobile phones**, **tablets**, and **desktop computers**.

> **Offline Ready:** All your work saves automatically on your device (IndexedDB). You do not need an internet connection after opening or installing the app.

---

## 1. First Launch & Demo Map

- The first time you open the app, **Page-1 (A4 Landscape)** opens with a ready-made **Demo Map** showing roads, streets, landmarks, numbered houses (`1–12`), smart footprint arrows, and labels.
- **Page-2** starts blank in **A4 Portrait**, and **Page-3** starts blank in **A4 Landscape**.
- To start fresh, tap **File → New Blank Project**.
- Your saved projects are **never overwritten** by the Demo Map.

---

## 2. Interface Overview

### On Mobile Phones
- **Top Bar:** App title, **File** menu, **Undo / Redo**, **Duplicate / Delete**, **Zoom %**, **Background Trace Image**, **Edit Info Panel** (pencil icon), **Grid / Snap**, **PNG**, **PDF**, and the **3-dot (`⋯`)** menu.
- **Context Bar:** Appears right below the top bar when a tool or object is selected, showing quick controls (size, colors, status, **Resize** button, live Settlement house count, Lock, Delete).
- **Bottom Tool Bar:** 7 thumb-friendly tools — **Select**, **Lines**, **Text**, **House**, **Symbols**, **Shape**, and **Erase**. Tap an active tool again to toggle its quick options tray.
- **Page Bar:** Switch between Day pages, tap **`+`** to create a new page, or **long-press** any page tab for Rename, Orientation switch, Copy, and Delete.
- **Keyboard Focus:** When typing text on mobile, the bottom tool bars and context bar **automatically hide** so your keyboard never blocks the typing area.

### On Desktop / Tablets
- Use the **Left Sidebar** for full **Tools** and **Layers** management (hide/show layers, lock layers, reorder layers).

---

## 3. Managing Pages & Orientation

- **Add New Page:** Tap **`+`** in the bottom Page Bar and choose **A4 Landscape** (`297 × 210 mm`) or **A4 Portrait** (`210 × 297 mm`).
- **Switch Orientation:** **Long-press** (or right-click) a page tab and choose **Portrait Page** or **Landscape Page**. Your drawings automatically adjust to fit inside the new drawing area.
- **Rename / Copy / Delete:** Available in the same long-press page menu.
- **Portrait Layout:** In Portrait mode, the Info Panel, Compass, and 2-column Legend neatly sit in a bottom strip so you get a tall vertical drawing canvas ideal for phone screens.

---

## 4. Filling Template Info (U.C, AIC, Team No, Village)

You can edit template fields in **two easy ways**:
1. Tap the **Pencil icon** on the top bar (or **`⋯` → Edit Page Info Form**).
2. Or tap directly on any field inside the white map template border (`U.C`, `AIC`, `Team No`, `Day No`, `Village`, `1st House`, `End House`, `Direction`).

> **Tip:** `U.C`, `Village`, `AIC`, `AIC No`, and `Team No` automatically sync across all pages. **Houses #** and **Sch/M #** count automatically!

### Moving Template Panels (Optional)
- Open **`⋯` → Unlock Template** to drag the Info Panel, Compass, Header, or Legend, or replace Legend symbols.
- Tap **`⋯` → Lock Template** when done, or **Reset Template Layout** to restore default positions.

---

## 5. Drawing Roads, Streets & Boundaries

1. Select **Lines** from the toolbar.
2. Pick a line type:
   - **Road** (wide double-line road)
   - **Street** (yellow street lane)
   - **U.C Boundary**, **Area Boundary**, **Team Boundary**
   - **FootPrint** (blue dashed route arrow)
   - **Arrow** / **Double Arrow**
   - **Watercourse**, **Canal**, **Railway**
3. Drag on the canvas to draw segments. Use **Context Bar** to change thickness, style (Solid/Dashed/Dotted), start/end arrows, or color.
4. Select any line in **Select** mode to drag individual corner dots (vertices) to reshape it.

---

## 6. Placing Houses & Auto Numbering

1. Tap **House** in the toolbar.
2. Choose one of three placement modes:
   - **Tap:** Place one house per tap.
   - **Swipe:** Drag your finger along a street to drop evenly spaced houses automatically.
   - **Area:** Drag a rectangle box, pick how many houses (`10 / 15 / 20 / 25 / custom`), and tap **Place** to fill a dense block instantly.
3. **House Statuses:** Select a house and change its status in the top Context Bar:
   - `Normal`, `Start House (S)`, `End House (E)`, `Locked`, `Refusal`, or `CVS`.
4. **Auto Smart FootPrint:** Toggle **FootPrint: ON/OFF** inside the House tray. Blue dashed arrows appear automatically at route turns and larger gaps between consecutive houses.
5. **Snap to Street (Optional):** Open **`⋯` → Snap to Street (ON)**. When placing houses by Tap or Swipe near a road/street, they automatically snap neatly along the side you tapped.
6. **Reverse Route:** Open **`⋯` → Reverse Route** to reverse all house numbers on the active page in one tap — `Start` and `End` swap and footprint arrows flip direction automatically.

---

## 7. Symbols & Labels

1. Tap **Symbols** and choose any microplan icon:
   - **House Hold**, **Settlement**, **CVS**, **Shop**, **Mosque**, **Madarsa**, **Dargah/Mazar**, **Temple**, **School**, **Health House**, **TSC**, **MMP**, **Brick Kiln**, **Start/End House**, **Tree**, **Garden**, **Hill**, **Pond**, **Water Tank**, **Market**, **Petrol Pump**, **Tower**, **Hotel**, **Team (`T`)**, **AIC**, **Compass**.
2. Adjust default size in the Context Bar before placing, or resize after selecting.
3. **Quick Name Prompts:** Placing **School**, **TSC**, **Settlement**, **AIC**, or **Team (`T`)** opens an inline label prompt immediately. Double-tap any of those symbols later to edit its name.
4. **Auto Label Avoidance:** If a house sits directly beneath a symbol, its label automatically flips **above** the symbol so it stays readable.

---

## 8. Settlement-Wise Auto House Counts

- Place one or more **Settlement** symbols near house clusters.
- Each house is automatically counted under its **nearest Settlement**.
- To view the breakdown:
  - **Tap any Settlement symbol** to see its live house count badge in the Context Bar.
  - Or open **`⋯` → Settlement Counts** to view every Settlement's count and house number ranges.
- Turn **Show counts next to Settlement labels** ON inside that modal if you want `(N)` printed on the map (OFF by default for clean maps).

---

## 9. Text Labels (English & Urdu RTL)

1. Tap **Text** and tap anywhere on the map.
2. The app automatically finds a clear nearby spot so new labels do not overlap existing drawings.
3. Type in **English (LTR)** or tap **`اردو RTL`** for **Nastaliq Urdu**.
4. Use the Context Bar to change font size, **Bold**, text color, or subtle highlight background (`BG`).

---

## 10. Selecting, Moving, Group Select & Preventing Accidental Resize

- **Move-Only by Default:** When you select any shape, symbol, house, or text, dragging moves it safely **without accidentally resizing it**.
- **Resize / Rotate:** Tap the **Resize** button in the top Context Bar whenever you want to stretch or rotate the selected object. If zoomed out below `80%`, the app smoothly zooms in around the item so corner handles are easy to grab on touch screens.
- **Group Select (Multiple Items):**
  - Open **`⋯` → Group Select (ON)** on mobile (or hold `Shift` + click / drag a selection box on desktop).
  - Tap multiple items to select them together.
  - Drag **any** selected item to move the **entire group together** cleanly in one undoable step.

---

## 11. Background Trace Image

Tap the **Image+ (Trace)** button in the top toolbar to load a satellite screenshot, Google Maps snapshot, or hand-drawn sketch behind your map:
- Adjust **Opacity**, **Scale**, **Rotation**, **Lock**, and **Fit to Draw Area**.
- Trace images are **helper guides only** and are **never included** in exported PNG, PDF, SVG, or Print outputs.

---

## 12. Undo, Redo & Eraser

- **Undo / Redo:** Top bar arrows (or `Ctrl+Z` / `Ctrl+Y` on desktop). Every batch action (Swipe houses, Reverse Route, Group Drag) is a single undo step.
- **Eraser Tool:** Tap **Erase** on the bottom bar and tap or swipe across any unlocked item to remove it quickly.

---

## 13. Pre-Export Validation & Exporting

Before every **PNG**, **PDF**, **SVG**, or **Print** export, the app automatically checks your map for common mistakes:
- Missing **U.C**, **Team No**, or **Village** name
- Blank page or **0 houses**
- **Duplicate** or **missing sequence** house numbers
- Missing **Start House** or **End House** (when 2+ houses exist)
- Houses placed **outside the drawing area**

If any issue is found, a **Pre-Export Check** dialog lists it clearly with **Cancel** (to fix it) and **Export Anyway**. If everything is clean, export runs immediately.

### Export Formats
- **PDF (All Pages A4):** Ready-to-print multi-page A4 PDF preserving each page's Landscape/Portrait orientation.
- **PNG (Current Page):** Crisp high-resolution image for WhatsApp sharing.
- **SVG (Current Page):** 100% vector file (compatible with CorelDRAW / Illustrator / Inkscape) that can also be re-imported losslessly via **File → Import SVG**.
- **JSON Backup:** Use **File → Export Project (JSON)** to save an editable backup or transfer maps to another device via **Import Project (JSON)**.
- **Where Exports Save on Android APK:** Saved to **`Documents/RouteMapMaker/`** and opened in the Android Share sheet so you can send directly to WhatsApp, Print, or Files.

---

## 14. Quick Troubleshooting

- **Can't move an item?** Check if the item or its Layer group is **Locked** (padlock icon in Context Bar or Layers tab).
- **Can't drag handles on a small phone?** Tap **Resize** in the Context Bar — the canvas will zoom in to `95%` automatically.
- **Houses not snapping to road?** Make sure **`⋯` → Snap to Street** is **ON**, and the road/street is drawn with the **Road** or **Street** line tool.
- **Footprint arrows missing or pointing backward?** Turn **FootPrint: ON** inside the House tray, or tap **`⋯` → Reverse Route** to flip route direction cleanly.
- **Need to keep a backup before reinstalling?** Always run **File → Export Project (JSON)** first.
