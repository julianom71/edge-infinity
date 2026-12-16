# Edge Infinity

Applies Windows 11 **Acrylic**, **Mica Alt**, **Mica**, or pure **OLED Black**
(`#000000`) to Microsoft Edge's titlebar, tab strip, toolbar, bookmarks bar,
frame border, and native web viewport — with a refined 360° orbiting **Galaxy
gradient** around the active tab and address bar.

Zero PDB downloads or symbol caches: all internal targets in `msedge.dll` are
resolved dynamically in memory across Edge updates.

## Requirements

- Windows 11 22H2 (build 22621) or later with **Transparency effects** enabled.
- Microsoft Edge 64-bit (Default theme recommended).

## Companion Extension (Optional — For Extra Web Effects)

- **Windhawk only:** If you only want **Acrylic**, **Mica**, or **OLED Black**
  on Microsoft Edge's interface (titlebar, tabs, address bar, toolbar, bookmarks
  bar, frame border, and vertical tabs), this Windhawk mod works **100%
  standalone** — no extension is required.
- **Windhawk + Companion Extension:** If you also want the extra web effects —
  **Full OLED (`#000000`) / Acrylic** inside websites (**YouTube**, **YouTube
  Music**, **Google**, Google Apps popup, GitHub, and dark sites),
  **hover-triggered 360° Galaxy Orbit borders**, and the **gradient video
  progress bar** — install the included **Edge Infinity** companion extension (`edge-web-backdrop-extension`):

1. Download [`edge-infinity-extension.zip`](https://github.com/julianom71/edge-infinity/releases/latest/download/edge-infinity-extension.zip) (or the `edge-web-backdrop-extension` folder from [github.com/julianom71/edge-infinity](https://github.com/julianom71/edge-infinity)) and extract it.
2. Open `edge://extensions/` in Microsoft Edge.
3. Enable **Developer mode** (left sidebar).
4. Click **Load unpacked** and select the extracted folder.
5. Click the **Edge Infinity** toolbar icon to switch between **Default**,
   **Full OLED (`#000000`)**, **Acrylic**, and **Animar no Hover** at any time.
   - *Tip:* When using **Acrylic** on websites, also set **Web page background =
     Acrylic** in this Windhawk mod's settings.

## Settings

- **Backdrop**: `Acrylic`, `Mica Alt`, `Mica`, or `OLED (Full Black)`.
- **Infinity gradient accent**: `Galaxy (Orbit)`, `Aurora`, `Sunset`, `Ice Blue`, or `Off`.
- **Gradient animation loop**: `Hover only (Recommended)`, `Normal (3.5s)`, `Smooth (6s)`, `Fast (1.8s)`, or `Static (Off)`.
- **OLED black active tab & address bar**: paints active tab & URL pill in pure `#000000`.
- **Transparent inactive tabs**: inactive tabs match the bar seamlessly.
- **Web page background**: `Default`, `OLED (Full Black)`, or `Acrylic` (install the companion `edge-web-backdrop-extension` for 100% web page support).
- **Transparent toolbar & bookmarks bar / Acrylic frame border & vertical tabs / Force extend DWM frame / Installed web apps / Hide duplicate Windows caption buttons / Debug view log**.

## Credits

Transparency architecture, PWA detection, and native caption hiding adapted from
[Chrome Acrylic Titlebar](https://github.com/shiinamachi/wh-chrome-acrylic-titlebar)
(MIT, shiinamachi) and [Brave Acrylic](https://windhawk.net/mods/brave-acrylic)
(MIT, bardelyne).
