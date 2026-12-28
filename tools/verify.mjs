import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const calc = createRequire(import.meta.url)('../calc.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A)-class HK-only zh-TW + en languages, complete labels and primary language fallback', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['en', 'zh-TW']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], lang + ' ' + field);
  }
  assert.equal(detectLanguage(['zh-HK', 'en-US']), 'zh-TW');
  assert.equal(detectLanguage(['zh-MO', 'en']), 'zh-TW');
  assert.equal(detectLanguage(['zh-Hant', 'en']), 'zh-TW');
  assert.equal(detectLanguage(['zh-TW', 'ja']), 'zh-TW');
  assert.equal(detectLanguage(['zh-CN', 'zh-TW']), 'en');
  assert.equal(detectLanguage(['zh-Hans-HK', 'zh-TW']), 'en');
  assert.equal(detectLanguage(['ja-JP', 'zh-TW']), 'en');
  assert.equal(detectLanguage(['pl-PL', 'en-GB']), 'en');
  assert.equal(detectLanguage(['en-GB', 'zh-HK']), 'en');
  assert.equal(detectLanguage([], 'zh-HK'), 'zh-TW');
});

test('HK 713 ADW, PILN, untaken AL, disregarded carve-out, and SP/LSP boundary accuracy', () => {
  // 1. Standard 12m (365d): 22k * 12 + 36k = 300,000 -> ADW 821.92, AMW 25,000, 1m PILN + 5d AL
  const std = calc.calculateFinalPay({
    periodMode: '365',
    baseMonthly: 22000,
    variablePay: 36000,
    disregardedDays: 0,
    disregardedPay: 0,
    noticeMode: 'receive',
    noticeUnit: 'months',
    noticeLength: 1,
    alDays: 5
  });
  assert.equal(std.grossWages, 300000);
  assert.equal(std.adw, 821.92);
  assert.equal(std.amw, 25000);
  assert.equal(std.pilnSigned, 25000);
  assert.equal(std.alPayout, 4109.59);
  assert.equal(std.totalPayout, 29109.59);
  assert.equal(std.sevenThirteenUplift, 3493.15);

  // 2. Disregarded periods (e.g. 30 unpaid/reduced sick days, HK$10,000 paid in those days)
  const dis = calc.calculateFinalPay({
    periodMode: '365',
    baseMonthly: 22000,
    variablePay: 36000,
    disregardedDays: 30,
    disregardedPay: 10000,
    noticeMode: 'none',
    alDays: 5
  });
  assert.equal(dis.netWages, 290000);
  assert.equal(dis.netDays, 335);
  assert.equal(dis.adw, 865.67);
  assert.equal(dis.pilnSigned, 0);
  assert.equal(dis.alPayout, 4328.36);

  // 3. Daily PILN & employee paying PILN (early resignation)
  const dailyPay = calc.calculateFinalPay({
    periodMode: '366',
    baseMonthly: 18300,
    variablePay: 0,
    noticeMode: 'pay',
    noticeUnit: 'days',
    noticeLength: 7,
    alDays: 4
  });
  assert.equal(dailyPay.netDays, 366);
  assert.equal(dailyPay.adw, 600);
  assert.equal(dailyPay.pilnSigned, -4200);
  assert.equal(dailyPay.alPayout, 2400);
  assert.equal(dailyPay.totalPayout, -1800);

  // 4. Custom <12m period & <90d pro-rata AL warning
  const shortSvc = calc.calculateFinalPay({
    periodMode: 'custom',
    periodDays: 60,
    customTotalWages: 42000,
    noticeMode: 'receive',
    noticeUnit: 'days',
    noticeLength: 7,
    alDays: 1
  });
  assert.equal(shortSvc.proRataAlWarning, true);
  assert.equal(shortSvc.adw, 700);
  assert.equal(shortSvc.pilnSigned, 4900);

  // 5. Statutory Severance / LSP caps + May 1, 2025 MPF offsetting split
  const spIneligible = calc.calculateFinalPay({
    includeSeverance: true,
    serviceYears: 1.5,
    baseMonthly: 30000,
    variablePay: 0,
    noticeMode: 'none',
    alDays: 0
  });
  assert.equal(spIneligible.spEligible, false);
  assert.equal(spIneligible.spTotal, 0);

  const spCappedMonth = calc.calculateFinalPay({
    includeSeverance: true,
    serviceYears: 6,
    preTransitionYears: 4,
    preMonthly: 40000,
    baseMonthly: 40000,
    variablePay: 0,
    noticeMode: 'none',
    alDays: 0
  });
  assert.equal(spCappedMonth.spEligible, true);
  assert.equal(spCappedMonth.spMonthlyUsed, 22500);
  assert.equal(spCappedMonth.spTotal, 90000);
  assert.equal(spCappedMonth.spPreTransition, 60000);
  assert.equal(spCappedMonth.spPostTransition, 30000);

  const spMaxCap = calc.calculateFinalPay({
    includeSeverance: true,
    serviceYears: 30,
    preTransitionYears: 28,
    preMonthly: 30000,
    baseMonthly: 30000,
    variablePay: 0,
    noticeMode: 'none',
    alDays: 0
  });
  assert.equal(spMaxCap.spTotal, 390000);

  // 6. Statutory AL scale & negative input clamping
  assert.equal(calc.statutoryAnnualLeaveDays(0), 0);
  assert.equal(calc.statutoryAnnualLeaveDays(1), 7);
  assert.equal(calc.statutoryAnnualLeaveDays(2), 7);
  assert.equal(calc.statutoryAnnualLeaveDays(3), 8);
  assert.equal(calc.statutoryAnnualLeaveDays(9), 14);
  assert.equal(calc.statutoryAnnualLeaveDays(20), 14);

  assert.equal(calc.calculateFinalPay({ baseMonthly: -1 }).error, 'baseMonthly');
  assert.equal(calc.calculateFinalPay({ alDays: -2 }).error, 'alDays');
  assert.equal(spMaxCap.spPreTransition, 390000);
  assert.equal(spMaxCap.spPostTransition, 0);
});

