// Copyright (c) 2026 Mrinal. All rights reserved.
// Non-destructive UI Health Check (TEST canary) with live hot-reload healing.
import { PLATFORMS } from '../../shared/platforms.js';
import { checkLogin } from './platforms.js';
import { getSharedSelectorRegistry } from '../selector-registry.js';

const PLATFORM_PRIMARY = {
  linkedin: { composer: [{ kind: 'role', role: 'dialog', value: '' }, { kind: 'css', value: '[role="dialog"], [aria-modal="true"]' }], fileInput: [{ kind: 'css', value: 'input[type="file"]' }], caption: [{ kind: 'css', value: '.ql-editor[contenteditable="true"]' }, { kind: 'css', value: '[role="textbox"][contenteditable="true"]' }], postButton: [{ kind: 'css', value: 'button.share-actions__primary-action' }, { kind: 'role', role: 'button', value: 'Post' }] },
  x: { composer: [{ kind: 'css', value: '[role="dialog"] [data-testid="tweetTextarea_0"]' }, { kind: 'css', value: '[role="dialog"], [aria-modal="true"]' }], fileInput: [{ kind: 'css', value: 'input[type="file"][accept*="image"]' }, { kind: 'css', value: 'input[type="file"]' }], caption: [{ kind: 'testId', value: 'tweetTextarea_0' }, { kind: 'css', value: '[role="textbox"][contenteditable="true"], [contenteditable="true"], textarea' }], postButton: [{ kind: 'testId', value: 'tweetButton' }, { kind: 'role', role: 'button', value: 'Post' }] },
  youtubeDA: { composer: [{ kind: 'css', value: 'ytd-backstage-post-dialog-renderer, [role="dialog"]' }], fileInput: [{ kind: 'css', value: 'input[type="file"]' }], caption: [{ kind: 'css', value: '#contenteditable-root[contenteditable="true"], [role="textbox"][contenteditable="true"]' }], postButton: [{ kind: 'role', role: 'button', value: 'Post' }] },
  youtubeCS: { composer: [{ kind: 'css', value: 'ytd-backstage-post-dialog-renderer, [role="dialog"]' }], fileInput: [{ kind: 'css', value: 'input[type="file"]' }], caption: [{ kind: 'css', value: '#contenteditable-root[contenteditable="true"], [role="textbox"][contenteditable="true"]' }], postButton: [{ kind: 'role', role: 'button', value: 'Post' }] },
  whatsapp: { composer: [{ kind: 'css', value: 'footer, [data-testid="conversation-compose-box-input"]' }], attachButton: [{ kind: 'css', value: 'button[title*="Attach" i], [aria-label*="Attach" i], [data-icon="plus"]' }], fileInput: [{ kind: 'css', value: 'input[type="file"]' }], caption: [{ kind: 'css', value: 'footer [contenteditable="true"], [role="textbox"][contenteditable="true"]' }], postButton: [{ kind: 'css', value: 'button[aria-label*="Send" i], [data-icon="send"], [data-icon="wds-ic-send-filled"]' }] },
  telegram: { composer: [{ kind: 'css', value: '.input-message-container, .composer_rich_textarea, footer, [role="textbox"]' }], attachButton: [{ kind: 'css', value: '.btn-menu-toggle.attach-file, .attach-file, button[aria-label*="Attach" i]' }], fileInput: [{ kind: 'css', value: 'input[type="file"]' }], caption: [{ kind: 'css', value: '.input-message-input[contenteditable="true"], [contenteditable="true"], [role="textbox"]' }], postButton: [{ kind: 'css', value: '.btn-send, button.send, button[aria-label*="Send" i]' }] }
};
const labelForPlatform = id => PLATFORMS.find(p => p.id === id)?.name || id;

async function openComposerIfNeeded(page, id) {
  if (id === 'x') { await page.goto('https://x.com/compose/post', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {}); await page.waitForTimeout(1800); return true; }
  if (id === 'linkedin') { const b = page.locator('button:has-text("Start a post"), button:has-text("Create a post"), button:has-text("Create")').first(); if (await b.isVisible({ timeout: 5000 }).catch(() => false)) { await b.click().catch(() => {}); await page.waitForTimeout(1500); return true; } return false; }
  if (id === 'youtubeDA' || id === 'youtubeCS') { const t = page.locator('#placeholder-area, [aria-label*="Share an image" i], button:has-text("Create post")').first(); if (await t.isVisible({ timeout: 5000 }).catch(() => false)) { await t.click().catch(() => {}); await page.waitForTimeout(1200); return true; } return false; }
  return false;
}

