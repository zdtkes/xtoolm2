# STATE.md — xTool M2 互動教學網頁專案狀態

- **project**: xTool M2 國小創客互動教學系統（20W / 3W / 噴墨 / 旋轉）
- **mode**: one-person-company / onestack-team
- **scope_lock**: 純靜態前端互動教學網頁（零後端依賴，可直接雙擊 `index.html` 開啟）
- **phase**: Phase 5 驗收與交付完成

## 工作圖與責任分工 (Verifiable Work Graph)

| ID | 工作項目 | 負責角色 | 狀態 | 驗收條件 |
|---|---|---|---|---|
| T1 | 建立 `STATE.md`、`DESIGN.md`、`SITE.md` | 架構與計畫總監 | `done_verified` | 三份規範檔案存在且 Token 一致 |
| T2 | 生成 Hero 與 4 大模組主視覺圖（5 張） | 視覺資產總監 (`image-generator`) | `done_verified` | `assets/*.jpg` 皆存在且約 532–687 KB |
| T3 | 建置 4 階段 × 10 門課程（共 40 門）與模組／安全資料 | 產品與內容總監 | `done_verified` | `low=10, mid=10, high=10, teacher=10`（共 40 門） |
| T4 | 實作互動教學網頁（HTML/CSS/JS） | 核心實作工程師 | `done_verified` | 支援模組熱點、課程篩選、抽屜步驟勾選、備課清單、安全測驗、教案列印 |
| T5 | 執行自動化確定性閘門檢查 | QA 驗證總監 | `done_verified` | PowerShell 全項檢核 Exit Code 0（檔案、圖片、40 課、DOM ID 對齊） |
| T6 | 更新 `STATE.md` 與沉澱 `LESSONS.md` | 發佈與覆盤官 | `done_verified` | 交付證據與教訓完整記錄 |

## 關鍵決策 (Decisions)
1. 採用 `ui-design-architect` 的 **Warm Precision Maker Lab** 單一設計風格（暖白畫布 `#F7F6F2` + 工業安全橘 `#D94E1F`），避免 AI 味漸層與卡片套卡片。
2. 捨棄 ES Module `import`，改用經典 `<script src="...">` 掛載 `window.XTOOL_*`，確保老師直接從隨身碟雙擊 `index.html`（`file://`）也不會有 CORS 錯誤。
3. 5 張主視覺圖由 `image-generator` 產出 `.jpg` 後複製至 `assets/`，並統一以 `.jpg` 引用避免副檔名不符。

## 驗證記錄 (Verification Log)
- **已執行命令**：PowerShell 確定性檢查（檔案存在性與大小、40 門課程分階計數、DOM ID 全數對齊、`assets/*.jpg` 解析檢查）→ **全部 PASS，Exit Code 0**。
- **環境限制說明**：沙箱環境未預裝 `node` 與 `python` 至 PATH，故未在終端機執行 `node --check` 與 Playwright 實機截圖；另備有 `verify_app.js` / `verify_app.py` 供本機有 Node/Python 環境時直接覆驗。
- **已修復問題**：依使用者回報截圖，發現 `styles.css` 中 `.drawer` / `.modal` 的 `display: flex` 覆蓋了瀏覽器預設 `[hidden] { display: none; }`；已補上全域 `[hidden] { display: none !important; }` 修復。
