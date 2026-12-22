# LESSONS.md — 專案經驗沉澱

1. **離線教室網頁避免 ES Module CORS 陷阱**：國小教師常直接雙擊 USB 內的 `index.html`（`file://` 協議），此時 `<script type="module">` 會被瀏覽器擋下；使用經典 `<script>` 搭配全域命名空間（`window.XTOOL_*`）可零建置、零錯誤離線執行。
2. **生成圖片格式須與引用路徑一致**：`image-generator` 子代理產出檔案位於 Artifact 目錄且為 `.jpg` 格式，搬移至專案 `assets/` 時應保留 `.jpg` 並同步更新資料檔路徑，避免「假 `.png`」與破圖。
3. **跨環境驗證腳本備援**：沙箱環境若無 `python` 或 `node`，應以原生 PowerShell 實作等效的檔案、數量與 ID 對齊檢查，確保每一次交付都有真實 Exit Code 0 的客觀證據，同時把限制如實記錄於 `STATE.md`。
4. **CSS `display: flex` 會覆蓋 HTML `hidden` 屬性**：若 Drawer／Modal／Toast 使用 `hidden` 控制開關，必須在全域 CSS 加入 `[hidden] { display: none !important; }`，避免載入時所有浮層同時顯示遮擋畫面。
5. **禁止直接貼上未實開確認的深層文章數字 ID**：搜尋摘要中的 `/article/xxx` 可能與實際頁面主題不符；引用外部資源時若無法實開確認最終網址，應優先連結至官方首頁／支援中心或精準主題搜尋頁，確保每條連結皆與主題相符且不失效。