async function detectAttachInteraction(page, id) {
  if (id !== 'whatsapp' && id !== 'telegram') return null;
  const attach = page.locator('.btn-menu-toggle.attach-file, .attach-file, button[aria-label*="Attach" i], button[title*="Attach" i]').first();
  if (!(await attach.isVisible({ timeout: 4000 }).catch(() => false))) return null;
  if (id === 'telegram') {
    await attach.hover().catch(() => {}); await page.waitForTimeout(500);
    if (await page.locator('.btn-menu.active, [role="menu"], .btn-menu-item:has-text("Photo"), .btn-menu-item:has-text("Document")').first().isVisible().catch(() => false)) { await page.mouse.move(10, 10).catch(() => {}); await page.waitForTimeout(200); return 'hover'; }
    await attach.click().catch(() => {}); await page.waitForTimeout(400);
    const ok = await page.locator('.btn-menu.active, [role="menu"], .btn-menu-item:has-text("Photo"), .btn-menu-item:has-text("Document")').first().isVisible().catch(() => false);
    if (ok) await page.keyboard.press('Escape').catch(() => {});
    return ok ? 'click' : 'unknown';
  }
  return 'click';
}

async function closeComposerSafely(page, id, opened) {
  if (!opened) return;
  try {
    if (id === 'x' || id === 'linkedin') {
      await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(300);
      const closeBtn = page.locator('[role="dialog"] button[aria-label="Close" i], [role="dialog"] button[aria-label="Dismiss" i]').first();
      if (await closeBtn.isVisible({ timeout: 1000 }).catch(() => false)) await closeBtn.click().catch(() => {});
      if (id === 'x' && page.url().includes('/compose/post')) await page.goto('https://x.com/home', { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
    }
  } catch {}
}

async function probePageGeneralized(page, primaries) {
  return page.evaluate((primaryMap) => {
    const visible = el => { if (!el) return false; const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0'; };
    const labelOf = el => [el.getAttribute('aria-label'), el.getAttribute('title'), el.getAttribute('placeholder'), el.getAttribute('data-placeholder'), el.innerText].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    const makeDesc = el => {
      const tid = el.getAttribute('data-testid'); if (tid) return { kind: 'testId', value: tid };
      const role = el.getAttribute('role'), aria = el.getAttribute('aria-label');
      if (aria && aria.length <= 45) {
        const sr = ['dialog', 'textbox', 'button', 'link', 'menuitem', 'tab', 'region'].includes(role) ? role : el.tagName === 'BUTTON' ? 'button' : el.tagName === 'TEXTAREA' ? 'textbox' : null;
        return sr ? { kind: 'role', role: sr, value: aria } : { kind: 'css', value: `${el.tagName.toLowerCase()}[aria-label="${aria.replace(/"/g, '\\"')}"]` };
      }
      const ph = el.getAttribute('placeholder') || el.getAttribute('data-placeholder'); if (ph && ph.length <= 45) return { kind: 'placeholder', value: ph };
      if (el.id && /^[A-Za-z][A-Za-z0-9_-]{1,40}$/.test(el.id)) return { kind: 'css', value: `#${el.id}` };
      if (el.getAttribute('contenteditable') === 'true') { const cls = [...el.classList].filter(c => /^[A-Za-z][A-Za-z0-9_-]{2,32}$/.test(c)).slice(0, 2); return { kind: 'css', value: cls.length ? `.${cls.join('.')}[contenteditable="true"]` : '[contenteditable="true"]' }; }
      if (el.tagName === 'INPUT' && el.type === 'file') { const a = el.getAttribute('accept'); return { kind: 'css', value: a ? `input[type="file"][accept="${a.replace(/"/g, '\\"')}"]` : 'input[type="file"]' }; }
      const cls = [...el.classList].filter(c => /^[A-Za-z][A-Za-z0-9_-]{2,32}$/.test(c)).slice(0, 2);
      return { kind: 'css', value: cls.length ? `${el.tagName.toLowerCase()}.${cls.join('.')}` : role ? `[role="${role}"]` : el.tagName.toLowerCase() };
    };
    const testPrimary = list => {
      for (const item of list || []) {
        try {
          if (item.kind === 'testId') { const el = document.querySelector(`[data-testid="${item.value}"]`); if (el && (item.value.includes('file') || visible(el))) return { descriptor: item, label: labelOf(el).slice(0, 60) }; }
          else if (item.kind === 'css' && item.value) { const ms = [...document.querySelectorAll(item.value)]; const hit = item.value.includes('input[type="file"]') ? ms[0] : ms.find(visible); if (hit) return { descriptor: item, label: labelOf(hit).slice(0, 60) }; }
          else if (item.kind === 'role' && item.value) { const ms = [...document.querySelectorAll(`[role="${item.role}"], ${item.role === 'button' ? 'button' : item.role === 'textbox' ? 'textarea,[contenteditable="true"]' : item.role}`)]; const rx = new RegExp(`^${item.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'); const hit = ms.find(el => visible(el) && rx.test(labelOf(el))); if (hit) return { descriptor: item, label: labelOf(hit).slice(0, 60) }; }
        } catch {}
      }
      return null;
    };
    const dialogs = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"], dialog[open]')].filter(visible);
    const scope = dialogs[dialogs.length - 1] || document;
    const findGen = slot => {
      if (slot === 'composer') { const hit = dialogs[dialogs.length - 1] || [...document.querySelectorAll('footer, form, [role="region"]')].find(el => visible(el) && el.querySelector('[contenteditable="true"], textarea, [role="textbox"]')); if (hit) return { descriptor: makeDesc(hit), label: labelOf(hit).slice(0, 60) || hit.tagName }; }
      if (slot === 'fileInput') { const f = scope.querySelector('input[type="file"]') || document.querySelector('input[type="file"]'); if (f) return { descriptor: makeDesc(f), label: f.getAttribute('accept') || 'input[type=file]' }; const tr = [...scope.querySelectorAll('button, [role="button"]')].find(el => visible(el) && /\b(attach|media|photo|image|video|document|add file)\b/i.test(labelOf(el))); if (tr) return { descriptor: makeDesc(tr), label: labelOf(tr).slice(0, 60) }; }
      if (slot === 'caption') { const s = [...scope.querySelectorAll('[role="textbox"], [contenteditable="true"], textarea')].filter(visible).map(el => ({ el, score: 1 + (/what.?s happening|add a caption|write|share|post|message|comment/i.test(labelOf(el)) ? 5 : 0) + (el.getAttribute('contenteditable') === 'true' ? 2 : 0) })).sort((a, b) => b.score - a.score); if (s[0]) return { descriptor: makeDesc(s[0].el), label: labelOf(s[0].el).slice(0, 60) || 'editable field' }; }
      if (slot === 'postButton') { const s = [...scope.querySelectorAll('button, [role="button"], input[type="submit"]')].filter(visible).map(el => { const t = labelOf(el); let sc = /^(post|send|publish|share)$/i.test(t) ? 10 : /\b(post|send|publish)\b/i.test(t) && !/\b(start a post|create a post|repost|cancel|discard)\b/i.test(t) ? 5 : 0; if (el.getAttribute('type') === 'submit') sc += 2; return { el, score: sc }; }).filter(x => x.score > 0).sort((a, b) => b.score - a.score); if (s[0]) return { descriptor: makeDesc(s[0].el), label: labelOf(s[0].el).slice(0, 60) || 'submit button' }; }
      if (slot === 'attachButton') { const b = [...document.querySelectorAll('button, [role="button"]')].find(el => visible(el) && /\b(attach|clip|add media|file)\b/i.test(labelOf(el))); if (b) return { descriptor: makeDesc(b), label: labelOf(b).slice(0, 60) }; }
      return null;
    };
    const slots = ['composer', 'fileInput', 'caption', 'postButton', ...(primaryMap.attachButton ? ['attachButton'] : [])];
    const results = {};
    for (const slot of slots) {
      const p = testPrimary(primaryMap[slot]);
      if (p) results[slot] = { status: 'ok', source: 'primary', descriptor: p.descriptor, label: p.label };
      else { const g = findGen(slot); results[slot] = g ? { status: 'healed', source: 'generalized', descriptor: g.descriptor, label: g.label } : { status: 'missing', source: 'none', descriptor: null, label: '' }; }
    }
    const observedControls = [...scope.querySelectorAll('button, [role="button"], [role="textbox"], input[type="file"]')].filter(el => el.tagName === 'INPUT' || visible(el)).map(el => labelOf(el) || el.getAttribute('data-testid') || el.tagName.toLowerCase()).filter(Boolean).slice(0, 12);
    return { results, observedControls, url: location.href };
  }, primaries);
}

export async function runUiHealthCheck({ browser, config, selected, dataDir, signal, onUpdate, ai }) {
  const registry = getSharedSelectorRegistry(dataDir);
  const targets = (Array.isArray(selected) && selected.length ? selected : PLATFORMS.map(p => p.id)).filter(id => PLATFORMS.some(p => p.id === id));
  const report = { running: true, startedAt: new Date().toISOString(), finishedAt: null, summary: { total: targets.length, ok: 0, healed: 0, warning: 0, error: 0 }, items: Object.fromEntries(targets.map(id => [id, { id, name: labelForPlatform(id), status: 'queued', message: 'Waiting to check…', checks: {}, healedSlots: [] }])) };
  const emit = () => onUpdate?.(structuredClone(report));
  emit();
  try {
    for (const id of targets) {
      if (signal?.aborted) break;
      const item = report.items[id]; item.status = 'checking'; item.message = 'Opening page & checking login…'; emit();
      let page, openedComposer = false;
      try {
        page = await browser.page(id); signal?.throwIfAborted();
        const loginResult = await checkLogin({ page, id, config, step: async msg => { item.message = msg; emit(); } });
        item.checks.login = { status: loginResult.status === 'verified' ? 'ok' : 'missing', label: loginResult.account || loginResult.message || loginResult.status };
        if (loginResult.status !== 'verified') { item.status = 'error'; item.message = loginResult.message || 'Sign in first before checking composer selectors.'; report.summary.error += 1; emit(); continue; }
        if (id === 'youtubeDA' || id === 'youtubeCS') { const cid = config.platforms[id]?.channelId; if (cid) { await page.goto(`https://www.youtube.com/channel/${cid}/posts`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {}); await page.waitForTimeout(1500); } }
        item.message = 'Opening composer in read-only canary mode…'; emit();
        openedComposer = await openComposerIfNeeded(page, id);
        const overrides = await registry.getPlatformOverrides(id);
        const primaries = { ...(PLATFORM_PRIMARY[id] || {}) };
        for (const [slot, entry] of Object.entries(overrides)) if (Array.isArray(entry?.candidates) && entry.candidates.length) primaries[slot] = [...entry.candidates, ...(primaries[slot] || [])];
        const probe = await probePageGeneralized(page, primaries);
        const attachMode = await detectAttachInteraction(page, id);
        if (attachMode && probe.results.attachButton?.descriptor) await registry.saveUpdate(id, 'attachButton', probe.results.attachButton.descriptor, { source: 'ui-health-check', reason: `Verified attach menu opens via ${attachMode}.`, interaction: attachMode });
        item.checks = { login: item.checks.login, ...probe.results }; item.observedControls = probe.observedControls; item.healedSlots = [];
        let missingCount = 0;
        for (const [slot, detail] of Object.entries(probe.results)) {
          if (detail.status === 'healed' && detail.descriptor) { await registry.saveUpdate(id, slot, detail.descriptor, { source: 'health-check-heuristic', reason: `Primary selector missed; auto-healed to ${detail.descriptor.kind}:${detail.descriptor.value}` }); item.healedSlots.push(slot); }
          else if (detail.status === 'missing') missingCount += 1;
        }
        if (missingCount > 0 && ai?.state?.().configured) item.hint = `Missing ${missingCount} slot(s). Observed controls: ${probe.observedControls.slice(0, 6).join(', ') || 'none'}`;
        if (missingCount > 0) { item.status = 'warning'; item.message = `Missing ${missingCount} element(s)${item.healedSlots.length ? `, auto-healed ${item.healedSlots.join(', ')}` : ''}.`; report.summary.warning += 1; }
        else if (item.healedSlots.length > 0) { item.status = 'healed'; item.message = `Auto-healed ${item.healedSlots.join(', ')} and hot-reloaded live server selectors (no restart needed).`; report.summary.healed += 1; }
        else { item.status = 'ok'; item.message = `All posting controls verified${attachMode ? ` (attach: ${attachMode})` : ''}. Nothing posted.`; report.summary.ok += 1; }
      } catch (error) {
        item.status = signal?.aborted ? 'warning' : 'error'; item.message = signal?.aborted ? 'Health check stopped by operator.' : (error?.message || 'Health check failed.');
        if (signal?.aborted) report.summary.warning += 1; else report.summary.error += 1;
      } finally {
        if (page && !page.isClosed()) { await closeComposerSafely(page, id, openedComposer); await browser.release?.(id).catch(() => {}); }
        item.checkedAt = new Date().toISOString(); emit();
      }
    }
  } finally {
    report.running = false; report.finishedAt = new Date().toISOString(); emit(); browser.idle?.({ canClose: () => true });
  }
  return report;
}
