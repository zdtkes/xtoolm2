# DESIGN.md — xTool M2 互動教學網頁設計系統規範

## 1. Aesthetic Direction
- **Style**: Warm Precision Maker Lab（溫潤工作坊精準手冊風）
- **Layout Pattern**: L1 Hero + L2 Asymmetric Split（模組互動區）+ L3 Modular Bento Grid（課程矩陣）+ Drawer Detail View
- **Mood**: 清晰、安全、可操作（教室投影友善、紙本手冊般的穩定秩序）

## 2. Color Tokens
- `--bg-canvas`: `#F7F6F2`（暖白畫布，低眩光）
- `--bg-surface`: `#FFFFFF`（主要面板與課程列）
- `--bg-subtle`: `#EFECE4`（次要區塊、Hover 與操作底色）
- `--bg-ink`: `#18181B`（深石墨底色：安全提醒橫幅／Hero 遮罩）
- `--text-primary`: `#18181B`（主文字，對比度 > 15:1）
- `--text-secondary`: `#52525B`（次要說明，對比度 > 7:1）
- `--text-muted`: `#6F6F78`（輔助標記，對比度 >= 4.6:1）
- `--border-default`: `#E2DFD7`（1px 細緻分隔線）
- `--border-strong`: `#C8C4B8`（Hover / Focus 邊框）
- `--accent-primary`: `#D94E1F`（工業安全橘：全站唯一主視覺強調色，呼應雷射校準）
- `--accent-hover`: `#B83E15`
- `--accent-soft`: `#FBECE6`
- `--mod-20w`: `#1D4ED8`（20W 藍光雷射識別色）
- `--mod-3w`: `#6D28D9`（3W 紅外線雷射識別色）
- `--mod-inkjet`: `#0F766E`（CMYK 噴墨識別色）
- `--mod-rotary`: `#B45309`（旋轉軸配件識別色）
- `--status-success`: `#15803D`
- `--status-warning`: `#B45309`
- `--status-danger`: `#B91C1C`

## 3. Typography
- **Display / Heading**: `'Plus Jakarta Sans', 'Noto Sans TC', sans-serif`
- **Body**: `'Inter', 'Noto Sans TC', sans-serif`
- **Mono / Numbers**: `'JetBrains Mono', monospace`（一律啟用 `font-variant-numeric: tabular-nums`）
- **Scale**:
  - Hero Title: `clamp(2.25rem, 4.2vw, 3.6rem)` / weight 700 / line-height 1.15 / letter-spacing `-0.025em`
  - H2 Section: `clamp(1.6rem, 2.6vw, 2.1rem)` / weight 700 / line-height 1.25
  - H3 Card: `1.0625rem` (17px) / weight 600 / line-height 1.4
  - Body: `0.9375rem` (15px) / weight 400 / line-height 1.65
  - Caption / Meta: `0.8125rem` (13px) / weight 500

## 4. Spacing, Radius & Elevation
- **Spacing Grid**: 4px base (`4, 8, 12, 16, 24, 32, 48, 64, 96px`)
- **Radius**: Small `6px`（標籤、輸入框）、Medium `12px`（卡片、圖片容器）、Large `16px`（Modal / Drawer）
- **Elevation**: 優先使用 `1px solid var(--border-default)` 搭配極輕陰影 `0 1px 2px rgba(24,24,27,0.04)`；Drawer / Modal 使用 `0 24px 60px rgba(24,24,27,0.18)`。
- **Motion**: `cubic-bezier(0.16, 1, 0.3, 1)`，按鈕／卡片轉場 `180ms–240ms`。

## 5. Anti-AI-Slop Rules
- 禁止於標題上方放置無意義英文小膠囊（如 `WORKSPACE` / `FEATURES`）。
- 禁止圓角卡片套圓角卡片；內部資訊以 `1px` 分隔線與留白區隔。
- 禁止用 Emoji 代替介面功能圖示；統一使用筆觸一致的 inline SVG 圖示。
- 支援 `@media print` 讓教師可一鍵列印單堂課程教案。
