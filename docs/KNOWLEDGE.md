# hk-severance-pay 專案知識庫

> 依 `webapp-kit/docs/KNOWLEDGE.md` 四層結構維護。任何接手 AI 必先讀完第一、二層，絕不擅改真人原話與憲法。

## 🎯 第一層：願景、憲法與真人原話（神聖不可動）
- **定位**：香港《僱傭條例》第 57 章 713 條例（2007 年修訂）專屬試算工具（`HK` / `(A)` 類硬法規地區限定），解決勞資雙方最常算錯的「只用底薪不算佣金津貼／未剔除不計算期」痛點。
- **品味憲法**：極簡明快、零廉價 emoji、等寬數字（`tabular-nums`）不抖動、首屏 1 秒可用、手機單手 ≥44×44px、零外部 CDN、零上傳隱私底線。
- **雙導流與 Beta 標記**：`v001 · Beta`（頁首純文字 `v001 · Beta by TaiOne`）；`#moreApps` 只放「？」彈窗底部；`#share` 依 R053 放「？」彈窗頂端。

## 💡 第二層：給人看的技術真相與決策依據
- **月計 vs. 日計代通知金差異**：依香港法例第 57 章第 7 條，通知期以「月」計時須用「12 個月平均月薪（AMW）」；以「日／週」計時及計算未放年假薪酬時則用「713 平均日薪（ADW）」。當剔除日數為 0 且計算期為 365 日時，`AMW = NetWages / 12` 精確等於整月平均；若有剔除日數，則採 `NetWages / (NetDays / (365 / 12))` 等比還原，確保無「30 日／30.4 日換算誤差」。
- **2025 年 5 月 1 日取消強積金對沖**：主畫面預設維持 80/20 極簡（只算 713 代通知金＋未放年假），把遣散費／長服金收成單一開關，開啟後才展開年資與「2025 年 5 月 1 日前後年資拆帳」，清楚標示轉制後現金不可對沖部分與轉制前可對沖部分（月薪上限 HK$22,500 × 2/3，總上限 HK$390,000）。
- **語系政策（Beta 期）**：目前 UI 採 `[zh-TW, en]`（將 `zh-HK`/`zh-MO`/`zh-Hant` 對應至 `zh-TW`，其餘語系包括 `zh-CN` 依規範回退 `en`）；`tools/directory-names.json` 已填齊 18 語系。轉正移除 `Beta` 前需補齊 18 語系 UI 並通過 5 角色黑盒假人驗貨。

## ⭐ 第三層：核心決策與踩坑解法
- `sw.js` 預快取清單必須包含 `./calc.js`，並由 `stability-lint.mjs --strict` 與 `verify.mjs` 雙重鎖死檢查。
- `offline.html` 內建 `#moreApps`（`https://peterkuo.github.io/webApps/`）與 `#feedback`（`https://peterkuo.github.io/webApps/feedback/`）精確白名單，其餘任何外部連結一律禁止。

## 📥 第四層：近期收件區
- 2026-12-27：首版 `v001 · Beta` 產線建置與全套驗收完成，待 GH 發布員統一建倉與上線。

## 領域與參考關係

```knowledge-links
{"app":"hk-severance-pay","domain":"財務／稅務／法規試算","secondary":["勞動"],"families":["docs/KNOWLEDGE-CALC-FINANCE.md"],"links":[]}
```

### v003 香港勞工處核對（2026-12-28）
- [平均工資](https://www.labour.gov.hk/tc/labour/avgMonthSalaryCalculator.htm)與[代通知金表二](https://www.labour.gov.hk/tc/faq/cap57d_whole.htm)同時剔除期間及相應工資。有效日數必須大於零。通知期按日輸入通常須付薪的日數。短期與剔除後等比月薪是估算，各應付款項按分四捨五入後相加，非官方指定捨入法。不同指明日請分開試算。
- [轉制問答](https://www.op.labour.gov.hk/tc/faq.html)與[官方試算](https://www.op.labour.gov.hk/tc/calculator.html)採月薪僱員分段基數。轉制前另填，後段選用離職前平均月薪。各段月薪上限 22,500 元，總額超過 390,000 元先扣後段。未扣任何對沖，未判斷個別法定資格。
- 廢止 v002 把剔除日數自動改成期間減一的行為。舊存檔無法辨別曾遭改值的輸入，僅剩一天時提示核對。跨頁存檔若已變動，舊頁保留試算並提示重新載入。