test('full exclusions preserve inputs, expose no money and recover with valid wages', () => {
  for (const [periodMode, periodDays] of [['365',365], ['366',366], ['custom',1], ['custom',180]]) {
    for (const disregardedDays of [periodDays, periodDays + 1, 999, -1, 0.5, '']) {
      const result = calc.calculateFinalPay({ periodMode, periodDays, disregardedDays });
      assert.equal(result.config.disregardedDays, disregardedDays);
      assert.equal(result.error, 'disregardedDays');
      assert.equal(result.totalPayout, undefined);
      assert.equal(result.adw, undefined);
    }
    const remaining = calc.calculateFinalPay({ periodMode, periodDays, disregardedDays: periodDays - 1 });
    assert.equal(remaining.netDays, 1);
  }
  assert.equal(calc.calculateFinalPay({ disregardedDays: 10 }).adw, 845.07);
  assert.equal(calc.calculateFinalPay({ disregardedPay: 1 }).error, 'disregardedPay');
  assert.equal(calc.calculateFinalPay({ disregardedDays: 10, disregardedPay: 300001 }).error, 'disregardedPay');
  assert.equal(calc.calculateFinalPay({ disregardedDays: 10, disregardedPay: 300000 }).totalPayout, 0);
  assert.equal(calc.calculateFinalPay({ noticeMode: 'pay' }).totalPayout, -20890.41);
  assert.equal(calc.calculateFinalPay({ periodMode: 'custom', periodDays: 8, customTotalWages: 1, alDays: 1 }).alPayout, 0.13);
});

test('decimal commas and points have identical tenths without grouping', () => {
  for (const key of ['alDays', 'noticeLength', 'serviceYears', 'preTransitionYears']) {
    const run = value => calc.calculateFinalPay({ includeSeverance: true, preMonthly: 20000, [key]: value });
    assert.deepEqual(run('1,5'), run('1.5'));
    assert.equal(run('1,5').config[key], 1.5);
    for (const bad of ['1,', '1,50', '1,500', '1,2.3', '1e1', ' 1', '1 5', '1.0000000000000001']) {
      assert.equal(run(bad).error, key);
      assert.equal(run(bad).config[key], bad);
      assert.equal(run(bad).totalPayout, undefined);
    }
  }
  assert.equal(calc.calculateFinalPay({alDays:'1,5'}).totalPayout, 26232.88);
  assert.equal(calc.calculateFinalPay({alDays:'15'}).totalPayout, 37328.77);
});

