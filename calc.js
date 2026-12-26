'use strict';

// Hong Kong Employment Ordinance (Cap. 57) — 713 ADW, Payment in Lieu of Notice,
// Untaken Annual Leave Payout, and Optional Statutory Severance / Long Service Payment.
// Reference constants: 2025–2026 HK Labour Department guidelines & MPF Offsetting Abolition (1 May 2025).

const STATUTORY_SP_MONTHLY_CAP = 22500;
const STATUTORY_SP_TOTAL_CAP = 390000;
const STATUTORY_SP_RATE = 2 / 3;
const PRO_RATA_AL_MIN_DAYS = 90; // ~3 months continuous service in leave year

function clamp(n, min, max, fallback) {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function normalizeConfig(raw = {}) {
  const periodMode = ['365', '366', 'custom'].includes(raw.periodMode) ? raw.periodMode : '365';
  const periodDays = periodMode === '365' ? 365
    : periodMode === '366' ? 366
      : Math.round(clamp(raw.periodDays, 1, 366, 180));

  const baseMonthly = Math.round(clamp(raw.baseMonthly, 0, 2000000, 22000));
  const variablePay = Math.round(clamp(raw.variablePay, 0, 20000000, 36000));
  const customTotalWages = Math.round(clamp(raw.customTotalWages, 0, 20000000, 150000));

  const maxDisregardedDays = Math.max(0, periodDays - 1);
  const disregardedDays = Math.round(clamp(raw.disregardedDays, 0, maxDisregardedDays, 0));

  const grossTotalRaw = periodMode === 'custom'
    ? customTotalWages
    : baseMonthly * 12 + variablePay;

  const disregardedPay = Math.round(clamp(raw.disregardedPay, 0, grossTotalRaw, 0));

  const noticeMode = ['receive', 'none', 'pay'].includes(raw.noticeMode) ? raw.noticeMode : 'receive';
  const noticeUnit = ['months', 'days'].includes(raw.noticeUnit) ? raw.noticeUnit : 'months';
  const noticeLength = noticeUnit === 'months'
    ? Math.round(clamp(raw.noticeLength, 0, 12, 1) * 10) / 10
    : Math.round(clamp(raw.noticeLength, 0, 365, 7));

  const alDays = Math.round(clamp(raw.alDays, 0, 120, 5) * 10) / 10;

  const includeSeverance = Boolean(raw.includeSeverance);
  const serviceYears = Math.round(clamp(raw.serviceYears, 0, 60, 3) * 10) / 10;
  const preTransitionYears = Math.round(clamp(raw.preTransitionYears, 0, serviceYears, 0) * 10) / 10;

  return {
    schemaVersion: 1,
    periodMode,
    periodDays,
    baseMonthly,
    variablePay,
    customTotalWages,
    disregardedDays,
    disregardedPay,
    noticeMode,
    noticeUnit,
    noticeLength,
    alDays,
    includeSeverance,
    serviceYears,
    preTransitionYears
  };
}

function calculateFinalPay(raw = {}) {
  const cfg = normalizeConfig(raw);
  const grossWages = cfg.periodMode === 'custom'
    ? cfg.customTotalWages
    : cfg.baseMonthly * 12 + cfg.variablePay;

  const netWages = Math.max(0, grossWages - cfg.disregardedPay);
  const netDays = Math.max(1, cfg.periodDays - cfg.disregardedDays);

  // 713 Average Daily Wage (ADW)
  const adw = netWages / netDays;

  // 713 Average Monthly Wage (AMW):
  // For a 12-month period with 0 disregarded days, AMW = netWages / 12 exactly.
  // When disregarded days exist or period < 12m, AMW = netWages / (netDays / (stdDaysPerMonth))
  // where stdDaysPerMonth = (periodMode === '366' ? 366 : 365) / 12.
  const refYearDays = cfg.periodMode === '366' ? 366 : 365;
  const effectiveMonths = netDays / (refYearDays / 12);
  const amw = netWages / effectiveMonths;

  // Payment in Lieu of Notice (PILN)
  const pilnMagnitude = cfg.noticeMode === 'none'
    ? 0
    : cfg.noticeUnit === 'months'
      ? amw * cfg.noticeLength
      : adw * cfg.noticeLength;
  const pilnSign = cfg.noticeMode === 'receive' ? 1 : cfg.noticeMode === 'pay' ? -1 : 0;
  const pilnSigned = pilnSign * pilnMagnitude;

  // Untaken Annual Leave Payout
  const alPayout = adw * cfg.alDays;
  const proRataAlWarning = cfg.periodMode === 'custom' && cfg.periodDays < PRO_RATA_AL_MIN_DAYS;

  // Base-only baseline comparison (to illustrate 713 protection vs naive base-salary-only payout)
  let baseOnlyAl = 0;
  let baseOnlyPilnSigned = 0;
  if (cfg.periodMode !== 'custom') {
    const baseDaily = (cfg.baseMonthly * 12) / cfg.periodDays;
    baseOnlyAl = baseDaily * cfg.alDays;
    const basePilnMag = cfg.noticeMode === 'none'
      ? 0
      : cfg.noticeUnit === 'months'
        ? cfg.baseMonthly * cfg.noticeLength
        : baseDaily * cfg.noticeLength;
    baseOnlyPilnSigned = pilnSign * basePilnMag;
  }
  const sevenThirteenUplift = cfg.periodMode === 'custom'
    ? 0
    : (pilnSigned + alPayout) - (baseOnlyPilnSigned + baseOnlyAl);

  // Optional Statutory Severance / Long Service Payment (EO s.31G & 1 May 2025 MPF Offsetting Abolition)
  let spEligible = false;
  let spMonthlyUsed = 0;
  let spTotal = 0;
  let spPreTransition = 0;
  let spPostTransition = 0;
  if (cfg.includeSeverance) {
    spEligible = cfg.serviceYears >= 2;
    if (spEligible) {
      spMonthlyUsed = Math.min(amw, STATUTORY_SP_MONTHLY_CAP);
      const uncapped = spMonthlyUsed * STATUTORY_SP_RATE * cfg.serviceYears;
      spTotal = Math.min(STATUTORY_SP_TOTAL_CAP, uncapped);
      const preRatio = cfg.serviceYears > 0 ? Math.min(1, cfg.preTransitionYears / cfg.serviceYears) : 0;
      spPreTransition = spTotal * preRatio;
      spPostTransition = spTotal - spPreTransition;
    }
  }

  const totalPayout = pilnSigned + alPayout + spTotal;

  return {
    config: cfg,
    grossWages: round2(grossWages),
    netWages: round2(netWages),
    netDays,
    adw: round2(adw),
    amw: round2(amw),
    pilnMagnitude: round2(pilnMagnitude),
    pilnSigned: round2(pilnSigned),
    alPayout: round2(alPayout),
    proRataAlWarning,
    sevenThirteenUplift: round2(sevenThirteenUplift),
    spEligible,
    spMonthlyUsed: round2(spMonthlyUsed),
    spTotal: round2(spTotal),
    spPreTransition: round2(spPreTransition),
    spPostTransition: round2(spPostTransition),
    totalPayout: round2(totalPayout)
  };
}

// Statutory Annual Leave entitlement table (Employment Ordinance s.41AA)
function statutoryAnnualLeaveDays(completedYears) {
  const y = Math.floor(clamp(completedYears, 0, 100, 0));
  if (y < 1) return 0;
  if (y <= 2) return 7;
  return Math.min(14, 7 + (y - 2));
}

if (typeof module !== 'undefined') {
  module.exports = {
    STATUTORY_SP_MONTHLY_CAP,
    STATUTORY_SP_TOTAL_CAP,
    STATUTORY_SP_RATE,
    PRO_RATA_AL_MIN_DAYS,
    normalizeConfig,
    calculateFinalPay,
    statutoryAnnualLeaveDays
  };
}
