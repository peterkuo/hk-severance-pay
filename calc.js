'use strict';

// Single-source-of-truth adapter for Hong Kong Employment Ordinance (Cap. 57) 713 ADW/AMW,
// Payment in Lieu of Notice, Untaken Annual Leave, and Severance / LSP (1 May 2025 MPF offsetting split),
// delegating 100% of statutory arithmetic & denominator guards to calculator-kit + descriptor.
const HKCalc = (() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);
const DESCRIPTOR = isNodeCjs
  ? require('./calc-descriptor.js')
  : (typeof CalculatorDescriptor !== 'undefined' ? CalculatorDescriptor : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const HK_PARAMS = DESCRIPTOR.params.hk2026;

const STATUTORY_SP_MONTHLY_CAP = Number(HK_PARAMS.spMonthlyCapHkd);
const STATUTORY_SP_TOTAL_CAP = Number(HK_PARAMS.spTotalCapCents) / 100;
const STATUTORY_SP_RATE = 2 / 3;

const LAW_META = Object.freeze({
  region: DESCRIPTOR.LAW_META.region,
  taxYear: DESCRIPTOR.LAW_META.taxYear,
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  reviewDue: DESCRIPTOR.LAW_META.reviewDue,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

function isLawReviewDue(now = new Date()) {
  return CK.checkLawReviewDue(DESCRIPTOR.LAW_META, now).due;
}

function clamp(n, min, max, fallback) {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function formatTenthsCanonical(n) {
  const scaled = Math.round(Number(n) * 10);
  if (scaled % 10 === 0) return String(scaled / 10);
  const neg = scaled < 0 ? '-' : '';
  const abs = Math.abs(scaled);
  return `${neg}${Math.floor(abs / 10)}.${abs % 10}`;
}

// Strict text parser preserving raw invalid drafts without whitespace trimming or separator stripping (HK P0-002).
function parseAmount(value, tenths) {
  if (typeof value !== 'string') return Number.isFinite(value) ? value : '';
  const syntax = tenths ? /^[0-9]+(?:[.,][0-9])?$/ : /^[0-9]+$/;
  if (!syntax.test(value)) return value;
  const n = Number(value.replace(',', '.'));
  return n <= Number.MAX_SAFE_INTEGER ? n : value;
}

function parseInputStrict(raw, { tenths = false, min = 0, max = Number.MAX_SAFE_INTEGER, allowEmpty = false } = {}) {
  if (allowEmpty && (raw === '' || raw === null || raw === undefined)) {
    return { ok: true, value: '' };
  }
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < min || raw > max) return { ok: false, value: null };
    const validScale = tenths ? /^\d+(?:\.\d)?$/.test(String(raw)) : Number.isInteger(raw);
    return validScale ? { ok: true, value: raw } : { ok: false, value: null };
  }
  if (typeof raw !== 'string') return { ok: false, value: null };
  const syntax = tenths ? /^[0-9]+(?:[.,][0-9])?$/ : /^[0-9]+$/;
  if (!syntax.test(raw)) return { ok: false, value: null };
  const n = Number(raw.replace(',', '.'));
  if (!Number.isFinite(n) || n < min || n > max) return { ok: false, value: null };
  return { ok: true, value: n };
}

function normalizeConfig(raw = {}) {
  const cfg = {
    schemaVersion: 1,
    periodMode: '365',
    periodDays: 180,
    customPeriodDays: 180,
    baseMonthly: 22000,
    variablePay: 36000,
    customTotalWages: 150000,
    disregardedDays: 0,
    disregardedPay: 0,
    noticeMode: 'receive',
    noticeUnit: 'months',
    noticeLength: 1,
    alDays: 5,
    includeSeverance: false,
    serviceYears: 3,
    preTransitionYears: 0,
    preMonthly: ''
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

function isValidStepScale(num, scale) {
  if (typeof num !== 'number' || !Number.isFinite(num)) return false;
  if (scale === 1) return Number.isInteger(num);
  if (scale === 10) {
    // Exact tenths check immune to IEEE-754 float drift like `2.3 * 10 === 22.999999999999996`!
    return /^-?\d+(?:\.\d)?$/.test(String(num));
  }
  return Number.isInteger(num * scale);
}

function invalidField(c, gross) {
  const ranges = c.periodMode === 'custom'
    ? [['periodDays', 366, 1, 1], ['customTotalWages', 20000000]]
    : [['baseMonthly', 2000000], ['variablePay', 20000000]];
  ranges.push(['disregardedDays', c.periodDays - 1], ['disregardedPay', c.disregardedDays ? gross : 0]);
  if (c.noticeMode !== 'none') {
    ranges.push(c.noticeUnit === 'days' ? ['noticeLength', 365] : ['noticeLength', 12, 10]);
  }
  ranges.push(['alDays', 120, 10]);
  if (c.includeSeverance) {
    ranges.push(['serviceYears', 60, 10], ['preTransitionYears', c.serviceYears, 10]);
    if (c.serviceYears >= 2 && c.preTransitionYears > 0) {
      ranges.push(['preMonthly', 2000000, 1, 1]);
    }
  }
  for (const [key, max, scale = 1, min = 0] of ranges) {
    if (!Number.isFinite(c[key]) || c[key] < min || c[key] > max || !isValidStepScale(c[key], scale)) {
      return key;
    }
  }
  return null;
}

function evaluateStrictRaw(raw = {}, options = {}) {
  const cfg = normalizeConfig(raw);
  const grossWages = cfg.periodMode === 'custom'
    ? cfg.customTotalWages
    : cfg.baseMonthly * 12 + cfg.variablePay;

  const error = invalidField(cfg, grossWages);
  if (error) return { ok: false, config: cfg, error };

  const now = options.now instanceof Date ? options.now : new Date();
  const hasExplicitDateOrClock = raw?.evaluationDate !== undefined || options.evaluationDate !== undefined || options.now !== undefined;
  const dateCtx = CK.resolveUiEvaluationDate(
    DESCRIPTOR,
    raw?.evaluationDate ?? options.evaluationDate ?? (hasExplicitDateOrClock ? undefined : DESCRIPTOR.LAW_META.effectiveFrom),
    now
  );
  if (dateCtx.status === 'notApplicable') {
    return {
      ok: false,
      config: cfg,
      error: 'evaluationDate',
      dateCtx,
      evalRes: {
        status: 'notApplicable',
        actionsAllowed: false,
        reason: dateCtx.reason,
        errorField: 'evaluationDate',
        snapshot: null
      }
    };
  }

  const evalRes = kitEngine.evaluate({
    periodMode: cfg.periodMode,
    periodDays: cfg.periodMode === 'custom' ? String(cfg.periodDays) : '180',
    baseMonthly: cfg.periodMode === 'custom' ? '22000' : String(cfg.baseMonthly),
    variablePay: cfg.periodMode === 'custom' ? '36000' : String(cfg.variablePay),
    customTotalWages: cfg.periodMode === 'custom' ? String(cfg.customTotalWages) : '150000',
    disregardedDays: String(cfg.disregardedDays),
    disregardedPay: String(cfg.disregardedPay),
    noticeMode: cfg.noticeMode,
    noticeUnit: cfg.noticeUnit,
    noticeLength: cfg.noticeMode === 'none' ? '0' : formatTenthsCanonical(cfg.noticeLength),
    alDays: formatTenthsCanonical(cfg.alDays),
    includeSeverance: cfg.includeSeverance,
    serviceYears: cfg.includeSeverance ? formatTenthsCanonical(cfg.serviceYears) : '0',
    preTransitionYears: cfg.includeSeverance ? formatTenthsCanonical(cfg.preTransitionYears) : '0',
    preMonthly: (cfg.includeSeverance && cfg.serviceYears >= 2 && cfg.preTransitionYears > 0)
      ? String(cfg.preMonthly)
      : '0'
  }, {
    evaluationDate: dateCtx.evaluationDate,
    now
  });

  if (!evalRes.actionsAllowed || !evalRes.snapshot) {
    return {
      ok: false,
      config: cfg,
      error: evalRes.errorField || 'disregardedDays',
      dateCtx,
      evalRes
    };
  }

  return { ok: true, config: cfg, dateCtx, evalRes };
}

function isValidCrossFieldConfig(raw = {}) {
  const cfg = normalizeConfig(raw);
  const grossWages = cfg.periodMode === 'custom'
    ? cfg.customTotalWages
    : cfg.baseMonthly * 12 + cfg.variablePay;
  return invalidField(cfg, grossWages) === null;
}

function projectFinalPayFromStrict(strict) {
  if (!strict.ok) {
    if (strict.evalRes && strict.evalRes.status === 'notApplicable') {
      return {
        config: strict.config,
        error: strict.error,
        status: 'notApplicable',
        reason: strict.evalRes.reason
      };
    }
    return { config: strict.config, error: strict.error };
  }

  const o = strict.evalRes.snapshot.outputs;
  const toNum = v => CK.toSafeIntegerOrThrow(v);

  return {
    config: strict.config,
    grossWages: toNum(o.grossWagesHkd),
    netWages: toNum(o.netWagesHkd),
    netDays: toNum(o.netDays),
    adw: toNum(o.adwCents) / 100,
    amw: toNum(o.amwCents) / 100,
    pilnMagnitude: toNum(o.pilnMagnitudeCents) / 100,
    pilnSigned: toNum(o.pilnSignedCents) / 100,
    alPayout: toNum(o.alPayoutCents) / 100,
    proRataAlWarning: Boolean(o.proRataAlWarning),
    sevenThirteenUplift: toNum(o.sevenThirteenUpliftCents) / 100,
    spEligible: Boolean(o.spEligible),
    spMonthlyUsed: toNum(o.spMonthlyUsedCents) / 100,
    spTotal: toNum(o.spTotalCents) / 100,
    spPreTransition: toNum(o.spPreTransitionCents) / 100,
    spPostTransition: toNum(o.spPostTransitionCents) / 100,
    totalPayout: toNum(o.totalPayoutCents) / 100
  };
}

function calculateFinalPay(raw = {}, options = {}) {
  return projectFinalPayFromStrict(evaluateStrictRaw(raw, options));
}

// Statutory Annual Leave entitlement table (Employment Ordinance s.41AA)
function statutoryAnnualLeaveDays(completedYears) {
  const y = Math.floor(clamp(completedYears, 0, 100, 0));
  if (y < 1) return 0;
  if (y <= 2) return 7;
  return Math.min(14, 7 + (y - 2));
}

return Object.freeze({
  STATUTORY_SP_MONTHLY_CAP,
  STATUTORY_SP_TOTAL_CAP,
  STATUTORY_SP_RATE,
  LAW_META,
  isLawReviewDue,
  parseInputStrict,
  normalizeConfig,
  isValidCrossFieldConfig,
  evaluateStrictRaw,
  projectFinalPayFromStrict,
  calculateFinalPay,
  statutoryAnnualLeaveDays
});
})();

if (typeof module !== 'undefined') {
  module.exports = HKCalc;
}
