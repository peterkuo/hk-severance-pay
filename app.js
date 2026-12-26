'use strict';

const el = id => document.getElementById(id);
const storageKey = 'hk-severance-pay.language';
const stateKey = 'hk-severance-pay.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  periodMode: '365',
  periodDays: 180,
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
  preTransitionYears: 1
});

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private browsing restrictions cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function fmtMoney(n, decimals = 2) {
  return Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function fmtHKD(n, decimals = 2) {
  const prefix = n < -0.005 ? '−HK$' : 'HK$';
  return prefix + fmtMoney(n, decimals);
}

function fmtSignedHKD(n, decimals = 2) {
  if (Math.abs(n) < 0.005) return 'HK$0.00';
  return (n > 0 ? '+HK$' : '−HK$') + fmtMoney(n, decimals);
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'hk-severance-pay', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const res = calculateFinalPay(state);
  state = res.config;

  // Hero output
  el('totalPayoutValue').textContent = fmtHKD(res.totalPayout, 2);
  el('adwInline').textContent = t.adwInline
    .replace('{adw}', fmtMoney(res.adw, 2))
    .replace('{amw}', fmtMoney(res.amw, 2));

  el('heroAdw').textContent = fmtHKD(res.adw, 2);
  el('heroPiln').textContent = state.noticeMode === 'none'
    ? 'HK$0.00'
    : fmtSignedHKD(res.pilnSigned, 2);
  el('heroAl').textContent = fmtHKD(res.alPayout, 2);

  const spCell = el('heroSpCell');
  spCell.hidden = !state.includeSeverance;
  if (state.includeSeverance) {
    el('heroSp').textContent = fmtHKD(res.spTotal, 2);
  }

  // Status pill & insight banner
  const pill = el('statusPill');
  const banner = el('trapBanner');
  if (res.proRataAlWarning) {
    pill.dataset.status = 'warn';
    pill.textContent = t.statusPillShortService;
    banner.dataset.tone = 'warn';
    banner.textContent = t.trapShortAl;
  } else if (res.totalPayout < -0.005) {
    pill.dataset.status = 'negative';
    pill.textContent = t.statusPillStandard;
    banner.dataset.tone = state.periodMode === 'custom' ? 'neutral' : 'uplift';
    banner.textContent = state.periodMode === 'custom'
      ? t.trapCustom.replace('{days}', String(res.netDays))
      : res.sevenThirteenUplift > 0.01
        ? t.trapUplift.replace('{diff}', fmtMoney(res.sevenThirteenUplift, 2))
        : t.trapBaseMatch;
  } else if (res.sevenThirteenUplift > 0.01) {
    pill.dataset.status = 'uplift';
    pill.textContent = t.statusPillUplift.replace('{diff}', fmtMoney(res.sevenThirteenUplift, 0));
    banner.dataset.tone = 'uplift';
    banner.textContent = t.trapUplift.replace('{diff}', fmtMoney(res.sevenThirteenUplift, 2));
  } else {
    pill.dataset.status = 'uplift';
    pill.textContent = t.statusPillStandard;
    banner.dataset.tone = 'neutral';
    banner.textContent = state.periodMode === 'custom'
      ? t.trapCustom.replace('{days}', String(res.netDays))
      : t.trapBaseMatch;
  }

  // Period mode panels
  const isCustom = state.periodMode === 'custom';
  el('standardWageGrid').hidden = isCustom;
  el('customWageGrid').hidden = !isCustom;
  el('grossEquiv').textContent = t.grossEquiv.replace('{total}', fmtMoney(res.grossWages, 0));

  // Severance panel
  const spGrid = el('spGrid');
  spGrid.hidden = !state.includeSeverance;
  if (state.includeSeverance) {
    el('spNote').textContent = res.spEligible
      ? t.spSplitNote
        .replace('{post}', fmtMoney(res.spPostTransition, 0))
        .replace('{pre}', fmtMoney(res.spPreTransition, 0))
      : t.spIneligible;
  }

  // Segmented active states
  for (const btn of document.querySelectorAll('[data-period]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.period === state.periodMode));
  }
  for (const btn of document.querySelectorAll('[data-notice-mode]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.noticeMode === state.noticeMode));
  }
  for (const btn of document.querySelectorAll('[data-notice-unit]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.noticeUnit === state.noticeUnit));
  }
  for (const btn of document.querySelectorAll('[data-sp-mode]')) {
    const on = btn.dataset.spMode === 'on';
    btn.setAttribute('aria-pressed', String(on === state.includeSeverance));
  }

  // Sync numeric inputs cleanly
  const syncNum = (id, val) => {
    const node = el(id);
    if (node && document.activeElement !== node) node.value = String(val);
  };
  syncNum('baseMonthly', state.baseMonthly);
  syncNum('variablePay', state.variablePay);
  syncNum('customDays', state.periodDays);
  syncNum('customTotalWages', state.customTotalWages);
  syncNum('disregardedDays', state.disregardedDays);
  syncNum('disregardedPay', state.disregardedPay);
  syncNum('noticeLength', state.noticeLength);
  syncNum('alDays', state.alDays);
  syncNum('serviceYears', state.serviceYears);
  syncNum('preTransitionYears', state.preTransitionYears);

  el('noticeLength').step = state.noticeUnit === 'months' ? '0.5' : '1';
  el('noticeLength').disabled = state.noticeMode === 'none';
  el('noticeDown').disabled = state.noticeMode === 'none';
  el('noticeUp').disabled = state.noticeMode === 'none';

  // Audit breakdown
  el('bdNetWages').textContent = fmtHKD(res.netWages, 0);
  el('bdNetDays').textContent = res.netDays + ' d';
  el('bdAdw').textContent = fmtHKD(res.adw, 2);
  el('bdAmw').textContent = fmtHKD(res.amw, 2);
}

function patchState(patch) {
  state = normalizeConfig({ ...state, ...patch });
  saveState();
  render();
}

for (const btn of document.querySelectorAll('[data-period]')) {
  btn.onclick = () => patchState({ periodMode: btn.dataset.period });
}

for (const btn of document.querySelectorAll('[data-notice-mode]')) {
  btn.onclick = () => patchState({ noticeMode: btn.dataset.noticeMode });
}

for (const btn of document.querySelectorAll('[data-notice-unit]')) {
  btn.onclick = () => {
    const unit = btn.dataset.noticeUnit;
    const len = unit === state.noticeUnit ? state.noticeLength : (unit === 'months' ? 1 : 7);
    patchState({ noticeUnit: unit, noticeLength: len });
  };
}

for (const btn of document.querySelectorAll('[data-sp-mode]')) {
  btn.onclick = () => patchState({ includeSeverance: btn.dataset.spMode === 'on' });
}

function bindStepper(inputId, downId, upId, key, delta, min = 0) {
  const input = el(inputId);
  el(downId).onclick = () => patchState({ [key]: Math.max(min, state[key] - delta) });
  el(upId).onclick = () => patchState({ [key]: state[key] + delta });
  input.oninput = () => {
    const v = Number(input.value);
    if (Number.isFinite(v) && v >= min) patchState({ [key]: v });
  };
  input.onblur = () => { input.value = String(state[key]); };
}

bindStepper('baseMonthly', 'baseDown', 'baseUp', 'baseMonthly', 1000, 0);
bindStepper('variablePay', 'varDown', 'varUp', 'variablePay', 2000, 0);
bindStepper('customDays', 'customDaysDown', 'customDaysUp', 'periodDays', 15, 1);
bindStepper('customTotalWages', 'customWagesDown', 'customWagesUp', 'customTotalWages', 2000, 0);
bindStepper('disregardedDays', 'disDaysDown', 'disDaysUp', 'disregardedDays', 1, 0);
bindStepper('disregardedPay', 'disPayDown', 'disPayUp', 'disregardedPay', 500, 0);
bindStepper('alDays', 'alDown', 'alUp', 'alDays', 0.5, 0);
bindStepper('serviceYears', 'yearsDown', 'yearsUp', 'serviceYears', 0.5, 0);
bindStepper('preTransitionYears', 'preYearsDown', 'preYearsUp', 'preTransitionYears', 0.5, 0);

// Notice length stepper uses dynamic step (0.5m vs 1d)
el('noticeDown').onclick = () => {
  const step = state.noticeUnit === 'months' ? 0.5 : 1;
  patchState({ noticeLength: Math.max(0, state.noticeLength - step) });
};
el('noticeUp').onclick = () => {
  const step = state.noticeUnit === 'months' ? 0.5 : 1;
  patchState({ noticeLength: state.noticeLength + step });
};
el('noticeLength').oninput = () => {
  const v = Number(el('noticeLength').value);
  if (Number.isFinite(v) && v >= 0) patchState({ noticeLength: v });
};
el('noticeLength').onblur = () => { el('noticeLength').value = String(state.noticeLength); };

el('copySummary').onclick = async () => {
  const t = messages[currentLang()];
  const res = calculateFinalPay(state);
  const pilnStr = state.noticeMode === 'none' ? 'HK$0.00' : fmtSignedHKD(res.pilnSigned, 2);
  const spLine = state.includeSeverance
    ? `\n${t.heroSpLabel}: HK$${fmtMoney(res.spTotal, 2)}`
    : '';
  const text = t.summaryTemplate
    .replace('{netWages}', fmtMoney(res.netWages, 0))
    .replace('{netDays}', String(res.netDays))
    .replace('{adw}', fmtMoney(res.adw, 2))
    .replace('{amw}', fmtMoney(res.amw, 2))
    .replace('{piln}', pilnStr)
    .replace('{alDays}', String(state.alDays))
    .replace('{alPay}', fmtMoney(res.alPayout, 2))
    .replace('{spLine}', spLine)
    .replace('{total}', fmtMoney(res.totalPayout, 2));
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(t.copied);
    } else {
      showToast(t.copyFallback);
    }
  } catch {
    showToast(t.copyFallback);
  }
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig(DEFAULT_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
  lastUndoSnapshot = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();
