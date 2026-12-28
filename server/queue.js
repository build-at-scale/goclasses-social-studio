// Copyright (c) 2026 Mrinal. All rights reserved.
import { EventEmitter } from 'node:events';
import { RecoveryStatus } from './recovery-status.js';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { atomicWrite, readJson, DATA } from './config.js';
import { automate, checkLogin } from './automation/platforms.js';
import { assertNoChallenge, InterventionError, NetworkError } from './automation/utils.js';
import { verifyMediaIntegrity } from './image-metadata.js';
import { mediaFor } from '../shared/media.js';
import { mediaKind } from '../shared/media-capabilities.js';
import { publicationUrl } from './automation/publication.js';

const busyStates = ['running', 'pausing', 'paused', 'stopping', 'attention', 'awaiting_manual', 'waiting_for_input'];

export class Queue extends EventEmitter {
  constructor(browser, { runner = automate, loginChecker = checkLogin, dataDir = DATA, deadline } = {}) {
    super();
    this.recoverySave = Promise.resolve();
    this.recoveryLog = new RecoveryStatus(value => {
      this.emit('change', this.state());
      this.recoverySave = this.recoverySave.catch(() => {}).then(() => atomicWrite(path.join(this.dataDir, 'recovery-latest.json'), value));
      this.recoverySave.catch(() => {});
    });
    this.recoveryTaskActive = false;
    this.browser = browser;
    this.runner = runner;
    this.loginChecker = loginChecker;
    this.dataDir = dataDir;
    this.deadline = deadline ?? 120000;
    this.channelDeadline = deadline ?? 240000;
    this.videoDeadline = deadline ?? 15 * 60 * 1000;
    this.runs = [];
    this.login = { running: false, items: {} };
    this.persistChain = Promise.resolve();
    this.processing = false;
    this.manualLogin = null;
    browser.on?.('manual-login-change', () => {
      if (this.manualLogin && !browser.manualProcess && this.login.items[this.manualLogin.platform]?.status === 'manual_login') {
        this.login.items[this.manualLogin.platform].message = 'Sign-in window closed. Check the saved session to continue.';
      }
      this.emit('change', this.state());
    });
  }
  get active() { return this.runs.find(run => busyStates.includes(run.status)); }
  async init() {
    this.runs = await readJson(path.join(this.dataDir, 'runs.json'), []);
    this.recoveryLog.restore(await readJson(path.join(this.dataDir, 'recovery-latest.json'), null));
    for (const run of this.runs) {
      if (['completed', 'completed_with_errors'].includes(run.status)) run.status = run.items.some(i => ['failed', 'uncertain', 'needs_setup'].includes(i.status)) ? 'completed_with_errors' : 'completed';
      if (!busyStates.includes(run.status)) continue;
      run.status = 'interrupted'; run.confirmedLive = false;
      for (const item of run.items) {
        if (item.status === 'running' || item.status === 'awaiting_manual' || item.status === 'waiting_for_input') {
          item.status = item.submitting ? 'uncertain' : run.killRequested ? 'skipped' : 'failed';
          item.message = item.submitting ? 'Worker restarted after publication may have begun. Verify on the platform before resolving this result.' : 'Worker restarted. Safe to retry this failed preparation.';
        } else if (item.status === 'attention' && item.startedAt && !item.submitting) {
          item.status = 'failed'; item.message += ' Worker restarted after this preparation stopped. Retry only this failed destination.';
        } else if (item.status === 'queued' || item.status === 'attention') {
          item.status = 'skipped'; item.message = 'Worker restarted. Start a new reviewed run for this destination.';
        }
      }
    }
    await this.persist();
  }
  state() {
    return {
      recoveryAdvice: this.recoveryAdvice || null,
      recovery: this.recoveryLog.state(),
      navigationAI: this.navigationAI?.state() || null,
      manualLogin: this.manualLogin ? { ...this.manualLogin, open: Boolean(this.browser.manualProcess) } : null,
      update: this.updateState,
      runs: this.runs.map(({ confirmedLive, config, ...run }) => run),
      login: this.login,
      workerBusy: this.recoveryTaskActive || this.processing || Boolean(this.browser.manualProcess),
      ...(this.settings ? { config: this.settings } : {})
    };
  }
  persist() {
    const snapshot = structuredClone(this.runs);
    this.persistChain = this.persistChain.then(() => atomicWrite(path.join(this.dataDir, 'runs.json'), snapshot));
    return this.persistChain;
  }
  async change() { await this.persist(); this.emit('change', this.state()); }
  async start({ draft, config, mode = 'TEST', confirmation, media, retryOf = null }) {
    if (this.recoveryTaskActive || this.maintenance || this.active || this.login.running || this.processing || this.browser.manualProcess) throw new Error('A run or login check is already active. Close any manual sign-in window before continuing.');
    if (mode !== 'TEST' && mode !== 'LIVE') throw new Error('Invalid run mode.');
    if (mode === 'LIVE' && confirmation !== 'POST') throw new Error('Type POST to authorize this live run.');
    const ordered = [...draft.selected];
    const run = {
      id: randomUUID(), createdAt: new Date().toISOString(), mode, confirmedLive: mode === 'LIVE' && confirmation === 'POST',
      status: 'running', config: structuredClone(config), captions: structuredClone(draft.captions), media: structuredClone(media), retryOf,
      mediaByPlatform: Object.fromEntries(ordered.map(id => [id, mediaFor(draft, media, id).map(m => m.id)])),
      items: ordered.map(id => ({ id, status: 'queued', message: 'Waiting in queue', screenshots: [], submitting: false }))
    };
    this.runs.unshift(run);
    if (this.runs.length > 30) this.runs = this.runs.filter((r, i) => i < 30 || r.items.some(item => item.status === 'uncertain'));
    await this.change();
    this.process(run).catch(error => this.emit('workerError', error));
    return run;
  }
  async control(action, expectedRunId, expectedItemId) {
    const run = this.active;
    if (!run) throw new Error('There is no active run.');
    if (expectedRunId && run.id !== expectedRunId) throw new Error('That activity is no longer active. No other run was stopped.');
    if (action === 'pause' && run.status === 'running') run.status = 'pausing';
    else if (action === 'resume' && run.status === 'paused') run.status = 'running';
    else if (action === 'continue' && run.status === 'attention') {
      const item = run.items.find(i => i.status === 'attention' && (!expectedItemId || i.id === expectedItemId));
      if (!item) throw new Error('No destination is waiting to continue.');
      item.failureMessage ||= item.message; item.status = 'queued'; run.status = 'running';
    } else if (action === 'done' && run.status === 'awaiting_manual') {
      const item = run.items.find(i => i.status === 'awaiting_manual');
      item.status = 'posted'; item.finishedAt = new Date().toISOString(); item.message = 'Update confirmed by operator.';
      run.status = run.pauseAfterManual ? 'paused' : 'running';
      delete run.pauseAfterManual;
      try { await this.snapshot(run, item, await this.browser.page(item.id), 'operator-confirmed'); } catch { /* Operator confirmation remains authoritative. */ }
    } else if (action === 'kill') {
      run.status = 'stopping'; run.confirmedLive = false; run.killRequested = true;
      for (const item of run.items) {
        if (['queued', 'attention'].includes(item.status)) { item.status = 'skipped'; item.message = 'Stopped before this destination started.'; }
        if (item.status === 'awaiting_manual') { item.status = 'uncertain'; item.message = 'Stopped. Check the existing assisted update before retrying.'; }
      }
      if (this.runController?.runId === run.id) this.runController.controller.abort(new InterventionError('Stopped by operator. No further publication actions are allowed.'));
    } else if (action === 'stop') {
      run.status = 'stopping';
      for (const item of run.items) {
        if (item.status === 'queued' || item.status === 'attention') { item.status = 'skipped'; item.message = 'Stopped by operator.'; }
        if (item.status === 'awaiting_manual') { item.status = 'uncertain'; item.message = 'Assisted update stopped. Check the platform to see whether changes were saved.'; }
      }
    } else throw new Error('That action is not available in the current state.');
    await this.change();
    if (run.status === 'running' || run.status === 'stopping') {
      if (this.processing) this.pendingKick = run;
      else this.process(run).catch(error => this.emit('workerError', error));
    }
  }
  async resolve(runId, id, resolution, proof) {
    if (!['posted', 'failed', 'skipped'].includes(resolution)) throw new Error('Invalid resolution.');
    const run = this.runs.find(r => r.id === runId);
    const item = run?.items.find(i => i.id === id && (i.status === 'uncertain' || (i.status === 'posted' && resolution === 'posted' && proof)));
    if (!item) throw new Error('Only an uncertain result can be resolved manually.');
    const alreadyPosted = item.status === 'posted';
    let publication;
    if (proof && resolution === 'posted') {
      if (id === 'whatsapp') {
        const expected = run.config?.platforms.whatsapp;
        if (!expected || proof.channelUrl !== expected.channelUrl || proof.channelName !== expected.channelName || !/^[A-Za-z0-9_-]{8,80}$/.test(proof.updateId || '')) throw new Error('The WhatsApp verification record does not match this run.');
        publication = { updateId: proof.updateId, channelName: expected.channelName, channelUrl: expected.channelUrl };
      } else {
        const url = publicationUrl(id, proof.postUrl);
        if (!url || (id === 'telegram' && !url.startsWith(run.config?.platforms.telegram?.channelUrl + '/'))) throw new Error('Use a native publication permalink for this destination.');
        publication = { postUrl: url };
      }
      publication.verifiedBy = 'read_only_recheck'; publication.verifiedAt = new Date().toISOString();
    }
    item.status = resolution;
    item.message = `Operator verified outcome: ${resolution === 'failed' ? 'not published; may retry' : resolution}.`;
    if (publication) { item.publication = publication; item.message = 'Published; verified against the existing platform record. No repost was performed.'; }
    if (['completed', 'completed_with_errors'].includes(run.status)) run.status = run.items.some(i => ['failed', 'uncertain', 'needs_setup'].includes(i.status)) ? 'completed_with_errors' : 'completed';
    await this.change();
  }
  async snapshot(run, item, page, label, errorHtml = false, target = page) {
    if (item.id === 'whatsapp') {
      if (errorHtml) return;
      const expected = (run.config || this.settings)?.platforms.whatsapp?.channelName;
      const heading = page.getByTestId('conversation-panel-wrapper').getByTestId('conversation-info-header-chat-title');
      if (!expected || await heading.count() !== 1 || (await heading.innerText()).trim() !== expected) return;
      if (target === page) target = page.getByTestId('conversation-header');
    }
    if (item.id === 'telegram') {
      if (errorHtml) return;
      const expected = (run.config || this.settings)?.platforms.telegram?.channelName;
      const surface = page.locator('#column-center .chat.active'), heading = surface.locator('.topbar .user-title .peer-title');
      if (!expected || await heading.count() !== 1 || (await heading.innerText()).trim() !== expected) return;
      if (target === page) target = surface.locator('.topbar');
    }
    const dir = path.join(this.dataDir, 'logs', run.id);
    await fs.mkdir(dir, { recursive: true });
    const filename = `${item.id}-${Date.now()}-${label}.png`;
    if (target !== page) {
      await target.evaluate(composer => {
        for (const element of document.querySelectorAll('body *')) {
          if (!composer.contains(element) && !element.contains(composer) && ['fixed', 'sticky'].includes(getComputedStyle(element).position)) element.setAttribute('data-studio-capture-overlay', '');
        }
      });
    }
    try {
      await target.screenshot({ path: path.join(dir, filename), ...(target === page ? { fullPage: false } : { style: '[data-studio-capture-overlay]{visibility:hidden!important}' }), timeout: 10000 });
    } finally {
      if (target !== page) await page.locator('[data-studio-capture-overlay]').evaluateAll(elements => elements.forEach(element => element.removeAttribute('data-studio-capture-overlay'))).catch(() => {});
    }
    item.screenshots.push({ label, url: `/artifacts/${run.id}/${filename}` });
    if (errorHtml) await fs.writeFile(path.join(dir, filename.replace('.png', '.html')), await page.content(), { mode: 0o600 });
    await this.change();
  }
  async log(run, item, message) {
    const dir = path.join(this.dataDir, 'logs', run.id);
    await fs.mkdir(dir, { recursive: true });
    await fs.appendFile(path.join(dir, 'actions.jsonl'), `${JSON.stringify({ time: new Date().toISOString(), platform: item.id, message })}\n`, { mode: 0o600 });
    item.message = message;
    await this.change();
  }
  async reportRecovery(run, item, event) {
    const current = this.recoveryLog.state();
    if (!current || current.runId !== run.id || current.itemId !== item.id || (event.phase === 'detected' && current.status !== 'running')) this.recoveryLog.begin({ problem: event.problem || event.message || 'Automation navigation failed.', runId: run.id, itemId: item.id });
    const action = event.action && typeof event.action === 'object' ? [event.action.type, event.action.direction].filter(Boolean).join(' ') : event.action;
    const value = this.recoveryLog.report({ ...event, action }); item.recovery = value;
    try { await this.persist(); } catch (error) { this.recoveryLog.report({ phase: 'paused', message: 'The recovery audit could not be saved. No further automatic action is allowed.' }); throw error; }
    return value;
  }
  ownedWhatsAppDraft(config) {
    for (const previous of this.runs) {
      const item = previous.items.find(value => value.id === 'whatsapp'), proof = item?.preparation?.ownedDraft;
      if (previous.mode !== 'TEST' || !proof || item.submitting || !['failed', 'attention', 'skipped'].includes(item.status)) continue;
      if (proof.channelName === config.platforms.whatsapp.channelName && proof.channelUrl === config.platforms.whatsapp.channelUrl) return proof;
    }
  }
  async process(run) {
    if (this.processing) return;
    this.processing = true;
    const runController = new AbortController();
    this.runController = { runId: run.id, controller: runController };
    try {
      for (const channelId of ['whatsapp', 'telegram']) {
        const channelItem = run.items.find(item => item.id === channelId && item.status === 'queued');
        if (!channelItem || run.status === 'stopping') continue;
        await this.log(run, channelItem, `Checking ${channelId === 'whatsapp' ? 'WhatsApp' : 'Telegram'} session, exact channel link and unsent drafts before any destination runs…`);
        let checked;
        try {
          const page = await this.browser.page(channelId);
          checked = await this.loginChecker({ page, id: channelId, config: run.config, requireEmpty: true, ai: this.navigationAI?.state().automatic ? this.navigationAI : undefined, ownedDraftRecovery: channelId === 'whatsapp' ? this.ownedWhatsAppDraft(run.config) : undefined, signal: runController.signal, reportRecovery: event => this.reportRecovery(run, channelItem, event), step: message => this.log(run, channelItem, message) });
        } catch (error) { checked = { status: 'needs_attention', message: error.message }; }
        this.login.items[channelId] = { ...checked, checkedAt: new Date().toISOString() };
        if (checked.status !== 'verified' && run.status !== 'stopping') {
          if (this.recoveryLog.state()?.runId !== run.id) await this.reportRecovery(run, channelItem, { phase: 'detected', problem: checked.message, message: checked.message });
          if (this.recoveryLog.state()?.status === 'running') await this.reportRecovery(run, channelItem, { phase: 'paused', message: 'The session or draft ownership needs review before Gemini can act. No API call was made for an unverified draft.' });
          channelItem.status = 'attention'; channelItem.message = checked.message; run.status = 'attention'; await this.change(); return;
        }
        await this.change();
      }
      while (run.status === 'running' || run.status === 'stopping' || run.status === 'pausing') {
        if (run.status === 'pausing') { run.status = 'paused'; await this.change(); break; }
        const item = run.items.find(i => i.status === 'queued');
        if (!item || run.status === 'stopping') {
          run.status = run.status === 'stopping' ? 'stopped' : run.items.some(i => ['failed', 'uncertain', 'needs_setup'].includes(i.status)) ? 'completed_with_errors' : 'completed';
          run.finishedAt = new Date().toISOString(); run.confirmedLive = false;
          await this.change(); break;
        }
        await this.executeItem(run, item, runController);
      }
    } finally {
      if (this.runController?.runId === run.id) this.runController = null;
      this.processing = false; this.emit('change', this.state());
      this.browser.idle?.({ canClose: () => !this.active && !this.processing && !this.login.running && !this.recoveryTaskActive });
      const pending = this.pendingKick; this.pendingKick = null;
      if (pending && this.active === pending && ['running', 'stopping'].includes(pending.status)) this.process(pending).catch(error => this.emit('workerError', error));
    }
  }
  async executeItem(run, item, runController) {
    delete item.recoveryMessage;
    item.status = 'running'; item.startedAt = new Date().toISOString(); delete item.finishedAt;
    await this.change();
    let page, timer, task;
    const controller = new AbortController();
    const cancel = () => controller.abort(runController.signal.reason);
    runController.signal.addEventListener('abort', cancel, { once: true });
    if (runController.signal.aborted) cancel();
    try {
      const destinationMedia = mediaFor({ mediaByPlatform: run.mediaByPlatform }, run.media, item.id);
      await verifyMediaIntegrity(destinationMedia, this.dataDir);
      page = await this.browser.page(item.id);
      const deadline = destinationMedia.some(media => mediaKind(media) === 'video') ? this.videoDeadline : ['whatsapp', 'telegram'].includes(item.id) ? this.channelDeadline : this.deadline;
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          const error = new Error(`Preparation exceeded ${Math.round(deadline / 1000)} seconds. Inspect the worker browser before continuing.`);
          controller.abort(error); reject(error); Promise.resolve(page?.close?.()).catch(() => {});
        }, deadline);
      });
      task = this.runner({
        page, id: item.id, runId: run.id, config: run.config, caption: run.captions[item.id],
        files: destinationMedia.map(m => path.join(this.dataDir, 'uploads', m.filename)),
        media: destinationMedia, mode: run.mode, confirmedLive: run.confirmedLive, signal: controller.signal,
        navigationAI: this.navigationAI, ai: this.navigationAI?.state().automatic ? this.navigationAI : undefined,
        ownedDraftRecovery: item.id === 'whatsapp' ? this.ownedWhatsAppDraft(run.config) : undefined,
        recordOwnedDraft: async proof => { item.preparation = { ...item.preparation, ownedDraft: proof }; await this.change(); },
        reportRecovery: event => this.reportRecovery(run, item, event),
        canRecoverNavigation: () => !item.submitting && !controller.signal.aborted && ['running', 'pausing'].includes(run.status),
        step: message => { controller.signal.throwIfAborted(); return this.log(run, item, message); },
        snapshot: (label, target = page) => { controller.signal.throwIfAborted(); return this.snapshot(run, item, page, label, false, target); },
        recordPreparation: async details => { controller.signal.throwIfAborted(); item.preparation = { ...details, ...(item.preparation?.ownedDraft ? { ownedDraft: item.preparation.ownedDraft } : {}) }; await this.change(); },
        markSubmitting: async () => { controller.signal.throwIfAborted(); if (run.status === 'stopping') throw new Error('Stopped before publication.'); item.submitting = true; await this.change(); }
      });
      const result = await Promise.race([task, timeout]);
      clearTimeout(timer);
      item.status = typeof result === 'string' ? result : result.status;
      delete item.failureMessage; delete item.recoveryMessage;
      if (result?.publication) item.publication = result.publication;
      item.message = item.status === 'posted' ? 'Published and confirmed by platform.' : 'TEST complete · nothing published.';
      if (item.status !== 'awaiting_manual') item.finishedAt = new Date().toISOString();
    } catch (originalError) {
      clearTimeout(timer);
      let error = originalError;
      if (!item.submitting && page && !page.isClosed()) {
        try { await assertNoChallenge(page); } catch (challenge) { error = challenge; }
      }
      item.status = item.submitting ? 'uncertain' : run.killRequested ? 'skipped' : 'failed';
      const message = error.message.replace(/\u001b\[[0-9;]*m/g, '');
      item.message = item.submitting ? `Publication may have occurred. Verify on the platform before retrying. ${message}` : message;
      const recovery = this.recoveryLog.state();
      if (!recovery || recovery.runId !== run.id || recovery.itemId !== item.id || recovery.status === 'succeeded') {
        this.recoveryLog.begin({ problem: item.message, runId: run.id, itemId: item.id });
        item.recovery = this.recoveryLog.report({ phase: 'paused', message: item.submitting ? 'Publication outcome is uncertain. Gemini will not retry a send or create a duplicate.' : 'This failure has no verified recovery action yet. The problem is preserved for review; Gemini was not called blindly.' });
      }
      item.finishedAt = new Date().toISOString();
      if (!item.submitting && run.status !== 'stopping' && (error instanceof InterventionError || error instanceof NetworkError)) {
        item.failureMessage = item.message;
        item.status = 'attention'; run.status = 'attention';
      }
      if (page && !page.isClosed()) { try { await this.snapshot(run, item, page, 'error', true); } catch { /* Browser may already be gone. */ } }
      await this.log(run, item, item.message);
    }
    runController.signal.removeEventListener('abort', cancel);
    if (item.status === 'posted' && page) {
      try { await this.browser.release?.(item.id); } catch { /* Cleanup cannot downgrade a confirmed publication. */ }
    }
    await this.change();
  }
  async checkLogins(config, selected, saveDetected = async () => {}) {
    if (this.maintenance || this.active || this.login.running || this.processing || this.browser.manualProcess) throw new Error('Finish the current run or login check, and close any manual sign-in window first.');
    if (this.manualLogin && selected.includes(this.manualLogin.platform)) this.manualLogin = null;
    this.login = { running: true, items: { ...this.login.items } }; this.emit('change', this.state());
    try {
      for (const id of selected) {
        this.login.items[id] = { status: 'checking', message: 'Checking connection...' }; this.emit('change', this.state());
        let page;
        try {
          const step = async message => { this.login.items[id].message = message; this.emit('change', this.state()); };
          page = await this.browser.page(id);
          this.login.items[id] = await this.loginChecker({ page, id, config, step });
          if (this.login.items[id].detectedSettings) await saveDetected(id, this.login.items[id].detectedSettings);
        } catch (error) {
          this.login.items[id] = { status: error instanceof NetworkError ? 'network_error' : error instanceof InterventionError ? 'needs_login' : 'verification_failed', message: error.message };
        }
        this.login.items[id].checkedAt = new Date().toISOString();
        if (page && !page.isClosed()) {
          try {
            const record = { id: `login-${randomUUID()}` }, item = { id, screenshots: [] };
            await this.snapshot(record, item, page, 'login-check');
            this.login.items[id].screenshot = item.screenshots[0].url;
          } catch { /* A diagnostic screenshot must not hide the login result. */ }
        }
        if (this.login.items[id].status === 'verified' && page) {
          try { await this.browser.release?.(id); } catch { /* Keep the verified result. */ }
        }
        this.emit('change', this.state());
      }
    } finally {
      this.login.running = false; this.emit('change', this.state());
      this.browser.idle?.({ canClose: () => !this.active && !this.processing && !this.login.running && !this.recoveryTaskActive });
    }
  }
}