test('integer fields reject fractional strings and preserve drafts through reload', () => {
  for (const [key,extra] of [['disregardedDays',{}], ['noticeLength',{noticeUnit:'days'}],
      ['baseMonthly',{}], ['variablePay',{}], ['periodDays',{periodMode:'custom'}],
      ['customTotalWages',{periodMode:'custom'}], ['disregardedPay',{disregardedDays:10}],
      ['preMonthly',{includeSeverance:true,preTransitionYears:1}]]) {
    for (const bad of ['1,5','1.5','1,000','1e1','1.0','1,0']) {
      const r = calc.calculateFinalPay({...extra,[key]:bad});
      assert.equal(r.error,key);
      assert.equal(r.config[key],bad);
      assert.equal(r.totalPayout,undefined);
      assert.deepEqual(calc.calculateFinalPay(JSON.parse(JSON.stringify(r.config))),r);
    }
  }
});

test('transition wage and cap before and after 1 May 2025', () => {
  const cfg = { includeSeverance: true, serviceYears: 30, preTransitionYears: 20 };
  assert.equal(calc.calculateFinalPay(cfg).error, 'preMonthly');
  const capped = calc.calculateFinalPay({ ...cfg, preMonthly: 22500 });
  assert.equal(capped.spPreTransition, 300000);
  assert.equal(capped.spPostTransition, 90000);
  const lower = calc.calculateFinalPay({ ...cfg, preMonthly: 12000 });
  assert.equal(lower.spPreTransition, 160000);
  assert.equal(lower.spPostTransition, 150000);
  assert.equal(lower.spTotal, 310000);
});

test('one portable file with same version, full license, and exact whitelist links', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.match(read('version.js').trim(), /^const RELEASE = 'v(?:\d{3}|[1-9]\d{3,})';$/);
  assert.ok(html.includes(read('version.js').trim()));
  const stripped = html
    .replace(/<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*<\/a>/g, '')
    .replace(/<a id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"]*" target="_blank" rel="noopener noreferrer" data-text="feedback">[^<]*<\/a>/g, '');
  assert.doesNotMatch(stripped, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=hk-severance-pay&amp;lang=en"/);
  assert.match(read('index.html'), /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="share"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(read('index.html').replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|id="share"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline\.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), { document: {
    addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
    getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
  } });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking', 'latest', 'updated', 'updateFailed', 'checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true, false]) {
    const link = { href: './offline.html' };
    const urls = [];
    runInNewContext(read('version.js') + '\n' + read('download.js'), {
      document: { getElementById: () => link, addEventListener() {} },
      installedMode: true, window: { caches: {} }, navigator: { serviceWorker: { ready: Promise.resolve({ scope: 'https://example.org/app/' }) } },
      caches: { match: async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      } },
      URL: { createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; } }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match: async () => version(installed),
    addAll: async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = { registration: { scope: 'https://example.org/app/' },
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting() {}, clients: { claim() {} } };
  runInNewContext(read('sw.js'), { self, Request: class {},
    caches: { open: async () => cache, keys: async () => ['webapp:https://example.org/other/:manual'] },
    fetch: async url => { calls.push(url); return version(online); } });
  let ready;
  const event = { waitUntil(p) { ready = p; }, ports: [{ postMessage: n => replies.push(n) }] };
  for (const stage of ['install', 'activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2, 3, 4]) {
    events.message({ ...event, data: 'check-and-update' });
    await ready;
  }
  assert.deepEqual(calls, ['./version.js', './version.js', 'install', './version.js', 'install']);
  assert.deepEqual(replies, [2, 3, null]);
  assert.equal(installed, 3);
});

