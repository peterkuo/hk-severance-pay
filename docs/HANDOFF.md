# hk-severance-pay 接手紀錄

## 專案定位與地區標記
- **產品名稱**：HK 713 ADW & Final Pay（中文：香港 713 平均日薪與離職結算）
- **Slug / Repo**：`hk-severance-pay` / `peterkuo/hk-severance-pay`
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`HK`**（公開清單 `webApps` 標記 `data-region="HK"`）。
- **語系政策**：UI 支援 `[zh-TW, en]`（`zh-HK`/`zh-MO`/`zh-Hant` 對應 `zh-TW`，其餘語系回退 `en`）；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並標示香港（HK）。
- **目前版本**：`v003 · Beta`（本機）。

## 預覽編號與離線單檔
- 執行 `node tools/icons.mjs` 產生圖示、`node tools/prepare-preview.mjs` 確認版號 並建置 `offline.html`。
- `offline.html` 為單檔零 CDN 離線包，僅保留精確白名單 `#moreApps`（`https://peterkuo.github.io/webApps/`）與 `#feedback`（`https://peterkuo.github.io/webApps/feedback/`），含完整 MIT License。

## 本機預覽、測試與發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs hk-severance-pay --strict
node C:\projects\webApp\webapp-kit\tools\concurrency-gate.mjs acquire-slot "hk-severance-pay-dev" "stability-smoke" --max 3 --ttl 300
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs hk-severance-pay
node C:\projects\webApp\webapp-kit\tools\concurrency-gate.mjs release-slot <slotToken>
```

## GitHub 儲存庫、Pages 與公開目錄狀態
- **本機狀態**：已完成獨立 Git 初始化（`main` 分支）與 `v001 · Beta` 乾淨本機提交，已透過 `catalog.mjs --add` 登記 Local 清單。
- **待辦狀態**：**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（嚴守單線發布解耦，不於開發對話執行 `gh repo create` 或 `git push`）。
- **預計目標**：Public repo `peterkuo/hk-severance-pay`、`main` 根目錄 Pages `https://peterkuo.github.io/hk-severance-pay/`、`webApps` 公開清單標記 `data-region="HK"` 與 `Beta`。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 `icons/app-180.png`、`192.png`、`512.png`）
- `node tools/prepare-preview.mjs`：PASS（確認 `v001`，產出零 CDN 單檔 `offline.html`）
- `node --test tools/verify.mjs`：19/19 PASS（含 `calc.js` 713 ADW/AMW、剔除期扣減、代通知金月/日制、未放年假與未滿 90 日提醒、遣散費/長服金 HK$22,500/HK$390,000 上限與 2025-05-01 強積金對沖拆帳、`(A)` 類 `zh-TW`+`en` 語系回退、18 語 `directory-names.json`、離線白名單 `#moreApps`/`#feedback` 與 SW 一致性）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs hk-severance-pay --strict`：PASS（`0 error(s), 0 warn(s)`）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs hk-severance-pay`（含 `concurrency-gate` 槽位保護）：PASS（`5/5 gates`）
- 無頭 Edge 深度互動與 Hit-Test（`1280x800` 與 `390x844`、`en`/`zh-TW`、`file://offline.html`、SP 開關、自訂期間、Reset+Undo、`?` 彈窗含 `#share`/`#moreApps`）：PASS（0 溢位、0 遮擋、手機按鈕全數 ≥ 44×44px）

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「僅供本機試算參考，非正式法律／稅務／財務意見」。
- 法規常數依據（2025–2026）：香港勞工處《僱傭條例》（第 57 章）、《2007年僱傭（修訂）條例》（713 12 個月平均日薪與平均月薪公式、不計算期間及工資剔除規定）、第 41AA 條法定年假（第 1–2 年 7 日至第 9 年及以上 14 日；未滿 3 個月受僱按比例年假提醒）、第 25 條離職 7 日內支付期限、第 31G 條遣散費／長服金上限（月薪 HK$22,500 × 2/3 × 年資，總上限 HK$390,000）及 2025 年 5 月 1 日生效之取消強積金對沖安排。

## 已知限制與下一步
- 轉正移除 `Beta` 標記前，須依 `webapp-kit/languages.md` 補齊全 18 語系 UI 並通過 `PERSONA-QA.md` 5 角色黑盒假人驗貨。
- 首版建倉紀錄見下。後續版本由發布窗口另行核對。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T21:00:51.433Z
- **GitHub 儲存庫**：https://github.com/peterkuo/hk-severance-pay（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/hk-severance-pay/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs hk-severance-pay --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。

## v003 · Beta

[核心任務與裝置矩陣](../tools/test-profile.json)（R219）。

- 2026-12-28。整期或超額剔除、無效工資與不完整數值暫停試算與複製，保留輸入。僅剩一天請核對舊值。正負淨額及付款方同步摘要，通知月數每次半月。轉制前另填月薪，超出總上限先扣轉制後段。依據與估算限制見 [知識庫](KNOWLEDGE.md)。
- 畫面及離線包依 R219、R221、R224 以 Chrome 159 檢查。單元與建置驗證 21 項、共用煙霧 8 項、24 組瀏覽器模擬，含觸控、鍵盤輸入、英繁切換、重設復原與複製替身。另驗 10 輪雙頁並行、控制快取後斷網重載、file 單檔及 2027 警示。未實測手機硬體、原生分享與正式站。分享只帶工具網址，沒有外部試算資料切換。
- 仍為香港雙語 Beta，未轉正。語言移入「？」。共用法規試算家族無宣告的直接引用者，香港轉制規則只適用本案。此次本機交驗，待獨立複驗。

## v003 第二次送驗 · Beta

2026-12-28。修復小數逗號被數字欄吞掉後，年假及剔除日數放大十倍的錯額。按欄位判定整數或一位小數，保留非法原字，阻斷金額及複製。範圍見 [裝置矩陣](../tools/test-profile.json)。舊版已誤存成整數的天數無法推回原字串，請核對舊稿。
