# 劉浩然 (Hao-Ran Liu) — 個人履歷與作品集網站

雙語（繁體中文 / 英文）個人履歷與作品集網站，採用 React 與統一履歷主資料來源（SSOT）架構，並支援公開版 / 私人投遞版雙語 PDF 履歷自動生成與驗證。

## 專案架構與目錄說明

```text
├── public/                 # 靜態資源、公開版 PDF (resume.zh-TW.pdf / resume.en.pdf)
├── scripts/
│   ├── generate-pdf.mjs    # 獨立 PDF 產生器（支援 public / private 模式）
│   ├── verify-pdf.mjs      # PDF 頁數、超連結、隱私與 SHA-256 雜湊驗證
│   ├── validate-data.mjs   # SSOT ID 唯一性、雙語一致性與資源路徑驗證
│   ├── export-resume.mjs   # 標準化 JSON 匯出（預留給 Resume Sync Assistant）
│   ├── postbuild-seo.mjs   # 建置後預生成各語系與專案靜態 HTML 與 sitemap.xml
│   └── e2e-verify.mjs      # Playwright 多尺寸（320/390/768/1440px）E2E 驗證
├── src/
│   ├── data/
│   │   ├── resume.ssot.json # 履歷主資料來源（Single Source of Truth）
│   │   └── resumeAdapter.js # SSOT 與雙語文案轉接層
│   ├── i18n/
│   │   ├── LanguageContext.jsx
│   │   └── translations/   # zh-TW.js / en.js 雙語文案
│   ├── components/         # UI 元件
│   └── pages/              # 頁面元件
└── .github/workflows/ci.yml
```

## 本機環境與安裝

```bash
npm install
npx playwright install chromium   # 若需執行 E2E 瀏覽器測試
npm start                         # 啟動本機開發伺服器 (http://localhost:3000)
```

## SSOT 資料維護與專案新增

1. **客觀事實**（ID、任職/就學日期 `YYYY-MM` 與 `null`、連結、圖片路徑、技術標籤）統一維護於 `src/data/resume.ssot.json`。
2. **雙語文案**分別維護於 `src/i18n/translations/zh-TW.js` 與 `src/i18n/translations/en.js`。
3. **新增專案**：先於 `resume.ssot.json` 的 `projects` 加入穩定 `slug` 與客觀欄位，再於 `zh-TW.js` 與 `en.js` 補齊對應 `slug` 的雙語描述，最後執行 `npm run data:validate`。

## PDF 產生與驗證（Public / Private）

- **產生公開版 PDF**（輸出至 `public/`，不含手機號碼等私人資訊）：
  ```bash
  npm run pdf:generate
  ```
- **產生私人投遞版 PDF**（輸出至已被 `.gitignore` 忽略的 `private-output/`）：
  ```bash
  PRIVATE_PHONE="0912-345-678" npm run pdf:generate:private
  ```
  或於專案根目錄建立 `.resume.private.json`（已被 `.gitignore` 忽略）：
  ```json
  {
    "phone": "0912-345-678"
  }
  ```
- **驗證 PDF 與資料雜湊一致性**：
  ```bash
  npm run pdf:verify
  ```

## JSON Export（Resume Sync Assistant）

```bash
node scripts/export-resume.mjs --lang=zh-TW
node scripts/export-resume.mjs --lang=en
```

## 測試與 CodeGraph 維護

- **資料驗證**：`npm run data:validate`
- **單元測試**：`CI=true npm test -- --watchAll=false`
- **Playwright E2E 測試**（需先啟動本機伺服器）：`npm run test:e2e`
- **CodeGraph 索引同步**：修改程式碼後執行 `codegraph sync`

## 正式發布前檢查清單

1. `npm run data:validate`
2. `npm run pdf:generate`（若履歷資料有變更）與 `npm run pdf:verify`
3. `CI=true npm test -- --watchAll=false`
4. `npm run build`（自動執行 `postbuild-seo.mjs` 產生靜態路由與 `sitemap.xml`）
5. `npm run test:e2e`
6. 確認無私人資料進入 `public/`、`build/` 或 Git tracked files 後再行部署。
