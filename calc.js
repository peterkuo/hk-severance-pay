'use strict';

// Hong Kong Employment Ordinance (Cap. 57) — 713 ADW, Payment in Lieu of Notice,
// Untaken Annual Leave Payout, and Optional Statutory Severance / Long Service Payment.
// Reference constants: 2025–2026 HK Labour Department guidelines & MPF Offsetting Abolition (1 May 2025).

const STATUTORY_SP_MONTHLY_CAP = 22500;
const STATUTORY_SP_TOTAL_CAP = 390000;
const STATUTORY_SP_RATE = 2 / 3;
const LAW_META = Object.freeze({
  region: 'HK', taxYear: 2026, effectiveFrom: '2025-05-01', reviewDue: '2026-12-31',
  authority: 'Hong Kong Labour Department',
  officialUrl: 'https://www.labour.gov.hk/tc/labour/avgMonthSalaryCalculator.htm'
});

function clamp(n, min, max, fallback) {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

// Prices are entered in whole HKD. Round each payable item once, to cents,
// using half-up on the magnitude. This is an estimate, not a statutory rounding rule.
function cents(numerator, denominator) {
  return Math.floor((numerator * 100 + denominator / 2) / denominator);
}

// Read the complete text before conversion. A number input may silently turn 1,5 into 15.
function parseAmount(value, tenths) {
  if (typeof value !== 'string') return Number.isFinite(value) ? value : '';
  const syntax = tenths ? /^[0-9]+(?:[.,][0-9])?$/ : /^[0-9]+$/;
  if (!syntax.test(value)) return value;
  const n = Number(value.replace(',', '.'));
  return n <= Number.MAX_SAFE_INTEGER ? n : value;
}

function normalizeConfig(raw = {}) {
  const cfg = {
    schemaVersion: 1, periodMode: '365', periodDays: 180, customPeriodDays: 180,
    baseMonthly: 22000, variablePay: 36000, customTotalWages: 150000,
    disregardedDays: 0, disregardedPay: 0, noticeMode: 'receive',
    noticeUnit: 'months', noticeLength: 1, alDays: 5,
    includeSeverance: false, serviceYears: 3, preTransitionYears: 0, preMonthly: ''
  };
  for (const key of Object.keys(cfg)) {
    if (typeof cfg[key] !== 'number' && key !== 'preMonthly') continue;
    if (key === 'schemaVersion' || raw[key] === undefined) continue;
    const tenths = ['alDays', 'serviceYears', 'preTransitionYears'].includes(key) ||
      (key === 'noticeLength' && raw.noticeUnit !== 'days');
    cfg[key] = parseAmount(raw[key], tenths);
  }
  if (['365', '366', 'custom'].includes(raw.periodMode)) cfg.periodMode = raw.periodMode;
  if (cfg.periodMode === 'custom') cfg.customPeriodDays = cfg.periodDays;
  else cfg.periodDays = Number(cfg.periodMode);
  if (['receive', 'none', 'pay'].includes(raw.noticeMode)) cfg.noticeMode = raw.noticeMode;
  if (raw.noticeUnit === 'days') cfg.noticeUnit = 'days';
  cfg.includeSeverance = raw.includeSeverance === true;
  return cfg;
}

function invalidField(c, gross) {
  const ranges = c.periodMode === 'custom'
    ? [['periodDays', 366, 1, 1], ['customTotalWages', 20000000]]
    : [['baseMonthly', 2000000], ['variablePay', 20000000]];
  ranges.push(['disregardedDays', c.periodDays - 1], ['disregardedPay', c.disregardedDays ? gross : 0]);
  if (c.noticeMode !== 'none') ranges.push(c.noticeUnit === 'days'
    ? ['noticeLength', 365] : ['noticeLength', 12, 10]);
  ranges.push(['alDays', 120, 10]);
  if (c.includeSeverance) {
    ranges.push(['serviceYears', 60, 10], ['preTransitionYears', c.serviceYears, 10]);
    if (c.serviceYears >= 2 && c.preTransitionYears > 0) ranges.push(['preMonthly', 2000000, 1, 1]);
  }
  for (const [key, max, scale = 1, min = 0] of ranges) {
    if (!Number.isFinite(c[key]) || c[key] < min || c[key] > max || !Number.isInteger(c[key] * scale)) return key;
  }
  return null;
}

function calculateFinalPay(raw = {}) {
  const cfg = normalizeConfig(raw);
  const grossWages = cfg.periodMode === 'custom'
    ? cfg.customTotalWages
    : cfg.baseMonthly * 12 + cfg.variablePay;

  const error = invalidField(cfg, grossWages);
  if (error) return { config: cfg, error };

  const netWages = grossWages - cfg.disregardedPay;
  const netDays = cfg.periodDays - cfg.disregardedDays;
  const refYearDays = cfg.periodMode === '366' ? 366 : 365;
  // Monthly equivalent for shorter or adjusted periods is an estimate.
  const monthlyNumerator = netWages * refYearDays;
  const monthlyDenominator = netDays * 12;
  const sign = cfg.noticeMode === 'receive' ? 1 : cfg.noticeMode === 'pay' ? -1 : 0;
  const months = cfg.noticeUnit === 'months';
  const length = months ? Math.round(cfg.noticeLength * 10) : cfg.noticeLength;
  const leave = Math.round(cfg.alDays * 10);
  const piln = sign * (months ? cents(monthlyNumerator * length, monthlyDenominator * 10)
    : cents(netWages * length, netDays));
  const annual = cents(netWages * leave, netDays * 10);
  const baseAnnual = cfg.baseMonthly * 12;
  const baseline = sign * (months ? cents(cfg.baseMonthly * length, 10)
    : cents(baseAnnual * length, cfg.periodDays)) + cents(baseAnnual * leave, cfg.periodDays * 10);

  // Monthly-rated employees electing the average wage for the post-transition part.
  // The statutory cap consumes post-transition accrual first.
  const spEligible = cfg.includeSeverance && cfg.serviceYears >= 2;
  const cap = STATUTORY_SP_TOTAL_CAP * 100;
  const wage = Math.min(monthlyNumerator, STATUTORY_SP_MONTHLY_CAP * monthlyDenominator);
  const preYears = Math.round(cfg.preTransitionYears * 10);
  const postYears = Math.round(cfg.serviceYears * 10) - preYears;
  const pre = spEligible && preYears > 0 ? Math.min(cap,
    cents(Math.min(cfg.preMonthly, STATUTORY_SP_MONTHLY_CAP) * preYears, 15)) : 0;
  const post = spEligible ? Math.min(cap - pre, cents(wage * postYears, 15 * monthlyDenominator)) : 0;
  return {
    config: cfg, grossWages, netWages, netDays,
    adw: cents(netWages, netDays) / 100,
    amw: cents(monthlyNumerator, monthlyDenominator) / 100,
    pilnMagnitude: Math.abs(piln) / 100, pilnSigned: piln / 100, alPayout: annual / 100,
    proRataAlWarning: cfg.periodMode === 'custom' && cfg.periodDays <= 92,
    sevenThirteenUplift: cfg.periodMode === 'custom' ? 0 : (piln + annual - baseline) / 100,
    spEligible, spMonthlyUsed: spEligible ? cents(wage, monthlyDenominator) / 100 : 0,
    spTotal: (pre + post) / 100, spPreTransition: pre / 100, spPostTransition: post / 100,
    totalPayout: (piln + annual + pre + post) / 100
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
    LAW_META,
    normalizeConfig,
    calculateFinalPay,
    statutoryAnnualLeaveDays
  };
}
