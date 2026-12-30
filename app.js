'use strict';

(() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const hkCalcMod = isNodeCjs
  ? require('./calc.js')
  : (typeof HKCalc !== 'undefined' ? HKCalc : null);

if (!hkCalcMod) {
  throw new Error('HKCalc (calc.js) must be loaded before app.js');
}

const {
  LAW_META,
  isLawReviewDue,
  parseInputStrict,
  isValidCrossFieldConfig,
  evaluateStrictRaw,
  projectFinalPayFromStrict,
  calculateFinalPay
} = hkCalcMod;

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);

  function normalizeHkState(raw) {
    const periodMode = ['365', '366', 'custom'].includes(raw.periodMode) ? raw.periodMode : '365';
    const customPeriodDays = Number.isInteger(raw.customPeriodDays) ? raw.customPeriodDays : (Number.isInteger(raw.periodDays) && raw.periodMode === 'custom' ? raw.periodDays : 180);
    const periodDays = periodMode === 'custom' ? customPeriodDays : Number(periodMode);
    const noticeMode = ['receive', 'none', 'pay'].includes(raw.noticeMode) ? raw.noticeMode : 'receive';
    const noticeUnit = raw.noticeUnit === 'days' ? 'days' : 'months';
    return {
      periodMode,
      periodDays,
      customPeriodDays,
      baseMonthly: Number.isInteger(raw.baseMonthly) ? raw.baseMonthly : 22000,
      variablePay: Number.isInteger(raw.variablePay) ? raw.variablePay : 36000,
      customTotalWages: Number.isInteger(raw.customTotalWages) ? raw.customTotalWages : 150000,
      disregardedDays: Number.isInteger(raw.disregardedDays) ? raw.disregardedDays : 0,
      disregardedPay: Number.isInteger(raw.disregardedPay) ? raw.disregardedPay : 0,
      noticeMode,
      noticeUnit,
      noticeLength: typeof raw.noticeLength === 'number' && Number.isFinite(raw.noticeLength) ? raw.noticeLength : 1,
      alDays: typeof raw.alDays === 'number' && Number.isFinite(raw.alDays) ? raw.alDays : 5,
      includeSeverance: Boolean(raw.includeSeverance),
      serviceYears: typeof raw.serviceYears === 'number' && Number.isFinite(raw.serviceYears) ? raw.serviceYears : 3,
      preTransitionYears: typeof raw.preTransitionYears === 'number' && Number.isFinite(raw.preTransitionYears) ? raw.preTransitionYears : 1,
      preMonthly: raw.preMonthly === '' || Number.isInteger(raw.preMonthly) ? raw.preMonthly : ''
    };
  }

  const stateSchema = CalculatorKit.createStrictStateSchema({
    periodMode: { type: 'enum', options: ['365', '366', 'custom'], default: '365' },
    periodDays: { type: 'int', min: 1, max: 366, default: 365, v2String: false },
    customPeriodDays: { type: 'int', min: 1, max: 366, default: 180, v2String: false, optionalInV1: true },
    baseMonthly: { type: 'int', min: 0, max: 2000000, default: 22000, v2String: true },
    variablePay: { type: 'int', min: 0, max: 20000000, default: 36000, v2String: true },
    customTotalWages: { type: 'int', min: 0, max: 20000000, default: 150000, v2String: true },
    disregardedDays: { type: 'int', min: 0, max: 366, default: 0, v2String: false },
    disregardedPay: { type: 'int', min: 0, max: 20000000, default: 0, v2String: true },
    noticeMode: { type: 'enum', options: ['receive', 'none', 'pay'], default: 'receive' },
    noticeUnit: { type: 'enum', options: ['months', 'days'], default: 'months' },
    noticeLength: { type: 'tenths', min: 0, max: 365, default: 1 },
    alDays: { type: 'tenths', min: 0, max: 120, default: 5 },
    includeSeverance: { type: 'boolean', default: false },
    serviceYears: { type: 'tenths', min: 0, max: 60, default: 3 },
    preTransitionYears: { type: 'tenths', min: 0, max: 60, default: 1 },
    preMonthly: { type: 'optionalInt', min: 1, max: 2000000, default: '', optionalInV1: true }
  }, {
    normalizeState: normalizeHkState,
    crossCheck: isValidCrossFieldConfig
  });

  const fmtMoney = (n, decimals = 2) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const fmtHKD = (n, decimals = 2) => (n < -0.005 ? '−HK$' : 'HK$') + fmtMoney(n, decimals);
  const fmtSignedHKD = (n, decimals = 2) => (Math.abs(n) < 0.005 ? 'HK$0.00' : (n > 0 ? '+HK$' : '−HK$') + fmtMoney(n, decimals));
  const payer = (t, total) => (total < 0 ? t.employee : (total > 0 ? t.employer : t.even));

  CalculatorKit.mountCalculatorWorkbench({
    appId: 'hk-severance-pay',
    release: typeof RELEASE === 'string' ? RELEASE : '',
    messages,
    matchLanguage,
    detectLanguage,
    stateSchema,
    normalizeState: normalizeHkState,
    isLawReviewDue,
    ids: {
      lawBanner: 'expiry'
    },
    inputs: [
      {
        id: 'baseMonthly', field: 'baseMonthly',
        parse: raw => parseInputStrict(raw, { tenths: false, min: 0, max: 2000000 }),
        stepDownId: 'baseDown', stepUpId: 'baseUp', stepDelta: 1000, stepMin: 0, stepMax: 2000000
      },
      {
        id: 'variablePay', field: 'variablePay',
        parse: raw => parseInputStrict(raw, { tenths: false, min: 0, max: 20000000 }),
        stepDownId: 'varDown', stepUpId: 'varUp', stepDelta: 2000, stepMin: 0, stepMax: 20000000
      },
      {
        id: 'customDays', field: 'customPeriodDays',
        parse: raw => parseInputStrict(raw, { tenths: false, min: 1, max: 366 }),
        stepDownId: 'customDaysDown', stepUpId: 'customDaysUp', stepDelta: 15, stepMin: 1, stepMax: 366
      },
      {
        id: 'customTotalWages', field: 'customTotalWages',
        parse: raw => parseInputStrict(raw, { tenths: false, min: 0, max: 20000000 }),
        stepDownId: 'customWagesDown', stepUpId: 'customWagesUp', stepDelta: 2000, stepMin: 0, stepMax: 20000000
      },
      {
        id: 'disregardedDays', field: 'disregardedDays',
        parse: raw => parseInputStrict(raw, { tenths: false, min: 0, max: 366 }),
        stepDownId: 'disDaysDown', stepUpId: 'disDaysUp', stepDelta: 1, stepMin: 0, stepMax: st => Math.max(0, st.periodDays - 1)
      },
      {
        id: 'disregardedPay', field: 'disregardedPay',
        parse: raw => parseInputStrict(raw, { tenths: false, min: 0, max: 20000000 }),
        stepDownId: 'disPayDown', stepUpId: 'disPayUp', stepDelta: 500, stepMin: 0, stepMax: 20000000
      },
      {
        id: 'noticeLength', field: 'noticeLength',
        parse: (raw, { state }) => parseInputStrict(raw, {
          tenths: state.noticeUnit !== 'days',
          min: 0,
          max: state.noticeUnit === 'days' ? 365 : 12
        }),
        stepDownId: 'noticeDown', stepUpId: 'noticeUp',
        stepDelta: st => (st.noticeUnit === 'months' ? 0.5 : 1),
        stepMin: 0,
        stepMax: st => (st.noticeUnit === 'months' ? 12 : 365),
        stepPrecision: 1
      },
      {
        id: 'alDays', field: 'alDays',
        parse: raw => parseInputStrict(raw, { tenths: true, min: 0, max: 120 }),
        stepDownId: 'alDown', stepUpId: 'alUp', stepDelta: 0.5, stepMin: 0, stepMax: 120, stepPrecision: 1
      },
      {
        id: 'serviceYears', field: 'serviceYears',
        parse: raw => parseInputStrict(raw, { tenths: true, min: 0, max: 60 }),
        stepDownId: 'yearsDown', stepUpId: 'yearsUp', stepDelta: 0.5, stepMin: 0, stepMax: 60, stepPrecision: 1
      },
      {
        id: 'preTransitionYears', field: 'preTransitionYears',
        parse: raw => parseInputStrict(raw, { tenths: true, min: 0, max: 60 }),
        stepDownId: 'preYearsDown', stepUpId: 'preYearsUp', stepDelta: 0.5, stepMin: 0, stepMax: st => st.serviceYears, stepPrecision: 1
      },
      {
        id: 'preMonthly', field: 'preMonthly',
        parse: raw => parseInputStrict(raw, { tenths: false, min: 1, max: 2000000, allowEmpty: true })
      }
    ],
    segmented: [
      {
        selector: '[data-period]',
        datasetKey: 'period',
        field: 'periodMode',
        onSelectPatch: (mode, st) => ({
          periodMode: mode,
          periodDays: mode === 'custom' ? st.customPeriodDays : Number(mode)
        })
      },
      {
        selector: '[data-notice-mode]',
        datasetKey: 'noticeMode',
        field: 'noticeMode'
      },
      {
        selector: '[data-notice-unit]',
        datasetKey: 'noticeUnit',
        field: 'noticeUnit',
        clearDraftsOnSelect: ['noticeLength'],
        onSelectPatch: (unit, st) => ({
          noticeUnit: unit,
          noticeLength: unit === st.noticeUnit ? st.noticeLength : (unit === 'months' ? 1 : 7)
        })
      },
      {
        selector: '[data-sp-mode]',
        datasetKey: 'spMode',
        field: 'includeSeverance',
        parseValue: v => v === 'on'
      }
    ],
    renderView({ state, drafts, t }) {
      const custom = state.periodMode === 'custom';
      el('standardWageGrid').hidden = custom;
      el('customWageGrid').hidden = !custom;
      el('spGrid').hidden = !state.includeSeverance;
      el('preField').hidden = !(state.serviceYears >= 2 && state.preTransitionYears > 0);
      el('heroSpCell').hidden = !state.includeSeverance;

      el('noticeLength').dataset.step = state.noticeUnit === 'months' ? '0.1' : '1';
      el('noticeLength').dataset.max = state.noticeUnit === 'months' ? '12' : '365';
      el('disregardedDays').dataset.max = String(Math.max(0, state.periodDays - 1));
      el('preTransitionYears').dataset.max = String(state.serviceYears);
      el('disregardedPay').dataset.max = String(state.disregardedDays ? (custom
        ? state.customTotalWages : state.baseMonthly * 12 + Number(state.variablePay)) : 0);

      const noticeStep = state.noticeUnit === 'months' ? '0.5' : '1';
      for (const [id, prefix] of [['noticeDown', '−'], ['noticeUp', '+']]) {
        el(id).textContent = prefix + noticeStep;
        el(id).setAttribute('aria-label', prefix + noticeStep);
      }
      el('noticeLength').disabled = state.noticeMode === 'none';
      el('noticeDown').disabled = state.noticeMode === 'none';
      el('noticeUp').disabled = state.noticeMode === 'none';

      // Build effective candidate combining validated state + any active raw drafts so active error reporting matches legacy field priority!
      const candidate = {
        ...state,
        periodDays: custom ? (Object.hasOwn(drafts, 'customPeriodDays') ? drafts.customPeriodDays : state.customPeriodDays) : state.periodDays
      };
      for (const [k, raw] of Object.entries(drafts)) {
        if (k === 'customPeriodDays') continue;
        candidate[k] = raw === '__BAD_INPUT__' ? '' : raw;
      }

      const strict = evaluateStrictRaw(candidate);
      const res = projectFinalPayFromStrict(strict);
      const pill = el('statusPill');
      const banner = el('trapBanner');
      const domErrorId = res.error === 'periodDays' ? 'customDays' : res.error;
      const bad = res.error && el(domErrorId);

      const previous = document.querySelector('input[aria-invalid]');
      if (previous) {
        previous.removeAttribute('aria-invalid');
        previous.removeAttribute('aria-describedby');
      }
      const existingErr = el('fieldError');

      if (res.error || !strict.ok) {
        const errorNode = existingErr || document.createElement('small');
        const rawDraftVal = res.config[res.error];
        const message = bad
          ? ((typeof rawDraftVal === 'string' && rawDraftVal)
              ? (bad.dataset.step === '0.1' ? t.decimalFormat : t.wholeFormat)
              : (t[res.error] || t.invalid)
                  .replace('{max}', bad.dataset.max || '')
                  .replace('{min}', bad.dataset.min || '0')
                  .replace('{step}', bad.dataset.step || '1'))
          : (t.dateNotApplicableHint || t.paused);
        if (bad) {
          errorNode.id = 'fieldError';
          errorNode.className = 'field-error';
          errorNode.setAttribute('role', 'alert');
          errorNode.textContent = message;
          bad.closest('.field').append(errorNode);
          bad.setAttribute('aria-invalid', 'true');
          bad.setAttribute('aria-describedby', errorNode.id);
        } else if (existingErr) {
          existingErr.remove();
        }
        for (const id of ['totalPayoutValue', 'adwInline', 'heroAdw', 'heroPiln', 'heroAl', 'heroSp',
          'grossEquiv', 'spNote', 'bdNetWages', 'bdNetDays', 'bdAdw', 'bdAmw', 'leaveValue', 'effective']) {
          el(id).textContent = '—';
        }
        pill.dataset.status = banner.dataset.tone = 'warn';
        pill.textContent = t.paused;
        banner.textContent = message;
        return { actionsAllowed: false, snapshot: null };
      }

      if (existingErr) existingErr.remove();
      const snap = strict.evalRes.snapshot;
      const traceBadge = el('traceRuleVal');
      if (traceBadge && snap) {
        traceBadge.textContent = snap.ruleSetId + ' · ' + snap.evaluationDate;
      }

      el('totalPayoutValue').textContent = fmtHKD(res.totalPayout);
      el('adwInline').textContent = t.adwInline.replace('{adw}', fmtMoney(res.adw)).replace('{amw}', fmtMoney(res.amw));
      el('heroAdw').textContent = fmtHKD(res.adw);
      el('heroPiln').textContent = fmtSignedHKD(res.pilnSigned);
      el('heroAl').textContent = el('leaveValue').textContent = fmtHKD(res.alPayout);
      el('heroSp').textContent = fmtHKD(res.spTotal);
      el('effective').textContent = t.daysLeft.replace('{days}', res.netDays);
      el('grossEquiv').textContent = t.grossEquiv.replace('{total}', fmtMoney(res.grossWages, 0));
      pill.textContent = payer(t, res.totalPayout);
      pill.dataset.status = res.totalPayout < 0 ? 'negative' : 'uplift';

      const diff = res.sevenThirteenUplift;
      banner.dataset.tone = res.proRataAlWarning || res.netDays === 1 ? 'warn' : (diff > 0 ? 'uplift' : 'neutral');
      banner.textContent = res.netDays === 1
        ? t.singleDay
        : (res.proRataAlWarning
            ? t.trapShortAl
            : (custom
                ? t.trapCustom.replace('{days}', res.netDays)
                : (diff < 0 ? t.less : (diff > 0 ? t.trapUplift : t.trapBaseMatch)).replace('{diff}', fmtMoney(diff))));

      el('spNote').textContent = res.spEligible
        ? t.spSplitNote.replace('{post}', fmtMoney(res.spPostTransition)).replace('{pre}', fmtMoney(res.spPreTransition))
        : t.spIneligible;

      el('bdNetWages').textContent = fmtHKD(res.netWages, 0);
      el('bdNetDays').textContent = res.netDays + ' d';
      el('bdAdw').textContent = fmtHKD(res.adw, 2);
      el('bdAmw').textContent = fmtHKD(res.amw, 2);

      return { ...res, actionsAllowed: true, snapshot: snap };
    },
    buildSharePayload({ evalResult: res, state, t }) {
      const pilnStr = state.noticeMode === 'none' ? 'HK$0.00' : fmtSignedHKD(res.pilnSigned, 2);
      const spLine = state.includeSeverance ? `\n${t.heroSpLabel}: HK$${fmtMoney(res.spTotal, 2)}` : '';
      const text = t.summaryTemplate
        .replace('{netWages}', fmtMoney(res.netWages, 0))
        .replace('{netDays}', String(res.netDays))
        .replace('{adw}', fmtMoney(res.adw, 2))
        .replace('{amw}', fmtMoney(res.amw, 2))
        .replace('{piln}', pilnStr)
        .replace('{alDays}', String(state.alDays))
        .replace('{alPay}', fmtMoney(res.alPayout, 2))
        .replace('{spLine}', spLine)
        .replace('{total}', fmtHKD(res.totalPayout))
        .replace('{payer}', payer(t, res.totalPayout)) + '\n' + t.disclaimerShort;
      return { text, copyText: text, copiedMessage: t.copied };
    },
    buildCsvRows({ evalResult: res, state, t }) {
      const rows = [
        [{ kind: 'text', value: t.csvColItem }, { kind: 'text', value: t.csvColValue }, { kind: 'text', value: t.csvColUnit }],
        [{ kind: 'text', value: t.bdNetWages }, { kind: 'validated-number', minor: BigInt(res.netWages), digits: 0 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.bdNetDays }, { kind: 'validated-number', minor: BigInt(res.netDays), digits: 0 }, { kind: 'text', value: 'days' }],
        [{ kind: 'text', value: t.bdAdw }, { kind: 'validated-number', minor: BigInt(Math.round(res.adw * 100)), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.bdAmw }, { kind: 'validated-number', minor: BigInt(Math.round(res.amw * 100)), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.heroPilnLabel }, { kind: 'validated-number', minor: BigInt(Math.round(res.pilnSigned * 100)), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.heroAlLabel }, { kind: 'validated-number', minor: BigInt(Math.round(res.alPayout * 100)), digits: 2 }, { kind: 'text', value: 'HKD' }]
      ];
      if (state.includeSeverance) {
        rows.push([{ kind: 'text', value: `${t.heroSpLabel} (Pre-2025-05-01)` }, { kind: 'validated-number', minor: BigInt(Math.round(res.spPreTransition * 100)), digits: 2 }, { kind: 'text', value: 'HKD' }]);
        rows.push([{ kind: 'text', value: `${t.heroSpLabel} (Post-2025-05-01)` }, { kind: 'validated-number', minor: BigInt(Math.round(res.spPostTransition * 100)), digits: 2 }, { kind: 'text', value: 'HKD' }]);
        rows.push([{ kind: 'text', value: t.heroSpLabel }, { kind: 'validated-number', minor: BigInt(Math.round(res.spTotal * 100)), digits: 2 }, { kind: 'text', value: 'HKD' }]);
      }
      rows.push([{ kind: 'text', value: t.heroLabel }, { kind: 'validated-number', minor: BigInt(Math.round(res.totalPayout * 100)), digits: 2 }, { kind: 'text', value: 'HKD' }]);
      return rows;
    }
  });
}

if (typeof module !== 'undefined') {
  module.exports = hkCalcMod;
}
})();
