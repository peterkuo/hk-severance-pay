# HK 713 ADW & Final Pay

An offline-first Hong Kong Employment Ordinance (Cap. 57) calculator for **713 12-Month Average Daily Wage (ADW)**, **Payment in Lieu of Notice (PILN)**, **Untaken Annual Leave Payout**, and optional **Statutory Severance / Long Service Payment (SP/LSP)** with May 1, 2025 MPF offsetting abolition awareness.

- **Applicable Region**: Hong Kong (`HK`, `data-region="HK"`, Class A region-specific tool)
- **Live Site**: `https://peterkuo.github.io/hk-severance-pay/`
- **Directory**: `https://peterkuo.github.io/webApps/`

## Features

- **713 ADW & AMW Engine**: Computes `(Total 12m Wages − Disregarded Wages) ÷ (Period Days − Disregarded Days)` for standard 365-day, leap 366-day, or custom `<12 months` lookback windows.
- **Base-Only vs. 713 Comparison**: Shows the signed difference when commissions, allowances, overtime, and disregarded periods are included under Ordinance 713.
- **Payment in Lieu of Notice (PILN)**: Supports employer-paid (`+`), notice-served (`0`), or employee-paid (`−`) modes, using **713 AMW** when notice is expressed in months and **713 ADW** when expressed in days.
- **Untaken Annual Leave & Optional Severance / LSP**: Calculates untaken annual leave payout (`ADW × days`, check three calendar months for pro-rata leave) and optional statutory SP/LSP (`min(AMW, HK$22,500) × 2/3 × years`, capped at `HK$390,000`, using a separate pre-transition wage, with any excess deducted from the post-transition part first).
- **100% Local & Offline**: Runs entirely in your browser with no external CDNs or wage uploads. Supports single-file `offline.html` download (`Ctrl+S` / `⌘S`).

## Calculation limits

This model assumes monthly-rated employees, whole HKD wage inputs, and the same reference period for the selected benefits. For shorter or adjusted periods the monthly figure is a proportional estimate. Use normally paid days for daily notice. Disregarding the entire period or entering inconsistent wages pauses all outputs including copy. Each payable component rounds half up to cents before summing. The estimate excludes offsets and does not establish eligibility. Check termination dates, the three-month leave condition and the separate SP/LSP criteria with the [Labour Department](https://www.labour.gov.hk/tc/faq/cap57d_whole.htm).

## Languages

UI currently supports English (`en`) and Traditional Chinese (`zh-TW`, automatically matched for `zh-HK`, `zh-MO`, and `zh-Hant` browsers; unsupported primary languages fall back to `en`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/hk-severance-pay/`. Local previews, offline launches, and downloaded files skip counting.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author & License

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