test('only a click checks for updates and reloads only when dialog is open', async () => {
  for (const dialogOpen of [true, false]) {
    let checks = 0, reloads = 0;
    const hint = { dataset: { text: 'browserUpdates' } };
    const elements = { update: {}, updateStatus: { dataset: {} }, language: { addEventListener() {} } };
    const document = { documentElement: { lang: 'en' }, visibilityState: 'visible',
      getElementById: id => elements[id],
      querySelector: q => q === '[data-text="browserUpdates"]' ? hint : q === 'dialog' ? { open: dialogOpen } : null };
    const active = { postMessage(message, [port]) {
      assert.equal(message, 'check-and-update');
      checks++;
      port.postMessage(10);
    } };
    const navigator = { standalone: true, serviceWorker: { controller: active, register: async () => ({}), ready: Promise.resolve({ active }) } };
    runInNewContext(read('site.js'), { document, navigator, messages, RELEASE: 'v009',
      matchLanguage: () => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location: { protocol: 'https:', search: '', reload: () => reloads++ } });
    assert.equal(hint.dataset.text, 'updates');
    assert.equal(hint.textContent, messages.en.updates);
    assert.equal(checks, 0);
    await elements.update.onclick();
    assert.equal(checks, 1);
    assert.equal(reloads, dialogOpen ? 1 : 0);
    assert.equal(elements.updateStatus.textContent, messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names cover all 18 languages', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(),
    'en zh-TW zh-CN ja ko es pt fr de it ru tr ar hi bn id vi th'.split(' ').sort());
  validateDirectoryNames(names, 'hk-severance-pay');
});

test('browser launches advance independently from installed windows, including offline retries', async () => {
  const scope = 'https://example.org/app/';
  const events = {}, state = { manual: 1, browser: 1 };
  let online = 2, checks = 0, broken = false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key => ({
      match: async () => version(state[mode(key)]),
      addAll: async () => { if (broken) throw Error('offline'); state[mode(key)] = online; }
    }),
    match: async (file, { cacheName }) => new Response('<head></head><script src="./app.js"></script>' + state[mode(cacheName)])
  };
  const self = { registration: { scope }, addEventListener(k, fn) { events[k] = fn; } };
  runInNewContext(read('sw.js'), { self, caches, Request: class {}, Response, URL, setTimeout, clearTimeout,
    fetch: async () => { checks++; return version(online); } });
  async function open(search) {
    let result;
    events.fetch({ request: { url: scope + search, mode: 'navigate', method: 'GET' }, respondWith(p) { result = p; } });
    return (await result).text();
  }
  assert.match(await open('?lang=zh-TW'), /navigator.standalone/);
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 0);
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 1);
  online = 3; broken = true;
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 2);
  broken = false;
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 2);
  assert.match(await open('?__launch=browser'), /__assets=browser.*3$/);
  assert.deepEqual(state, { manual: 1, browser: 3 });
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/hk-severance-pay/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=zh-TW&room=private#private', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/hk-severance-pay/');
    assert.equal(u.searchParams.get('t'), 'hk-severance-pay');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///hk-severance-pay/index.html', 'http://localhost/hk-severance-pay/',
    'https://example.org/hk-severance-pay/', entry + 'other.html', entry + 'offline.html', entry + 'nested/']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page, /src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker, /\.\/history\//);
  assert.doesNotMatch(read('offline.html'), /id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle', 'pastCurrent', 'pastHint', 'openPast', 'savePast', 'pastAll',
        'pastLoading', 'pastEmpty', 'pastUnavailable']) assert.ok(t[key]?.trim(), key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version, /^v\d{3,}$/);
  for (const { version, date, commit } of rows) {
    assert.match(version, /^v\d{3,}$/);
    assert.ok(!blocked.includes(version), version + ' is blocked');
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit, /^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number > 0 && number < previous);
    previous = number;
    const file = version + '.html';
    files.push(file);
    const html = read('history/' + file);
    assert.ok(html.includes("const RELEASE = '" + version + "';"));
    assert.match(html, /Content-Security-Policy.*default-src 'none'/);
    assert.match(html, /MIT License/);
    assert.doesNotMatch(html, /serviceWorker|goatcounter|indexedDB|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/localStorage\.\w+\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:hk-severance-pay:" + version + ":' + "), file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(), files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html + 'fetch(url)', version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html + 'localStorage.clear()', version, license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});
