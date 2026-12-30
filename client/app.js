// Social Studio — Created by Mrinal. Copyright (c) 2026 Mrinal.
import { PLATFORMS, DESTINATIONS, countCharacters, parseCaptions, captionLimit, captionLength } from '/shared/platforms.js';
import {setDestinationSelected,dependencyRequirements,resolveDependencyLinks,skipDestination} from '/shared/dependencies.js';
import {captionFacts,captionReviewKey} from '/shared/caption-review.js';
import { freshDraft, workspaceFingerprint, reconcilePublishedDraft, restartChoices, draftFromRun } from '/shared/draft.js';
import {orderPosterFiles} from '/shared/poster-order.js';
import {runTiming} from '/shared/run-timing.js';
import {executionLane,pipelineContinuable} from '/shared/run-pipeline.js';
import { mediaFor, updateDraftMedia, setTextOnly, metadataNeedsReview, TEXT_ONLY_PLATFORMS } from '/shared/media.js';
import { destinationReadiness, setupIssues } from '/shared/readiness.js';
import {mediaKind,mediaSupport,defaultMediaFor,mediaSelectionErrors,UPLOAD_LIMITS} from '/shared/media-capabilities.js';
import {mediaVisual,mediaFacts,mediaTypeLabel,documentPreview,localMediaUrl} from './media-preview.js';
import '/vendor/webawesome/components/button-group/button-group.js';
import '/vendor/webawesome/components/tooltip/tooltip.js';
import '/vendor/webawesome/components/progress-bar/progress-bar.js';
import { lucidePaths } from './icons.js';
import {workspaceShell,composeMarkup,editorMarkup,reviewMarkup,actionbarMarkup,activityHeading,utility} from './workspace-design.js';
import {nativePreview,brandLogo,designIcon} from './native-preview.js';

const paths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  compose: '<path d="m16 3 5 5-11 11-6 1 1-6Z"/><path d="m14 5 5 5M3 7V4a1 1 0 0 1 1-1h5M21 14v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  settings: '<path d="m9 3-.6 2.3-2 .9L4 5.7 2 9l1.7 1.8v2.4L2 15l2 3.3 2.4-.5 2 .9L9 21h6l.6-2.3 2-.9 2.4.5 2-3.3-1.7-1.8v-2.4L22 9l-2-3.3-2.4.5-2-.9L15 3Z"/><circle cx="12" cy="12" r="3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 16-5-5L5 21"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M3 15v5a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-5"/>',
  download: '<path d="M12 3v13m-5-5 5 5 5-5M3 16v4a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-4"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/><path d="m8 12 3 3 5-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  play: '<path d="m8 4 12 8L8 20Z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  refresh: '<path d="M20 7V3l-4 4a8 8 0 1 0 3 10M16 7h4"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  external: '<path d="M14 3h7v7m-1-6-9 9M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5"/>',
  sparkle: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5ZM20 2v4m-2-2h4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  linkedin: '<path d="M5 10v10M5 5v.1M10 20V10m0 4a5 5 0 0 1 9 0v6"/>',
  x: '<path d="M4 3h4l12 18h-4ZM20 3l-7 8M4 21l7-8"/>',
  youtube: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3Z"/>',
  message: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1-5.5A8.5 8.5 0 1 1 21 11.5Z"/><path d="m7 13 3-4 3 4 4-4"/>',
  telegram: '<path d="m21 3-4 18-6-5-4 3 1-6 9-7-11 6-4-2Z"/>',
  whatsapp: '<path d="M20 11.5a8 8 0 0 1-12 7L3 20l1.5-5a8 8 0 1 1 15.5-3.5Z"/><path d="m8 7 2 3-1 1c1 2 2 3 4 3l1-1 3 2c-1 3-4 2-7 0S6 8 8 7Z"/>',
  logout: '<path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4m6-14 5 5-5 5M8 12h12"/>'
};
const icon = (name, cls = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${cls}">${lucidePaths[name] || paths[name] || paths.info}</svg>`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
history.scrollRestoration='manual';
const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const blankCaptions = () => Object.fromEntries(PLATFORMS.map(p => [p.id, '']));
let draft;
try { draft = JSON.parse(localStorage.getItem('mrinal.social-studio.draft')); } catch { /* Storage may be unavailable in private browsing. */ }
draft = { captions: blankCaptions(), selected: [], mediaIds: [], ...draft };
draft.captions = { ...blankCaptions(), ...draft.captions };
draft.selected = Array.isArray(draft.selected) ? draft.selected.filter(id => DESTINATIONS.some(p => p.id === id)) : [];
draft.mediaIds = Array.isArray(draft.mediaIds) ? draft.mediaIds : [];
draft.textOnlyPlatforms=Array.isArray(draft.textOnlyPlatforms)?draft.textOnlyPlatforms:[];
draft.mediaByPlatform = draft.mediaByPlatform && typeof draft.mediaByPlatform === 'object' && !Array.isArray(draft.mediaByPlatform) ? draft.mediaByPlatform : {};
draft.selected=draft.selected.filter(id=>draft.captions[id]?.trim());
let theme = 'dark';
try { theme = localStorage.getItem('mrinal.social-studio.theme') || 'dark'; } catch { /* Use system appearance. */ }
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const SNIPPETS_KEY = 'goc.social-studio.snippets.v1';
const DEFAULT_SNIPPETS = [
  { label: 'GATE CS 2027', text: '\n\n#GATECS2027 #GOClasses #GATE2027' },
  { label: 'AIMT CTA', text: '\n\nRegister for free AIMT: https://www.goclasses.in' },
  { label: 'Join Telegram', text: '\n\nJoin GO Classes Telegram for daily updates & PDFs.' }
];
function loadSnippets() {
  try { const raw = JSON.parse(localStorage.getItem(SNIPPETS_KEY) || 'null'); if (Array.isArray(raw) && raw.length) return raw.filter(x => x && typeof x.label === 'string' && typeof x.text === 'string').slice(0, 10); } catch {}
  return DEFAULT_SNIPPETS;
}
function saveSnippets(list) { localStorage.setItem(SNIPPETS_KEY, JSON.stringify(list.slice(0, 10))); }
let healthDialogOpen = false;
async function openStorageDialog() {
  const keep = (draft.mediaIds || []).join(',');
  const renderStorage = async (existing = null) => {
    const data = existing || await api('/api/storage' + (keep ? '?keep=' + encodeURIComponent(keep) : ''));
    const c = data.categories || {};
    const total = Math.max(1, data.totalBytes || 0);
    const pct = b => Math.max(b > 0 ? 2 : 0, Math.round((b / total) * 100));
    const st = data.settings || {};
    const body = `
      <div class="hc-summary">
        <span class="hc-pill">Total data: ${bytes(data.totalBytes || 0)}</span>
        <span class="hc-pill ok">Reclaimable: ${bytes(data.reclaimableBytes || 0)}</span>
        ${st.lastCleanedAt ? '<span class="hc-pill">Last cleaned: ' + escape(new Date(st.lastCleanedAt).toLocaleDateString()) + '</span>' : ''}
      </div>
      <div class="storage-bar" aria-hidden="true">
        <span class="storage-seg uploads" style="width:${pct(c.uploads?.bytes||0)}%"></span>
        <span class="storage-seg logs" style="width:${pct(c.logs?.bytes||0)}%"></span>
        <span class="storage-seg cache" style="width:${pct(c.browserCache?.bytes||0)}%"></span>
        <span class="storage-seg sessions" style="width:${pct(c.browserSessions?.bytes||0)}%"></span>
      </div>
      <div class="storage-grid">
        <div><span class="storage-dot" style="background:#517DFF"></span><strong>Uploaded media</strong> <span class="muted">(${c.uploads?.files||0} files · ${bytes(c.uploads?.reclaimableBytes||0)} reclaimable)</span></div>
        <div class="row"><span class="tabular">${bytes(c.uploads?.bytes||0)}</span><button type="button" class="button small subtle" data-clean-scope="uploads">Clean old</button></div>
      </div>
      <div class="storage-grid">
        <div><span class="storage-dot" style="background:#F4C47D"></span><strong>Screenshots &amp; logs</strong> <span class="muted">(${c.logs?.files||0} files · keeps last 10 runs)</span></div>
        <div class="row"><span class="tabular">${bytes(c.logs?.bytes||0)}</span><button type="button" class="button small subtle" data-clean-scope="logs">Clean</button></div>
      </div>
      <div class="storage-grid">
        <div><span class="storage-dot" style="background:#FF9B9B"></span><strong>Chromium cache</strong> <span class="muted">(safe — keeps all logins &amp; cookies)</span></div>
        <div class="row"><span class="tabular">${bytes(c.browserCache?.bytes||0)}</span><button type="button" class="button small subtle" data-clean-scope="browserCache" ${workerBusy()?'disabled':''}>Clear cache</button></div>
      </div>
      <div class="storage-grid">
        <div><span class="storage-dot" style="background:#8BD7B3"></span><strong>Saved browser logins</strong> <span class="muted">(protected · never auto-deleted)</span></div>
        <div class="tabular">${bytes(c.browserSessions?.bytes||0)}</div>
      </div>
      <div class="storage-controls">
        <label class="row"><input type="checkbox" id="st-auto" ${st.autoClean!==false?'checked':''}> Auto-prune old files on startup</label>
        <label class="row">Keep uploads <select id="st-days"><option value="7" ${st.uploadRetentionDays===7?'selected':''}>7 days</option><option value="14" ${st.uploadRetentionDays===14?'selected':''}>14 days</option><option value="30" ${st.uploadRetentionDays===30?'selected':''}>30 days</option><option value="0" ${st.uploadRetentionDays===0?'selected':''}>Forever</option></select></label>
      </div>
      <p class="muted tiny" style="margin-top:10px">Tip: Run <code>npm run package:clean</code> in Terminal to export a &lt;1.5 MB clean ZIP (excludes <code>node_modules</code> &amp; <code>data</code>).</p>
    `;
    showDialog('Storage & Space Manager', body, '<button class="button" data-dialog-close>Close</button><button class="button primary" id="st-clean-all">Free all safe space</button>');
    modal.querySelector('#st-clean-all')?.addEventListener('click', async () => {
      const res = await api('/api/storage/clean', { method: 'POST', body: { scope: 'all', keepMediaIds: draft.mediaIds || [] } });
      toast('Freed ' + bytes(res.freedBytes) + ' (' + res.removedFiles + ' items removed).');
      await renderStorage(res.storage);
    });
    modal.querySelectorAll('[data-clean-scope]').forEach(btn => btn.addEventListener('click', async () => {
      const res = await api('/api/storage/clean', { method: 'POST', body: { scope: btn.dataset.cleanScope, keepMediaIds: draft.mediaIds || [] } });
      toast('Freed ' + bytes(res.freedBytes) + '.');
      await renderStorage(res.storage);
    }));
    const saveSt = async () => {
      await api('/api/storage/settings', { method: 'PUT', body: { autoClean: modal.querySelector('#st-auto').checked, uploadRetentionDays: Number(modal.querySelector('#st-days').value) } });
      toast('Storage retention policy saved.');
    };
    modal.querySelector('#st-auto')?.addEventListener('change', saveSt);
    modal.querySelector('#st-days')?.addEventListener('change', saveSt);
  };
  await renderStorage();
}

function openCommandPalette() {
  const actions = [
    { label: 'Compose new post', hint: '⌘1', run: () => navigate('compose') },
    { label: 'Review post & previews', hint: '⌘2', run: () => preview() },
    { label: 'Activity & run history', hint: '⌘3', run: () => navigate('activity') },
    { label: 'Connections & accounts', hint: '⌘4', run: () => navigate('settings') },
    { label: 'Run UI Health Check (Read-Only Canary)', hint: '⌘⇧H', run: () => openHealthCheckDialog() },
    { label: 'Open Storage & Space Manager', hint: '⌘⇧S', run: () => openStorageDialog() },
    { label: 'Check all platform logins', hint: '', run: () => api('/api/logins', { method: 'POST', body: { selected: PLATFORMS.map(p => p.id) } }).then(() => { navigate('settings'); toast('Checking logins…'); }) },
    { label: 'Toggle Light / Dark theme', hint: '', run: () => { theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('mrinal.social-studio.theme', theme); applyTheme(); toast('Switched to ' + theme + ' theme.'); } }
  ];
  const draw = (q = '') => {
    const filtered = actions.filter(a => a.label.toLowerCase().includes(q.toLowerCase()));
    const list = modal.querySelector('#cmd-results');
    if (!list) return;
    list.innerHTML = filtered.map((a, i) => '<button type="button" class="cmd-item" data-cmd-idx="' + i + '"><span>' + escape(a.label) + '</span>' + (a.hint ? '<span class="keyhint">' + escape(a.hint) + '</span>' : '') + '</button>').join('') || '<p class="muted">No matching commands.</p>';
    list.querySelectorAll('[data-cmd-idx]').forEach(el => el.addEventListener('click', () => { const fn = filtered[Number(el.dataset.cmdIdx)]?.run; modal.close(); fn?.(); }));
  };
  showDialog('Quick Actions', '<label class="search"><input id="cmd-input" placeholder="Type a command…" autofocus></label><div id="cmd-results" class="cmd-list"></div>', '<button class="button" data-dialog-close>Close</button>');
  draw('');
  const inp = modal.querySelector('#cmd-input');
  inp?.focus();
  inp?.addEventListener('input', e => draw(e.target.value));
  inp?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); modal.querySelector('#cmd-results .cmd-item')?.click(); } });
}

async function openHealthCheckDialog(existingData = null) {
  healthDialogOpen = true;
  const data = existingData || await api('/api/health-check');
  const hc = data.healthCheck || state.healthCheck || {};
  const sel = data.selectors?.platforms || {};
  const items = Object.values(hc.items || {});
  const statusPill = st => { const m = { ok: ['ok', 'OK'], healed: ['healed', 'Auto-Healed'], warning: ['warn', 'Warning'], checking: ['healed', 'Checking…'], queued: ['', 'Queued'], error: ['error', 'Error'] }; const [c, t] = m[st] || ['', st || 'Idle']; return '<span class="hc-pill ' + c + '">' + escape(t) + '</span>'; };
  const summary = hc.summary ? '<div class="hc-summary"><span class="hc-pill">Total ' + hc.summary.total + '</span><span class="hc-pill ok">OK ' + hc.summary.ok + '</span><span class="hc-pill healed">Healed ' + hc.summary.healed + '</span><span class="hc-pill warn">Warn ' + hc.summary.warning + '</span><span class="hc-pill error">Error ' + hc.summary.error + '</span></div>' : '';
  const rows = items.length ? items.map(item => { const checks = Object.entries(item.checks || {}).map(([slot, c]) => '<span class="hc-pill ' + escape(c.status) + '">' + escape(slot) + ': ' + escape(c.status) + (c.source === 'generalized' ? ' ★' : '') + '</span>').join(''); return '<div class="hc-row"><div class="hc-row-head"><strong>' + escape(item.name) + '</strong>' + statusPill(item.status) + '</div><div class="muted">' + escape(item.message || '') + '</div><div class="hc-badges">' + checks + '</div>' + (sel[item.id] ? '<div><button class="button small subtle" type="button" data-reset-selectors="' + escape(item.id) + '">Reset overrides</button></div>' : '') + '</div>'; }).join('') : '<p class="muted">Inspects all 6 platforms in read-only mode (login, composer, file input, caption, post button) and hot-reloads healed selectors into the live server without restarting. Nothing is ever posted.</p>';
  showDialog('UI Health Check (Read-Only Canary)', summary + rows, '<button class="button" data-dialog-close>Close</button>' + (hc.running ? '<button class="button danger" id="hc-stop">Stop</button>' : '<button class="button primary" id="hc-start">Start canary check</button>'));
  modal.addEventListener('close', () => { healthDialogOpen = false; }, { once: true });
  modal.querySelector('#hc-stop')?.addEventListener('click', async () => { await api('/api/health-check/stop', { method: 'POST' }); await openHealthCheckDialog(); });
  modal.querySelector('#hc-start')?.addEventListener('click', async () => { await api('/api/health-check', { method: 'POST', body: {} }); toast('UI Health Check started (read-only).'); await openHealthCheckDialog(); });
  modal.querySelectorAll('[data-reset-selectors]').forEach(el => el.addEventListener('click', async () => { await api('/api/selectors/' + el.dataset.resetSelectors, { method: 'DELETE' }); toast('Overrides reset for ' + el.dataset.resetSelectors); await openHealthCheckDialog(); }));
}
function applyTheme() { document.documentElement.dataset.theme = theme === 'system' ? systemTheme.matches ? 'dark' : 'light' : theme; document.documentElement.classList.toggle('wa-dark', document.documentElement.dataset.theme === 'dark'); document.documentElement.classList.toggle('wa-light', document.documentElement.dataset.theme === 'light'); document.querySelector('meta[name="theme-color"]').content = document.documentElement.dataset.theme === 'dark' ? '#101318' : '#f7f8fa'; }
applyTheme(); systemTheme.addEventListener('change', applyTheme);
let state = { config: null, media: [], runs: [], login: { running: false, items: {} }, protected: false };
let view = 'settings';
let recoveryHelpDialog=null,recoveryHelpSelection=null,recoveryHelpContext=null,recoveryHelpRequestId=null,recoveryHelpLoading=false,recoveryHelpSubmitting=false,recoveryHelpGeneration=0,recoveryHelpError='';
let captionTab = 'linkedin';
const design={utility:'',mobilePreview:false,device:'phone',channelEditor:false,more:false,modeMenu:false,reviewId:'linkedin',activityFilter:'all',activitySearch:''};
let mode = 'TEST'; // Never restore LIVE mode from storage or server state.
let connected = false;
let events, pollTimer, saveTimer, sending = false, uploading = false, reviewValid = false;
let pendingMedia = [], mediaPreviewIndex = 0;
let cleaningMedia = null, lastMediaOrder = null;
let liveMetadataConsent={},captionConsent=null;
let remoteReadiness = null, reviewDraft = null, reviewBlocked = [], readinessTimer, readinessVersion = 0;
const platformPreviewIndex = {};
const runExpansion = new Map();
const disclosureExpansion = new Map();
function disclosure(id, label, body, open = false, cls = '') {
  return `<details class="disclosure ${cls}" data-disclosure="${escape(id)}" ${disclosureExpansion.get(id) ?? open ? 'open' : ''}><summary>${escape(label)}${icon('chevron')}</summary><div class="disclosure-content">${body}</div></details>`;
}
document.addEventListener('toggle', event => {
  const el = event.target;
  if (el.matches?.('details[data-disclosure]') && el.isConnected) disclosureExpansion.set(el.dataset.disclosure, el.open);
}, true);
const selectedMedia = () => draft.mediaIds.map(id => state.media.find(m => m.id === id)).filter(Boolean);
const composerMedia = () => [...selectedMedia(), ...pendingMedia];
const platformMedia = id => mediaFor(draft, selectedMedia(), id);
const readiness = () => remoteReadiness || destinationReadiness(draft, selectedMedia(), state.config, state.login.items, () => 0, state.runs);
const runnableIds = () => draft.selected.filter(id => readiness()[id]?.ready);
function renderReadiness() {
  const ready = readiness();
  document.querySelectorAll('[data-destination]').forEach(el=>{const selected=draft.selected.includes(el.dataset.destination);el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',String(selected));});
  document.querySelectorAll('[data-destination-status]').forEach(el => { const id = el.dataset.destinationStatus; el.textContent = !draft.selected.includes(id) ? '' : ready[id]?.ready ? 'Ready' : 'Needs attention'; el.classList.toggle('error-text', draft.selected.includes(id) && !ready[id]?.ready); });
  document.querySelectorAll('[data-editor-readiness]').forEach(el => { const item = ready[el.dataset.editorReadiness]; if(!item)return; el.className = 'destination-readiness blocked'; el.hidden = item.ready || !draft.selected.includes(el.dataset.editorReadiness); el.innerHTML = item.ready ? '' : `${icon('info')}<div><strong>Fix before running</strong><ul>${item.errors.map(error => `<li>${escape(error)}</li>`).join('')}</ul></div>`; });
  document.querySelectorAll('[data-caption-tab]').forEach(el => { el.classList.toggle('needs-fix', draft.selected.includes(el.dataset.captionTab) && !ready[el.dataset.captionTab]?.ready); });
  const issues=document.querySelector('[data-review-issues]');if(issues)issues.innerHTML=designReviewIssues();
  document.querySelectorAll('[data-preview-destination]').forEach(row=>{const signal=row.querySelector('.signal'),id=row.dataset.previewDestination;if(signal){signal.classList.toggle('warn',!ready[id]?.ready);signal.innerHTML=designIcon(ready[id]?.ready?'circle-check':'circle-alert');}});
  const bar = document.querySelector('.actionbar'); if (bar) { const host = document.createElement('div'); host.innerHTML = actionbar(); bar.replaceWith(host.firstElementChild); }
}
async function refreshReadiness() {
  const stamp = JSON.stringify(draft), version = readinessVersion;
  try { const result = await api('/api/readiness', { method: 'POST', body: draft }); if (version === readinessVersion && stamp === JSON.stringify(draft)) { remoteReadiness = result.destinations; renderReadiness(); } } catch { /* Preview repeats this check and reports failures. */ }
}
const verifiedDestinations = () => PLATFORMS.filter(p => state.login.items[p.id]?.status === 'verified').map(p => p.id);
const activeRun = () => state.runs.find(r => ['running', 'pausing', 'paused', 'stopping', 'attention', 'waiting_for_input', 'awaiting_manual'].includes(r.status));
const workerBusy = () => state.workerBusy || Boolean(activeRun()) || state.login.running;
function updateWorkerControls() {
  const busy = workerBusy();
  document.querySelectorAll('[data-only-destination],[data-skip-destination],[data-sync-caption]').forEach(el => { el.disabled = busy; });
}
function manualLoginNotice() {
  const pending=state.manualLogin;if(!pending)return '';
  const busy=state.login.running||Boolean(activeRun()),name=platform(pending.platform)?.name||'Browser';
  return '<section class="manual-signin-notice" role="status"><div><strong>'+escape(name)+' sign-in '+(pending.open?'is open':'is ready to check')+'</strong><p>'+(pending.open?'Finish signing in, then check the saved session.':'The sign-in window is closed. Check the saved session to continue.')+'</p></div><div class="inline-controls"><button type="button" class="button primary small" data-finish-login="check" '+(busy?'disabled':'')+'>'+icon('check')+'Finish sign-in &amp; check</button><button type="button" class="button small" data-finish-login="cancel" '+(busy?'disabled':'')+'>Cancel sign-in</button></div></section>';
}
const platform = id => DESTINATIONS.find(p => p.id === id);
const platformIcon = p => `<span class="platform-icon ${p.icon}">${icon(p.icon)}</span>`;
const bytes = size => size >= 1048576 ? `${(size / 1048576).toFixed(1)} MB` : `${Math.round(size / 1024)} KB`;
const prettyDate = date => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(date));
function toast(message, error = false) {
  const el = document.createElement('div'); el.className = `toast${error ? ' error' : ''}`;
  const close = document.createElement('button'); close.type = 'button'; close.setAttribute('aria-label', 'Dismiss notification'); close.innerHTML = icon('close'); close.onclick = () => el.remove();
  el.append(close, document.createTextNode(message)); document.querySelector('#toasts').append(el);
  const notifications = document.querySelector('#toasts'); while (notifications.children.length > 3) notifications.firstElementChild.remove();
  setTimeout(() => el.remove(), error ? 14000 : 5000);
}
async function api(url, { method = 'GET', body, ...options } = {}) {
  const response = await fetch(url, { method, credentials: 'same-origin', ...(body instanceof FormData ? { body } : body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), ...options });
  let data;
  try { data = await response.json(); } catch { throw new Error(`The worker returned an unreadable response (${response.status}).`); }
  if (response.status === 401 && url !== '/api/login') { showLogin(); throw new Error('Your workspace session expired. Sign in again.'); }
  if (!response.ok) throw new Error(data.error || 'The request failed.');
  return data;
}
// Persist the final route and edits even when the page closes before debounce.
window.addEventListener('pagehide',()=>{try{localStorage.setItem('mrinal.social-studio.draft',JSON.stringify(draft));}catch{/* Normal save status reports unavailable storage. */}});
function saveDraft() {
  captionConsent=null;liveMetadataConsent={};
  reviewValid = false;
  reviewDraft = null; remoteReadiness = null;
  readinessVersion++;
  clearTimeout(readinessTimer); readinessTimer = setTimeout(refreshReadiness, 400);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem('mrinal.social-studio.draft', JSON.stringify(draft)); const el = document.querySelector('#draft-status'); if (el) el.textContent = 'Saved'; }
    catch { const el = document.querySelector('#draft-status'); if (el) el.textContent = 'Unsaved · export to keep'; }
  }, 350);
}
function designContext(){
 return {design,view,draft,captionTab,mode,connected,update:state.update,protected:state.protected,platforms:PLATFORMS,config:state.config,verified:verifiedDestinations().length,busy:workerBusy(),sending,uploading,cleaning:cleaningMedia,reviewValid,reviewDraft,activeRun:activeRun(),
  expanded:id=>disclosureExpansion.get(id)||false,manualLogin:manualLoginNotice,recoveryShortcut,
  destination:platform,account:accountLabel,ready:readiness,runnable:runnableIds,media:platformMedia,composerMedia,mediaFacts,mediaThumb:m=>mediaVisual(m,{compact:true,className:'media-thumb'}),mediaEditor:destinationMediaEditor,assetRow,undoMedia:lastMediaOrder,
  captionReviewBanner:()=>captionReviewBanner(reviewDraft||draft),captionLength,captionLimit,snippets:loadSnippets,editor:captionEditor,preview:designPreview,blockedReview:designReviewIssues};
}
function designPreview(id,editable=false,device=design.device){
 const p=platform(id)||platform('linkedin');
 const identity=state.config?.platforms[id];
 return nativePreview({id,account:identity?.channelName||identity?.companyName||(id==='x'?'GO Classes':accountLabel(p)),handle:state.config?.platforms[id]?.handle||'',caption:draft.captions[id]||'',media:platformMedia(id),device,index:platformPreviewIndex['design'+id]||0,links:[]});
}
function designReviewIssues(){
 const ready=readiness(),id=design.reviewId,errors=ready[id]?.errors||[];
 return (draft.selected.includes(id)&&errors.length?'<div class="notice review-issue"><div><b>'+escape(platform(id)?.name)+' needs attention</b>'+errors.map(error=>'<p>'+escape(error)+'</p>').join('')+'<button class="text-button" data-fix-destination="'+id+'">Edit destination</button></div></div>':'');
}
function refreshDesignPreview(){
 const target=document.querySelector('[data-design-preview]');if(!target)return;const id=target.dataset.designPreview;
 target.innerHTML=designPreview(id,false);
}
function shell() {
 const scroll=document.querySelector('#main')?.scrollTop||0,form=document.querySelector('#settings-form'),edits=form?.dataset.dirty==='true'?[...form.querySelectorAll('[data-edited="true"]')].map(input=>({name:input.name,value:input.value})):[];
 app.innerHTML=workspaceShell(designContext(),page(),actionbar());
 document.querySelector('#main').scrollTop=scroll;
 bindPage();const current=document.querySelector('#settings-form');if(current&&edits.length){current.dataset.dirty='true';for(const edit of edits){const input=[...current.elements].find(input=>input.name===edit.name);if(input){input.value=edit.value;input.dataset.edited='true';}}}renderReadiness();updateWorkerControls();centerCaptionTab();
}

function centerCaptionTab() {
  const tab = document.querySelector(`[data-caption-tab="${captionTab}"]`), tabs = document.querySelector('.caption-tabs');
  if (tab && tabs) tabs.scrollLeft += tab.getBoundingClientRect().left - tabs.getBoundingClientRect().left - tabs.clientWidth / 2 + tab.clientWidth / 2;
}
window.addEventListener('resize', () => requestAnimationFrame(centerCaptionTab), { passive: true });

function page() {
  if (view === 'preview') return previewPage();
  if (view === 'activity') return activityPage();
  if (view === 'settings') return settingsPage();
  return composePage();
}
function footer() { return ''; }
function composePage(){
 return '<input type="file" id="file-input" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,application/pdf,.mp4,.mov,.pdf" multiple hidden '+(uploading?'disabled':'')+'>'+composeMarkup(designContext());
}

function metadataChip(m){
  if(mediaKind(m)!=='image')return `<span class="metadata-chip file-type-chip" title="${m.pending?'Uploading file':'Original file preserved'}">${icon(mediaKind(m)==='video'?'play':'file-text')} ${mediaTypeLabel(m)}</span>`;
  const ai=Boolean(m.metadata?.aiMarkers?.length),origin=ai||m.metadata?.credentials;
  const label=m.pending?'Scanning':m.verification?'Clean':ai?'AI metadata':origin?'Origin metadata':'Clean metadata';
  const detail=m.pending?'Scanning embedded metadata':m.autoCleaned?'Automatically cleaned. Identical pixels, dimensions and compressed image data verified; the original is kept.':origin?'Embedded origin markers found. Click the metadata report for details.':'No embedded origin markers found. Platform AI labels cannot be predicted.';
  return `<span class="metadata-chip ${origin?'origin':m.pending?'pending':'clean'}" title="${detail}">${icon(origin?'info':'check')} ${label}</span>`;
}
function assetRow(m, i) {
  if(mediaKind(m)!=='image')return fileAssetRow(m,i);
  const busy = uploading || Boolean(cleaningMedia), origin = m.metadata?.credentials || m.metadata?.aiMarkers?.length;
  return `<div class="asset ${i === mediaPreviewIndex ? 'previewing' : ''}" data-asset-id="${escape(m.id)}">
    ${!m.pending ? `<button type="button" class="asset-grip" data-drag-media="${m.id}" aria-label="Reorder ${escape(m.name)}" title="Drag to reorder; use arrow keys to move" ${busy ? 'disabled' : ''}>${icon('grip')}</button>` : ''}
    <button class="asset-preview-button" data-media-preview="${i}" aria-label="Preview ${escape(m.name)}" aria-pressed="${i === mediaPreviewIndex}"><img src="${escape(m.url)}" alt=""></button>
    <div class="asset-meta"><div class="asset-name" title="${escape(m.name)}"><span class="asset-number">${i + 1}.</span> ${escape(m.name)}</div><div class="asset-facts">${metadataChip(m)}<small>${m.pending ? `Uploading · ${bytes(m.size)}` : `${m.width} × ${m.height} · ${bytes(m.size)} · ${(m.format || m.filename?.split('.').at(-1) || '').toUpperCase()}`}</small></div>
    ${!m.pending ? `<div class="asset-tools">${origin?`<button type="button" class="text-button clean-action" data-clean-media="${m.id}" ${busy?'disabled':''}>${cleaningMedia===m.id?'Verifying...':'Clean metadata'}</button>`:''}<button type="button" class="text-button" data-metadata="${m.id}" title="View embedded metadata and quality verification">View report</button>${disclosure('asset-' + m.id, 'File actions', `${!m.verification ? origin ? '' : `<button type="button" class="text-button" data-clean-media="${m.id}" ${busy ? 'disabled' : ''}>${cleaningMedia === m.id ? 'Verifying…' : 'Clean metadata'}</button>` : m.sourceId ? `<button type="button" class="text-button" data-restore-media="${m.id}" ${busy ? 'disabled' : ''}>Use original</button>` : ''}<a href="${escape(m.url)}" download="${escape(m.name.replace(/\.[^.]+$/, '') + '.' + (m.format === 'jpeg' ? 'jpg' : m.format || m.filename.split('.').at(-1)))}">Download</a>`, false, 'asset-options')}</div>${!m.preservedOriginal ? '<small class="legacy-media" title="Earlier optimized copy. Reupload the original for lossless preservation.">Optimized copy</small>' : ''}` : ''}</div>
    ${!m.pending ? `<div class="asset-actions"><div class="asset-order-buttons"><button type="button" data-move="${m.id}" data-direction="-1" aria-label="Move image ${i + 1} earlier" ${busy || i === 0 ? 'disabled' : ''}>${icon('up')}<span>Move earlier</span></button><button type="button" data-move="${m.id}" data-direction="1" aria-label="Move image ${i + 1} later" ${busy || i === draft.mediaIds.length - 1 ? 'disabled' : ''}>${icon('down')}<span>Move later</span></button></div><button class="asset-remove" data-remove="${m.id}" aria-label="Remove ${escape(m.name)} from draft" title="Remove from all destinations" ${busy ? 'disabled' : ''}>${icon('close')}<span>Remove</span></button></div>` : ''}</div>`;
}
function fileAssetRow(m,i){
  const busy=uploading||Boolean(cleaningMedia),url=localMediaUrl(m.url),kind=mediaKind(m);
  return `<div class="asset asset-${kind} ${i===mediaPreviewIndex?'previewing':''}" data-asset-id="${escape(m.id)}">${!m.pending?`<button type="button" class="asset-grip" data-drag-media="${escape(m.id)}" aria-label="Reorder ${escape(m.name)}" ${busy?'disabled':''}>${icon('grip')}</button>`:''}<button class="asset-preview-button" data-media-preview="${i}" aria-label="Preview ${escape(m.name)}" aria-pressed="${i===mediaPreviewIndex}">${mediaVisual(m,{compact:true,className:kind==='document'?'file-thumbnail':''})}</button><div class="asset-meta"><div class="asset-name" title="${escape(m.name)}"><span class="asset-number">${i+1}.</span> ${escape(m.name)}</div><div class="asset-facts">${metadataChip(m)}<small>${m.pending?'Uploading · '+bytes(m.size):escape(mediaFacts(m))}</small></div>${!m.pending?`<div class="asset-tools"><a class="text-button" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${kind==='document'?'Open PDF':'Open video'}</a><a class="text-button" href="${escape(url)}" download="${escape(m.name)}">Download</a><small>Original file</small></div>`:''}</div>${!m.pending?`<div class="asset-actions"><div class="asset-order-buttons"><button type="button" data-move="${escape(m.id)}" data-direction="-1" aria-label="Move file ${i+1} earlier" ${busy||i===0?'disabled':''}>${icon('up')}<span>Move earlier</span></button><button type="button" data-move="${escape(m.id)}" data-direction="1" aria-label="Move file ${i+1} later" ${busy||i===draft.mediaIds.length-1?'disabled':''}>${icon('down')}<span>Move later</span></button></div><button class="asset-remove" data-remove="${escape(m.id)}" aria-label="Remove ${escape(m.name)} from draft" title="Remove from all destinations" ${busy?'disabled':''}>${icon('close')}<span>Remove</span></button></div>`:''}</div>`;
}
function changeMediaOrder(ids, message, replacements = {}) {
  const shown = selectedMedia()[mediaPreviewIndex]?.id;
  lastMediaOrder = { ids: [...draft.mediaIds], selections: structuredClone(draft.mediaByPlatform),textOnlyPlatforms:[...(draft.textOnlyPlatforms||[])] };updateDraftMedia(draft,ids,replacements);
  mediaPreviewIndex = Math.max(0, ids.indexOf(shown)); saveDraft(); shell(); if (message) toast(message);
}
function metadataHelp() {
  showDialog('What metadata cleaning checks', '<p>The original file is kept. Cleaning edits metadata containers without re-encoding the picture. It preserves compressed image data, dimensions, colour profiles, transparency and required orientation, then compares decoded pixels and rescans embedded origin markers.</p><p>This does not detect or remove invisible watermarks in pixels, validate a C2PA signature, or predict platform moderation. “No embedded origin metadata found” does not mean “not AI generated.”</p>', '<button class="button primary" data-dialog-close>Got it</button>');
}
async function showMetadata(id) {
  const result = await api(`/api/media/${id}/metadata`), m = result.media;
  state.media = state.media.map(item => item.id === id ? m : item);
  const report = m.metadata, signals = report.credentials || report.aiMarkers.length;
  showDialog('Image metadata report', `<p><strong>${escape(m.name)}</strong><br>${m.width} × ${m.height} · ${bytes(m.size)}</p><dl class="metadata-facts"><dt>Content Credentials</dt><dd>${report.credentials ? 'Present · signature not validated' : 'Not found in embedded data'}</dd><dt>AI-origin markers</dt><dd>${escape(report.aiMarkers.join(', ') || 'None found in embedded data')}</dd><dt>Metadata containers</dt><dd>${escape(report.fields.join(', ') || 'No removable containers found')}</dd><dt>Quality verification</dt><dd>${m.verification ? 'Identical decoded pixels, dimensions and compressed image data' : m.preservedOriginal ? 'Uploaded original kept byte for byte' : 'Earlier optimized copy; reupload the original to preserve its original quality'}</dd></dl><table class="metadata-platforms"><thead><tr><th>Platform</th><th>What this scan can say</th></tr></thead><tbody><tr><td>LinkedIn</td><td>${report.credentials ? 'Content Credentials may be shown.' : 'No embedded C2PA found. Label outcome unknown.'}</td></tr><tr><td>X</td><td>Label outcome unknown.</td></tr><tr><td>YouTube posts</td><td>Community image label outcome unknown; published automatic C2PA guidance covers videos.</td></tr><tr><td>WhatsApp Channel</td><td>Label outcome unknown. Native channel disclosure requirements still apply.</td></tr><tr><td>Telegram Channel</td><td>Label outcome unknown. Embedded metadata checks cannot predict platform labels.</td></tr></tbody></table><p>Pixel watermarks, remote provenance and platform systems are outside this scan. Removing metadata cannot guarantee that AI labels will disappear.</p><p class="metadata-sources"><a href="https://about.fb.com/news/2024/02/labeling-ai-generated-images-on-facebook-instagram-and-threads/" target="_blank" rel="noopener noreferrer">Meta guidance</a> · <a href="https://www.linkedin.com/help/linkedin/answer/a6282984/" target="_blank" rel="noopener noreferrer">LinkedIn Content Credentials</a> · <a href="https://support.google.com/youtube/answer/14328491?hl=en" target="_blank" rel="noopener noreferrer">YouTube guidance</a></p>`, '<button class="button primary" data-dialog-close>Done</button>');
}
function accountLabel(p) {
  const config = state.config?.platforms[p.id];
  if (!config) return p.detail;
  if (config.handle) return `@${config.handle}`;
  if (p.id === 'linkedin') return config.companyName || 'Company page · set up in Connections';
  if (['whatsapp', 'telegram'].includes(p.id)) return config.channelName || 'Set the exact channel in Connections';
  return p.detail;
}
function mediaCarousel(p, images, scope = 'editor') {
  const key=scope+p.id,index=Math.min(platformPreviewIndex[key]||0,Math.max(0,images.length-1));platformPreviewIndex[key]=index;
  if(!images.length)return `<div class="preview-placeholder text-only-placeholder">${icon(p.textOnly?'message':'images')}${p.textOnly?'Text only':'No media selected'}</div>`;
  const current=images[index],kind=mediaKind(current);
  return `<div class="preview-image destination-image destination-${kind}">${kind==='document'?documentPreview(current):mediaVisual(current,{id:scope+'-image-'+p.id,controls:kind==='video'})}${metadataChip(current)}<span class="image-count" id="image-count-${p.id}">${index+1} / ${images.length}</span>${images.length>1?`<div class="preview-nav"><button data-carousel="${p.id}" data-carousel-scope="${scope}" data-carousel-step="-1" aria-label="Previous image">${icon('left')}</button><button data-carousel="${p.id}" data-carousel-scope="${scope}" data-carousel-step="1" aria-label="Next image">${icon('right')}</button></div>`:''}</div><div class="carousel-strip" tabindex="0" aria-label="${escape(p.name)} selected media scroller">${images.map((m,i)=>`<div class="carousel-item"><button class="carousel-thumb ${index===i?'active':''}" data-carousel="${p.id}" data-carousel-scope="${scope}" data-carousel-index="${i}" aria-label="Show selected ${mediaKind(m)==='image'?'image':mediaTypeLabel(m).toLowerCase()} ${i+1}: ${escape(m.name)}" aria-pressed="${index===i}">${mediaVisual(m,{compact:true,className:mediaKind(m)==='document'?'file-thumbnail':''})}<span>${i+1}</span></button>${scope==='editor'?`<button class="carousel-remove" data-remove-destination-media="${p.id}" data-media-id="${m.id}" aria-label="Remove ${escape(m.name)} from ${escape(p.name)}" title="Remove from ${escape(p.name)}">${icon('close')}</button>`:''}</div>`).join('')}</div>`;
}
function destinationMediaEditor(p){
 const available=composerMedia(),images=platformMedia(p.id),ids=images.map(m=>m.id),all=[...images,...available.filter(m=>!ids.includes(m.id))],busy=workerBusy()||uploading||Boolean(cleaningMedia),nonPhotos=all.some(m=>mediaKind(m)!=='image');
 if(!all.length)return '';
 const defaults=defaultMediaFor(p.id,selectedMedia()),errors=mediaSelectionErrors(p.id,images),unsupported=all.filter(m=>!m.pending&&!mediaSupport(p.id,m).supported);
 const picker=all.map(m=>{const chosen=ids.indexOf(m.id),support=mediaSupport(p.id,m),kind=mediaKind(m),limited=kind==='image'&&images.every(item=>mediaKind(item)==='image')&&p.maxImages>1&&chosen<0&&ids.length>=p.maxImages,disabled=busy||m.pending||chosen<0&&(!support.supported||limited);
  return '<div class="media-choice-wrap" data-asset-id="'+escape(m.id)+'"><button class="image-choice '+(chosen>=0?'chosen':'')+' '+(!support.supported&&!m.pending?'unsupported-media':'')+'" data-pick-media="'+p.id+'" data-media-id="'+escape(m.id)+'" aria-pressed="'+(chosen>=0)+'" aria-label="'+escape(p.name+': '+m.name)+'" title="'+escape(m.pending?'Uploading and cleaning':support.reason||m.name)+'" '+(disabled?'disabled':'')+'>'+mediaVisual(m,{compact:true,className:kind==='document'?'file-thumbnail':''}).replace('<img','<img draggable="false"')+'<span class="choice-number">'+(chosen>=0?chosen+1:!support.supported&&!m.pending?'—':'+')+'</span><span class="choice-name">'+escape(m.name)+'</span>'+(kind==='image'?metadataChip(m):'<span class="choice-kind">'+mediaTypeLabel(m)+'</span>')+'</button>'+(chosen>=0&&images.length>1?'<button class="media-choice-grip" data-drag-media="'+escape(m.id)+'" data-drag-platform="'+p.id+'" title="Drag to reorder; arrow keys also work" aria-label="Reorder '+escape(m.name)+'" '+(busy?'disabled':'')+'>'+icon('grip')+'</button>':'')+'</div>';
 }).join('');
 return '<section class="destination-media compact-media" aria-label="'+escape(p.name)+' media"><div class="media-selection-toolbar"><span>'+images.length+' selected</span><div>'+'<button class="button subtle small" data-platform-media-action="'+p.id+'" data-selection-action="inherit" '+(busy||!defaults.length?'disabled':'')+'>'+(nonPhotos?'Use supported':p.maxImages===1?'First photo':all.filter(m=>mediaKind(m)==='image').length>p.maxImages?'First '+p.maxImages+' photos':'All photos')+'</button><button class="button subtle small" data-platform-media-action="'+p.id+'" data-selection-action="clear" '+(busy||!images.length?'disabled':'')+'>'+(p.textOnly?'Text only':'Clear')+'</button></div></div><details class="image-options" open><summary>Choose media</summary><div class="image-picker media-choices" data-drag-surface="'+p.id+'" aria-label="Choose media for '+escape(p.name)+'">'+picker+'</div></details>'+'<div class="media-selection-note">'+(images.length>1?'Drag the grip to reorder. ':'')+'Click a photo to select or deselect.</div>'+(errors.length?'<p class="media-selection-error error-text">'+errors.map(escape).join(' ')+'</p>':'')+(unsupported.length?'<p class="media-support-note">'+[...new Set(unsupported.map(m=>mediaSupport(p.id,m).reason))].map(escape).join(' ')+'</p>':'')+'</section>';
}
function captionEditor(p){return editorMarkup(p,designContext());}

function preparedAutomation() { return ''; }

function liveBanner() { return `<div class="live-banner">${icon('info')} Public posts · confirm with <strong>POST</strong> before publishing.</div>`; }
function actionbar(){return actionbarMarkup(designContext());}
function previewPage(){return reviewMarkup(designContext());}

const statusLabels = { queued: 'Queued', running: 'In progress', dry_run: 'Test complete', posted: 'Published', failed: 'Failed', uncertain: 'Verify outcome', attention: 'Needs attention', waiting_for_input: 'Your turn', awaiting_manual: 'Your turn', needs_setup: 'Choose flow', skipped: 'Skipped' };
function statusBadge(item) {
  const good = ['posted', 'dry_run'].includes(item.status);
  const bad = ['failed', 'uncertain'].includes(item.status);
  const warn = ['attention', 'waiting_for_input', 'awaiting_manual', 'needs_setup'].includes(item.status);
  return `<span class="badge ${bad ? 'bad' : warn ? 'warn' : good ? '' : 'neutral'}">${icon(item.status === 'running' ? 'refresh' : good ? 'check' : warn || bad ? 'info' : 'clock', item.status === 'running' ? 'spin' : '')}${statusLabels[item.status] || item.status}</span>`;
}
function activityPage(){const c=designContext();return '<div class="page">'+activityHeading(c)+(design.utility?'<div class="panel-layout"><div class="activity-content">':'')+'<div id="recovery-progress-host">'+recoveryPanel()+'</div><section class="activity-list"><div class="activity-head"><span>Post</span><span>Destinations</span><span>Result</span><span>Total time</span><span></span></div><div id="activity-runs">'+renderRuns()+'</div></section>'+utility(c)+(design.utility?'</div>':'')+'</div>';}

function runMessage(item) {
  if(item.id==='instagramMusic'&&item.status==='uncertain')return 'Feed is published. Verify its music before retrying.';
  if (['posted', 'dry_run', 'queued'].includes(item.status)) return '';
  if (item.status === 'uncertain') return 'May be published. Verify before retrying.';
  const text = String(item.message || '').split('\n')[0];
  if (/^Instagram (?:found no controls|matched \d+ controls) for /.test(text)) return 'An Instagram control is not ready. Review details before retrying.';
  if (/locator\.|Timeout \d+ms|expected control/i.test(text)) return 'A platform control did not respond. Review details before retrying.';
  return text.length > 160 ? text.slice(0, 157) + '…' : text;
}
function runDetails(run, item) {
  const message = item.message && runMessage(item) !== item.message ? `<p>${escape(item.message)}</p>` : '';
  const preparation = '';
  const links = (item.screenshots || []).map(shot => `<a href="${escape(shot.url)}" target="_blank" rel="noopener noreferrer">${escape(shot.label.replaceAll('-', ' '))} ${icon('external')}</a>`).join('');
  return message || preparation || links ? disclosure('run-' + run.id + '-' + item.id, 'Details', message + preparation + `<div class="run-links">${links}</div>`, false, 'run-evidence') : '';
}
function pipelineProgress(run){
  return '<div class="run-pipeline" aria-label="Parallel posting progress">'+['browser','android'].map(lane=>{
    const items=run.items.filter(i=>executionLane(run,i)===lane),active=items.find(i=>['running','waiting_for_input','awaiting_manual'].includes(i.status)),attention=items.some(i=>['attention','failed','uncertain','needs_setup'].includes(i.status));
    const label=active?(active.status==='running'?platform(active.id)?.name||active.id:'Your turn'):attention?'Needs attention':items.some(i=>i.status==='queued')?'Waiting':'Finished';
    return '<span class="pipeline-lane '+(active?.status==='running'?'is-running':'')+'"><b>'+(lane==='browser'?'Browser':'Phone')+'</b><span>'+escape(label)+'</span></span>';
  }).join('')+'</div>';
}
function renderRuns() {
  if (!state.runs.length) return `<div class="panel empty-state">${icon('activity')}<h2>No runs yet</h2><button class="button primary" data-view="compose">Create a post ${icon('arrow')}</button></div>`;
  const filtered=state.runs.filter(run=>{
    const bad=run.items.some(item=>['failed','uncertain','attention','waiting_for_input','awaiting_manual','needs_setup'].includes(item.status)),published=run.mode==='LIVE'&&run.items.every(item=>['posted','skipped'].includes(item.status));
    return (design.activityFilter==='all'||design.activityFilter==='attention'&&bad||design.activityFilter==='published'&&published||design.activityFilter==='tests'&&run.mode==='TEST')&&Object.values(run.captions||{}).join(' ').toLowerCase().includes(design.activitySearch.toLowerCase());
  });
  if(!filtered.length)return '<div class="empty-state"><p>No matching activity.</p></div>';
  return filtered.map(run => {
    const done = run.items.filter(i => !['queued', 'running', 'attention', 'waiting_for_input', 'awaiting_manual'].includes(i.status)).length;
    const active = activeRun()?.id === run.id;
    const controls = active ? `${(run.status === 'running'||run.pipeline&&!run.pauseRequested&&!run.stopRequested&&run.status!=='stopping') ? `<button class="button small" data-control="pause">${icon('pause')} Pause</button>` : ''}${(run.status === 'paused'||run.pipeline&&run.pauseRequested) ? `<button class="button small" data-control="resume">${icon('play')} Resume</button>` : ''}${(run.pipeline?run.items.some(i=>pipelineContinuable(run,i)):run.status === 'attention') ? `<button class="button primary small" data-control="continue">${icon('refresh')} I’ve fixed it · continue</button>` : ''}<button class="button small" data-kill-run="${run.id}" ${run.status === 'stopping' ? 'disabled' : ''}>${icon('stop')} ${run.status === 'stopping' ? 'Stopping…' : 'Stop now'}</button>` : run.items.some(i => i.status === 'failed') ? `<button class="button small" data-retry="${run.id}" ${workerBusy() ? 'disabled' : ''}>${icon('refresh')} Restart failed</button>` : '';
    const failed = run.items.filter(item => ['failed', 'uncertain', 'attention', 'needs_setup'].includes(item.status));
    const success = run.items.filter(item => ['posted', 'dry_run'].includes(item.status)).length;
    const title = run.captions[run.items[0]?.id]?.split('\n').find(line => line.trim()) || 'Publishing run';
    const timing=runTiming(run);
    const groups=[...new Set(run.items.map(item=>item.id))],thumb=run.media?.[0],result=failed.length?'Needs attention':run.status==='completed'?(run.mode==='LIVE'?'Published':'Test complete'):run.status.replaceAll('_',' ');
    return `<details class="activity-entry run-card" data-run-id="${run.id}" ${runExpansion.get(run.id)??active?'open':''}><summary class="activity-summary"><div class="post-summary"><div class="thumb">${thumb?mediaVisual(thumb,{compact:true}):designIcon('file-text')}</div><div><div class="title">${escape(title)}</div><div class="sub">${run.mode==='LIVE'?'Live run':'Test run'} · ${prettyDate(run.createdAt)}${timing?`<span class="run-total-inline">Total <span data-elapsed-start="${timing.start}" data-elapsed-end="${timing.end}">${elapsed(timing.start,timing.end)}</span></span>`:""}</div></div></div><div class="logo-stack">${groups.slice(0,4).map(brandLogo).join('')}${groups.length>4?'<span class="additional">+'+(groups.length-4)+'</span>':''}</div><div class="state-cell"><span class="pill ${failed.length?'warn':success?'success':''}">${escape(result)}</span><small>${success}/${run.items.length} ${run.mode==='LIVE'?'published':'prepared'}</small></div><span class="time-cell run-total-time" title="Total time including preparation and time waiting for input"><small>Total time</small>${timing?`<span data-elapsed-start="${timing.start}" data-elapsed-end="${timing.end}">${elapsed(timing.start,timing.end)}</span>`:'?'}</span>${designIcon('chevron-down')}</summary><div class="run-detail"><div class="run-actions">${controls}<button class="button small" data-restart-draft="${run.id}" ${workerBusy()||uploading?'disabled':''}>${icon('compose')} Start fresh</button></div>${active&&run.pipeline?pipelineProgress(run):""}<wa-progress-bar class="progress" value="${done / run.items.length * 100}" label="Run progress: ${done} of ${run.items.length}"></wa-progress-bar>${run.items.map(item => {
      const p = platform(item.id);
      return `<div class="run-item">${platformIcon(p)}<div><h3>${p.name}</h3>${runMessage(item) ? `<p>${escape(runMessage(item))}</p>` : ''}${item.recoveryMessage&&item.recoveryMessage!==item.message?`<p class="text-muted">${escape(item.recoveryMessage)}</p>`:''}${item.status === 'uncertain' ? `<div class="inline-controls"><button class="button small" data-resolve="${run.id}" data-platform="${item.id}" data-resolution="posted">Verified published</button><button class="button small" data-resolve="${run.id}" data-platform="${item.id}" data-resolution="failed">Verified not published</button></div>` : ''}${['failed','attention','uncertain','needs_setup'].includes(item.status)?`<button class="text-button item-gemini-help" data-ask-gemini data-gemini-run="${escape(run.id)}" data-gemini-item="${escape(item.id)}">${icon('sparkle')} Get Gemini help</button>`:''}${item.publication?.postUrl ? `<a class="published-link" href="${escape(item.publication.postUrl)}" target="_blank" rel="noopener noreferrer">View post ${icon('external')}</a>` : ''}${runDetails(run, item)}</div><div class="run-item-right">${statusBadge(item)}${item.status === 'failed' ? `<button class="button small retry-one" data-retry="${run.id}" data-retry-platform="${item.id}" ${workerBusy() ? 'disabled' : ''}>${icon('refresh')} Retry ${escape(p.name)}</button>` : ''}${run.pipeline&&pipelineContinuable(run,item)?`<button class="button small" data-control="continue" data-control-run="${run.id}" data-control-item="${item.id}">Continue ${escape(p.name)}</button>`:''}${item.startedAt ? `<span class="run-time" data-elapsed-start="${item.startedAt}" data-elapsed-end="${item.finishedAt || ''}">${elapsed(item.startedAt, item.finishedAt)}</span>` : ''}</div></div>`;
    }).join('')}</div></details>`;
  }).join('');
}

const recoveryPhases={detected:'Problem detected',calling:'Calling Gemini',waiting:'Waiting for Gemini',proposed:'Fix suggested',executing:'Trying the fix',verifying:'Checking the result',succeeded:'Recovered',paused:'Manual help needed',failed:'Recovery stopped'};
function recoveryEvents(recovery){return Array.isArray(recovery?.events)?recovery.events.slice(-20).filter(event=>event&&typeof event==='object'):[];}
function recoveryShortcut(){
 const recovery=state.recovery;if(!recovery)return '';
 const active=recovery.status==='running',label=active?'Recovery in progress':recovery.status==='succeeded'?'Recovery complete':'Recovery needs attention';
 return '<button class="button subtle small recovery-shortcut" data-view="activity" aria-label="Open recovery progress">'+icon(active?'refresh':recovery.status==='succeeded'?'check':'info',active?'spin':'')+'<span>'+label+'</span></button>';
}
function recoveryPanel(){
 const recovery=state.recovery;if(!recovery)return '';
 const events=recoveryEvents(recovery),last=events.at(-1),phase=recovery.phase||'detected',active=recovery.status==='running';
 const latest=key=>[...events].reverse().find(event=>event[key])?.[key];
 const model=recovery.model||latest('model'),fix=recovery.fix||latest('fix'),action=recovery.action||latest('action');
 const apiEvent=[...events].reverse().find(event=>['calling','proposed'].includes(event.phase));
 const providerReply=[...events].reverse().find(event=>event.phase==='proposed'&&event.source==='provider'),cachedReply=[...events].reverse().find(event=>event.phase==='proposed'&&event.source==='cache'),lastCall=events.findLastIndex(event=>event.phase==='calling'),lastCache=events.findLastIndex(event=>event.phase==='proposed'&&event.source==='cache');
 const gemini=phase==='calling'?'Calling Gemini'+(model?' · '+model:''):lastCache>lastCall?'Cached Gemini fix'+(model?' · '+model:'')+' (no new API call)':lastCall>=0&&(providerReply||events.some(event=>event.phase==='proposed'))?'Gemini responded'+(model?' · '+model:''):apiEvent?.message||(phase==='detected'?'Waiting for a navigation check':'No API call recorded');
 const current=phase==='executing'?(action||last?.message||'Trying the permitted navigation step'):phase==='verifying'?(last?.message||'Checking the expected screen'):['succeeded','paused','failed'].includes(phase)?(last?.message||recoveryPhases[phase]):phase==='calling'?'Waiting for Gemini':phase==='proposed'?(action||'Preparing the permitted steps'):(last?.message||'Inspecting the current screen');
 const checkpoints=[['detected','Problem'],['calling','Gemini'],['proposed','Fix'],['executing','Try'],['verifying','Check']];
 const reached=new Set(events.map(event=>event.phase));reached.add(phase);
 const isPractice=recovery.practice===true||recovery.kind==='practice';
 const ready=state.navigationAI?.configured&&state.navigationAI?.enabled&&state.navigationAI?.automatic;
 return '<details '+(disclosureExpansion.get('recovery-summary-'+recovery.id)?'open':'')+' data-disclosure="recovery-summary-'+escape(recovery.id)+'" class="panel recovery-panel" data-recovery-id="'+escape(recovery.id)+'" data-recovery-phase="'+escape(phase)+'" aria-labelledby="recovery-title"><summary class="recovery-summary"><div class="recovery-heading"><div><span class="recovery-symbol">'+icon(active?'refresh':'sparkle',active?'spin':'')+'</span><h2 id="recovery-title">'+(isPractice?'Gemini practice test':'Automatic recovery')+'</h2></div><span class="badge '+(recovery.status==='succeeded'?'':active?'neutral':'warn')+'" data-recovery-state role="status">'+escape(recoveryPhases[phase]||'Recovery update')+'</span>'+icon('chevron')+'</div></summary><div class="recovery-body"><ol class="recovery-checkpoints" aria-label="Recovery stages">'+checkpoints.map(([key,label])=>'<li class="'+(phase===key?'current':reached.has(key)?'reached':'')+'" '+(phase===key?'aria-current="step"':'')+'>'+escape(label)+'</li>').join('')+'</ol><dl class="recovery-fields"><div><dt>Problem</dt><dd data-recovery-problem>'+escape(recovery.problem||'A navigation step needs attention.')+'</dd></div><div><dt>Gemini</dt><dd data-recovery-api>'+escape(gemini)+'</dd></div><div><dt>Suggested fix</dt><dd data-recovery-fix>'+escape(fix||(phase==='detected'||phase==='calling'?'Waiting for a suggestion':'No fix was suggested'))+'</dd></div><div><dt>Currently trying</dt><dd data-recovery-action aria-live="polite">'+escape(current)+'</dd></div></dl>'+(events.length?disclosure('recovery-'+recovery.id,'Recovery log','<ol class="recovery-events">'+events.map(event=>'<li><strong>'+escape(recoveryPhases[event.phase]||'Update')+'</strong><span>'+escape(event.message||event.action||event.fix||'')+'</span>'+(event.fix&&event.fix!==event.message?'<small>Fix: '+escape(event.fix)+'</small>':'')+(event.action&&event.action!==event.message?'<small>Action: '+escape(event.action)+'</small>':'')+'</li>').join('')+'</ol>',false,'recovery-log'):'')+(active&&recovery.canStop?'<div class="recovery-practice-footer"><button class="button small" data-action="recovery-stop">Stop recovery</button></div>':'')+(isPractice?'<div class="recovery-practice-footer"><small>Practice only. No social post is sent.</small>'+(!active?'<button type="button" class="button small" data-action="recovery-test" '+(workerBusy()||!ready?'disabled':'')+'>'+icon('refresh')+' Retry practice test</button>':'')+'</div>':'')+'</div></details>';
}
function renderRecovery(){
 const host=document.querySelector('#recovery-progress-host');if(host){const current=host.querySelector('details[data-disclosure]');if(current)disclosureExpansion.set(current.dataset.disclosure,current.open);const html=recoveryPanel();if(host.dataset.rendered!==html){const main=document.querySelector('#main'),y=main?.scrollTop||0;host.dataset.rendered=html;host.innerHTML=html;if(main)main.scrollTop=y;}}
 const shortcut=document.querySelector('[data-recovery-shortcut]');if(shortcut){const html=recoveryShortcut();if(shortcut.innerHTML!==html)shortcut.innerHTML=html;}
 const ready=state.navigationAI?.configured&&state.navigationAI?.enabled&&state.navigationAI?.automatic;
 document.querySelectorAll('[data-action="recovery-test"]').forEach(button=>{button.disabled=workerBusy()||!ready;});
}
async function startRecoveryPractice(){
 if(workerBusy())return toast('Finish the current activity first.',true);
 const settings=state.navigationAI;if(!settings?.configured||!settings.enabled||!settings.automatic)return toast('Save enabled automatic recovery in Navigation help first.',true);
 const buttons=[...document.querySelectorAll('[data-action="recovery-test"]')];buttons.forEach(button=>button.disabled=true);
 try{await api('/api/navigation-ai/test',{method:'POST',body:{}});if(modal.open)modal.close();await refresh();navigate('activity');}
 catch(error){const status=modal.querySelector('#navigation-ai-status');if(modal.open&&status)status.textContent=error.message;else toast(error.message,true);}
 finally{renderRecovery();}
}

function restartDraftDialog(run){
 if(workerBusy()||uploading)return toast('Stop the current activity or finish the upload first.',true);
 const choices=restartChoices(run),feedChecked=false;
 showDialog('Start a fresh job','<p>Copy captions and photos into a new TEST draft. Old post links are cleared. Published destinations start unchecked.</p><div class="restart-choices">'+choices.map(c=>'<label class="restart-choice"><input type="checkbox" data-restart-choice="'+c.id+'" '+(c.checked?'checked ':'')+(!c.available||c.uncertain||c.id==='instagramStory'&&!feedChecked?'disabled':'')+'><span>'+escape(platform(c.id).name)+'<small>'+(!c.available?'Add a caption in Compose':c.uncertain?'Verify outcome in Activity first':c.id==='instagramStory'?'Requires a new Instagram feed':c.published?'Previously published':'Included in old job')+'</small></span></label>').join('')+'</div><p id="restart-draft-error" class="dialog-error" role="alert"></p>','<button class="button" data-dialog-close>Cancel</button><button class="button primary" id="prepare-restart-draft">Open in Compose</button>');
 const form=modal.querySelector('.restart-choices');form.onchange=()=>{const feed=form.querySelector('[data-restart-choice="instagram"]'),story=form.querySelector('[data-restart-choice="instagramStory"]'),choice=choices.find(c=>c.id==='instagramStory');if(story)story.disabled=!choice.available||choice.uncertain||!feed?.checked;};
 modal.querySelector('#prepare-restart-draft').onclick=()=>{try{if(workerBusy()||uploading)throw Error('Stop the current activity or finish the upload first.');const selected=[...form.querySelectorAll('input:checked:not(:disabled)')].map(el=>el.dataset.restartChoice),next=draftFromRun(run,selected);localStorage.setItem('mrinal.social-studio.previous-draft',JSON.stringify(draft));draft=next;mode='TEST';reviewDraft=null;reviewValid=false;reviewBlocked=[];remoteReadiness=null;lastMediaOrder=null;mediaPreviewIndex=0;captionTab=draft.selected[0]||'linkedin';for(const key of Object.keys(platformPreviewIndex))delete platformPreviewIndex[key];liveMetadataConsent={};saveDraft();modal.close();navigate('compose');toast('Fresh job ready for review. Nothing has been started.');}catch(error){modal.querySelector('#restart-draft-error').textContent=error.message;}};
}
function elapsed(start, end) { const seconds = Math.max(0, Math.round(((end ? new Date(end) : Date.now()) - new Date(start)) / 1000)); return `${Math.floor(seconds / 60)}m ${seconds % 60}s`; }
const recoveryHelpViews=()=>view==='settings'?'connections':['compose','preview','activity'].includes(view)?view:'activity';
const recoveryContextLabel=value=>String(value||'unknown').replaceAll('_',' ');
function recoveryHelpTarget(){return {...(recoveryHelpSelection||{scope:'latest'}),view:recoveryHelpViews()};}
function recoveryHelpCurrent(){const value=state.recoveryAdvice;return value&&value.id===recoveryHelpRequestId?value:null;}
function recoveryHelpReady(){return state.navigationAI?.enabled&&state.navigationAI?.configured;}
function createRecoveryHelpDialog(){
 if(recoveryHelpDialog)return recoveryHelpDialog;
 recoveryHelpDialog=document.createElement('dialog');recoveryHelpDialog.id='recovery-help';recoveryHelpDialog.className='recovery-help-dialog';recoveryHelpDialog.setAttribute('aria-labelledby','recovery-help-title');
 recoveryHelpDialog.innerHTML='<div class="recovery-help-heading"><div>'+icon('sparkle')+'<h2 id="recovery-help-title">Gemini recovery help</h2></div><button class="button subtle round" data-recovery-help-close aria-label="Close Gemini help">'+icon('close')+'</button></div><div class="recovery-help-target"><label class="field"><span>Help with</span><select id="recovery-help-scope" aria-label="Recovery help scope"></select></label><label class="field" id="recovery-help-platform-field" hidden><span>Platform</span><select id="recovery-help-platform" aria-label="Recovery help platform">'+PLATFORMS.map(p=>'<option value="'+p.id+'">'+escape(p.name)+'</option>').join('')+'</select></label></div><div class="recovery-help-context" data-recovery-help-context></div><div class="recovery-help-result" data-recovery-help-result aria-live="polite"></div><p class="recovery-help-note">Shares basic app status only. No captions, images or raw error details.</p><div class="recovery-help-actions"><button class="button" data-recovery-help-cancel hidden>Stop request</button><button class="button primary" data-recovery-help-request>'+icon('sparkle')+' Request fresh steps</button></div><small class="recovery-help-limits">Advice only. Nothing is retried or published. Fresh requests use the normal quota and cooldown limits.</small>';
 recoveryHelpDialog.querySelector('#recovery-help-scope').onchange=async event=>{const scope=event.target.value;recoveryHelpSelection={scope,...(scope==='platform'?{platform:recoveryHelpDialog.querySelector('#recovery-help-platform').value}:scope==='item'?{runId:recoveryHelpSelection.runId,itemId:recoveryHelpSelection.itemId}:{})};recoveryHelpRequestId=null;await loadRecoveryHelpContext();};
 recoveryHelpDialog.querySelector('#recovery-help-platform').onchange=async event=>{recoveryHelpSelection={scope:'platform',platform:event.target.value};recoveryHelpRequestId=null;await loadRecoveryHelpContext();};
 recoveryHelpDialog.addEventListener('close',()=>{recoveryHelpGeneration++;});
 document.body.append(recoveryHelpDialog);return recoveryHelpDialog;
}
function renderRecoveryHelp(){
 document.querySelectorAll('.ask-gemini').forEach(button=>button.classList.toggle('is-working',state.recoveryAdvice?.status==='working'));
 if(!recoveryHelpDialog?.open)return;
 const selection=recoveryHelpSelection||{scope:'latest'},advice=recoveryHelpCurrent(),context=advice?.context||recoveryHelpContext;
 const selector=recoveryHelpDialog.querySelector('#recovery-help-scope'),options='<option value="latest">Current or latest problem</option><option value="app">Social Studio</option><option value="platform">A platform</option>'+(selection.scope==='item'?'<option value="item">Selected activity</option>':'');
 if(selector.innerHTML!==options)selector.innerHTML=options;selector.value=selection.scope;
 const platformField=recoveryHelpDialog.querySelector('#recovery-help-platform-field');platformField.hidden=selection.scope!=='platform';if(selection.platform)recoveryHelpDialog.querySelector('#recovery-help-platform').value=selection.platform;
 const active=state.recoveryAdvice?.status==='working'||recoveryHelpSubmitting;selector.disabled=active;recoveryHelpDialog.querySelector('#recovery-help-platform').disabled=active;
 const contextHost=recoveryHelpDialog.querySelector('[data-recovery-help-context]');
 const contextHtml=recoveryHelpLoading?'<p>'+icon('refresh','spin')+' Checking the app context...</p>':context?'<dl><div><dt>Area</dt><dd>'+escape(context.platform==='app'?'Social Studio':platform(context.platform)?.name||recoveryContextLabel(context.platform))+'</dd></div><div><dt>Problem</dt><dd>'+escape(recoveryContextLabel(context.issue))+'</dd></div><div><dt>State</dt><dd>'+escape(recoveryContextLabel(context.phase))+'</dd></div></dl>':'<p>Choose the area you need help with.</p>';
 if(contextHost.innerHTML!==contextHtml)contextHost.innerHTML=contextHtml;
 const events=Array.isArray(advice?.events)?advice.events:[],latest=events.at(-1),lastCall=[...events].reverse().find(e=>e.phase==='calling'),lastCached=[...events].reverse().find(e=>e.source==='cache');
 const message=recoveryHelpError||advice?.message||(recoveryHelpLoading?'Preparing the context.':!recoveryHelpReady()?'Enable Gemini and configure its key in Connections → Navigation help.':'Request fresh steps for this context.');
 const calling=advice?.status==='working'&&latest?.phase==='calling',hasResponse=advice?.status==='ready';
 const apiLabel=calling?'Calling Gemini'+(lastCall?.model?' · '+lastCall.model:''):lastCached?'Cached advice; no new API call':hasResponse?'Gemini responded'+(advice.model?' · '+advice.model:''):lastCall?'Gemini request finished':null;
 const resultHtml='<p class="recovery-help-status '+(recoveryHelpError?'dialog-error':advice?.status==='working'?'working':'')+'" role="'+(recoveryHelpError?'alert':'status')+'">'+(advice?.status==='working'||recoveryHelpSubmitting?icon('refresh','spin'):icon(hasResponse?'check':'info'))+'<span>'+escape(recoveryHelpSubmitting&&!advice?'Requesting fresh steps...':message)+'</span></p>'+(apiLabel?'<small class="recovery-help-provider">'+escape(apiLabel)+'</small>':'')+(advice?.status==='ready'&&Array.isArray(advice.steps)?'<ol class="recovery-help-steps">'+advice.steps.slice(0,3).map(step=>'<li>'+escape(step)+'</li>').join(''):'');
 const resultHost=recoveryHelpDialog.querySelector('[data-recovery-help-result]');if(resultHost.innerHTML!==resultHtml)resultHost.innerHTML=resultHtml;
 const request=recoveryHelpDialog.querySelector('[data-recovery-help-request]');request.disabled=active||recoveryHelpLoading||!context||!recoveryHelpReady();
 const stop=recoveryHelpDialog.querySelector('[data-recovery-help-cancel]');stop.hidden=state.recoveryAdvice?.status!=='working';stop.disabled=!recoveryHelpRequestId||state.recoveryAdvice?.id!==recoveryHelpRequestId;
}
async function loadRecoveryHelpContext(){
 const generation=++recoveryHelpGeneration;recoveryHelpLoading=true;recoveryHelpContext=null;recoveryHelpError='';renderRecoveryHelp();
 try{const data=await api('/api/recovery-help/context?'+new URLSearchParams(recoveryHelpTarget()));if(generation!==recoveryHelpGeneration)return;const previous=recoveryHelpCurrent();if(previous&&JSON.stringify(previous.context)!==JSON.stringify(data.context))recoveryHelpRequestId=null;recoveryHelpContext=data.context;}
 catch(error){if(generation!==recoveryHelpGeneration)return;recoveryHelpContext=null;recoveryHelpError=error.message;}
 finally{if(generation===recoveryHelpGeneration){recoveryHelpLoading=false;renderRecoveryHelp();}}
}
async function openRecoveryHelp(target){
 createRecoveryHelpDialog();recoveryHelpSelection=target||{scope:'latest'};recoveryHelpRequestId=!target?state.recoveryAdvice?.id||null:null;recoveryHelpContext=!target?state.recoveryAdvice?.context||null:null;recoveryHelpSubmitting=false;recoveryHelpError='';
 if(!recoveryHelpDialog.open)recoveryHelpDialog.showModal();renderRecoveryHelp();
 if(!state.navigationAI)try{state.navigationAI=await api('/api/navigation-ai');}catch{}
 if(recoveryHelpRequestId&&state.recoveryAdvice?.status==='working'){renderRecoveryHelp();return;}
 await loadRecoveryHelpContext();
}
async function requestRecoveryHelp(){
 if(!recoveryHelpReady()||recoveryHelpLoading||state.recoveryAdvice?.status==='working')return;
 recoveryHelpSubmitting=true;recoveryHelpError='';recoveryHelpRequestId=null;renderRecoveryHelp();
 try{const data=await api('/api/recovery-help',{method:'POST',body:{...recoveryHelpTarget(),refresh:true}});recoveryHelpRequestId=data.id;if(data.context)recoveryHelpContext=data.context;await refresh();}
 catch(error){recoveryHelpError=error.message;}
 finally{recoveryHelpSubmitting=false;renderRecoveryHelp();}
}
async function cancelRecoveryHelp(){
 const advice=recoveryHelpCurrent();if(!advice||advice.status!=='working')return;
 await api('/api/recovery-help/cancel',{method:'POST',body:{id:advice.id}});await refresh();
}

async function navigationHelp(){
 const settings=await api('/api/navigation-ai');state.navigationAI=settings;
 showDialog('Navigation help',
  '<form id="navigation-ai-form"><label class="check"><input type="checkbox" name="enabled" '+(settings.enabled?'checked':'')+'> Use Gemini suggestions</label>'+
  '<p>Gemini can suggest a short recovery path when navigation needs help.</p>'+
  '<label class="check"><input type="checkbox" name="automatic" '+(settings.enabled&&settings.automatic?'checked ':'')+(!settings.enabled?'disabled':'')+'> Let Gemini recover navigation automatically</label>'+
  '<small>Checks each bounded step. Pauses if uncertain, busy or quota-limited. Studio keeps the final publishing checks.</small>'+
  '<label class="field"><span>Gemini API key</span><input type="password" name="apiKey" autocomplete="new-password" spellcheck="false" placeholder="'+(settings.configured?'Key configured; leave blank to keep it':'Paste your API key here')+'"></label>'+
  '<small>'+(settings.keySource==='environment'?'Using the environment key on this computer.':'Saved only on this worker computer. Never included in drafts or shared settings.')+'</small>'+
  '<p class="text-muted">Use an eligible free-tier project without billing. Only limited navigation control names are sent. No captions, messages or images. Google may use free-tier data to improve its products.</p>'+
  '<p class="text-muted">At most 2 requests a minute and 10 a day, with cached guidance and cooldowns. Busy models switch once when appropriate, then return to manual help.</p>'+
  '<div class="navigation-practice"><button type="button" class="button small" data-action="recovery-test" '+(workerBusy()||!settings.enabled||!settings.automatic||!settings.configured?'disabled':'')+'>Try Gemini recovery</button><small>Safe practice test. No social post is sent; API limits apply. Save enabled automatic recovery first.</small></div>'+
  '<p><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Get a Gemini API key</a></p><p id="navigation-ai-status" role="status">'+escape(settings.message||'Optional. Local recovery works without Gemini.')+'</p></form>',
  '<button class="button" data-dialog-close>Cancel</button>'+(settings.configured&&settings.keySource!=='environment'?'<button class="button subtle" id="navigation-ai-remove">Remove key</button>':'')+'<button class="button primary" type="submit" form="navigation-ai-form">Save settings</button>');
 const form=modal.querySelector('#navigation-ai-form');
 form.elements.enabled.onchange=()=>{form.elements.automatic.disabled=!form.elements.enabled.checked;if(!form.elements.enabled.checked)form.elements.automatic.checked=false;};
 const save=async body=>{const button=modal.querySelector('[type="submit"]');button.disabled=true;try{state.navigationAI=await api('/api/navigation-ai',{method:'PUT',body});form.elements.apiKey.value='';modal.close();toast('Navigation help saved.');}catch(error){modal.querySelector('#navigation-ai-status').textContent=error.message;}finally{button.disabled=false;}};
 form.onsubmit=event=>{event.preventDefault();const key=form.elements.apiKey.value.trim();save({enabled:form.elements.enabled.checked,automatic:form.elements.enabled.checked&&form.elements.automatic.checked,...(key?{apiKey:key}:{})});};
 const remove=modal.querySelector('#navigation-ai-remove');if(remove)remove.onclick=()=>save({enabled:false,automatic:false,clearKey:true});
}
function navigationAdvice(handoff){
 const ai=handoff?.ai;if(!ai)return '';
 if(ai.status==='loading')return '<p class="navigation-ai-note" role="status">'+icon('refresh','spin')+' Checking navigation options...</p>';
 if(ai.status==='ready'&&Array.isArray(ai.steps))return '<aside class="navigation-ai-advice"><strong>'+icon('sparkle')+' Gemini suggestion</strong><ol>'+ai.steps.slice(0,3).map(step=>'<li>'+escape(step)+'</li>').join('')+'</ol><small>Follow only the relevant navigation step. Leave Save and Share to Studio.</small></aside>';
 return '<p class="navigation-ai-note" role="status">'+escape(ai.message||'Gemini is unavailable. Continue manually using the instructions above.')+'</p>';
}
function settingsPage() {
  const field = (id, key, label, hint = '', placeholder = '') => `<label class="field"><span>${label}</span><input name="${id}.${key}" value="${escape(state.config.platforms[id][key])}" placeholder="${escape(placeholder)}" autocomplete="off" ${/Url$/.test(key) ? 'type="url"' : 'type="text"'}>${hint ? `<small>${hint}</small>` : ''}</label>`;
  const fields = p => p.id === 'x' ? field(p.id, 'handle', 'Account handle', 'Leave blank to detect your signed-in account.', 'your-account') : p.id === 'linkedin' ? field(p.id, 'companyPageUrl', 'Company admin URL') + field(p.id, 'companyName', 'Company name') : p.id.startsWith('youtube') ? field(p.id, 'channelId', 'Channel ID', 'Detected when you check the account.', 'UC…') + field(p.id, 'channelName', 'Channel name') + field(p.id, 'handle', 'Channel handle') : field(p.id, 'channelName', 'Channel name') + field(p.id, 'channelUrl', 'Public channel link', 'Use the channel link, not a group or chat.');
  const c=designContext();
  return `<div class="page ${design.utility?'connection-utility-open':''}"><div class="page-title"><div><h1>Connections</h1><p>Your browser accounts in one macOS workspace.</p></div><div class="page-actions"><button class="button subtle" data-action="navigation-help">${designIcon('sparkles')}Navigation help</button><button class="button primary" data-action="logins" ${workerBusy()?'disabled':''}>${designIcon('refresh-cw')}<span>${state.login.running?'Checking…':'Check logins'}</span></button></div></div><div class="connections-grid"><div><form id="settings-form"><section class="panel"><div class="panel-head"><div><h2>Social accounts</h2><div class="muted">Browser sessions stay on this computer</div></div></div>${PLATFORMS.map(p=>`<section class="connection-account"><div class="connection-card">${brandLogo(p.id)}<div class="spacer"><h3>${p.name}</h3><div class="muted settings-identity">${escape(accountLabel(p))}</div></div><div class="login-status" id="login-status-${p.id}">${loginStatus(p.id)}</div></div>${disclosure('connection-'+p.id,'Account settings',fields(p)+`<button class="button small" type="button" data-manual-login="${p.id}" ${workerBusy()?'disabled':''}>Manual sign-in</button>`,setupIssues(state.config,p.id).length>0,'connection-settings')}</section>`).join('')}</section><div class="settings-footer"><small>Settings are saved on this copy.</small><button class="button primary" type="submit" ${workerBusy()?'disabled':''}>Save connections</button></div></form>${connectionsNext()}</div><aside class="utility-panel"><h2>Workspace tools</h2><p class="utility-intro muted">Browser-only automation for macOS. No Android phone or emulator required.</p><div class="health-row"><h3>Recovery</h3><p>Use Gemini when navigation needs help.</p><button class="button small" data-ask-gemini>${designIcon('sparkles')}Ask Gemini</button></div><div class="health-row"><h3>UI Health Check</h3><p>Test all composers without posting and auto-heal live selectors.</p><button class="button small" data-action="health-check" ${workerBusy()?'disabled':''}>${designIcon('activity')}Run health check</button></div><div class="health-row"><h3>Storage &amp; space</h3><p>Free old uploads, logs, and browser caches without losing logins.</p><button class="button small" data-action="storage-manager">${designIcon('files')}Manage storage</button></div><div class="health-row"><button class="button small" data-action="updates">App updates</button></div></aside></div>${design.utility?utility(c):''}</div>`;
}
function connectionsNext() {
  return `<section class="connections-next"><p id="verified-count">${verifiedDestinations().length} of ${PLATFORMS.length} connected</p><button class="button primary" data-action="continue-compose" ${workerBusy() || !verifiedDestinations().length ? 'disabled' : ''}>Continue to Compose ${icon('arrow')}</button></section>`;
}
function loginStatus(id) {
  const s = state.login.items[id], healthy = s?.status === 'verified', checking = s?.status === 'checking';
  const check = `<button class="button small" type="button" data-check-login="${id}" ${workerBusy() ? 'disabled' : ''}>${icon('refresh')}${s?.status === 'needs_login' ? 'Check again' : 'Check'}</button>`;
  const label = !s ? 'Not checked' : healthy ? 'Connected' : checking ? 'Checking…' : s.status.replaceAll('_', ' ');
  const detected = s?.discoveredId && state.config.platforms[id].channelId !== s.discoveredId ? `<code>${escape(s.discoveredId)}</code><button class="button small" type="button" data-use-channel="${id}" data-channel-id="${escape(s.discoveredId)}">Use this ID</button>` : '';
  const nativeStatus='';
  return `${nativeStatus}<div class="connection-status-row"><${healthy && s.screenshot ? 'a' : 'span'} ${healthy && s.screenshot ? `href="${escape(s.screenshot)}" target="_blank" rel="noopener noreferrer" aria-label="Connected · view verification screenshot"` : ''} class="badge ${healthy ? '' : !s || checking ? 'neutral' : 'warn'}" title="${s?.checkedAt ? 'Checked ' + prettyDate(s.checkedAt) : ''}">${icon(healthy ? 'check' : checking ? 'refresh' : 'info', checking ? 'spin' : '')}${escape(label)}</${healthy && s.screenshot ? 'a' : 'span'}>${check}</div>${s && !healthy ? `<p class="connection-message">${escape(s.message)}</p>${detected}${s.screenshot ? `<a href="${escape(s.screenshot)}" target="_blank" rel="noopener noreferrer" class="muted-link">View screenshot ${icon('external')}</a>` : ''}` : ''}`;
}
function navigate(next) {
  if (view === 'settings' && document.querySelector('#settings-form')?.dataset.dirty === 'true') {
    showDialog('Unsaved connections', '<p>Save your connection changes before leaving, or discard them.</p>', `<button class="button" data-dialog-close>Keep editing</button><button class="button primary" id="discard-settings">Discard &amp; continue</button>`);
    document.querySelector('#discard-settings').onclick = () => { modal.close(); view = next; shell(); };
    return;
  }
  view=next;design.utility='';design.mobilePreview=false;shell();document.querySelector('#main').scrollTop=0;
}
function bindPage() {
  for(const handle of document.querySelectorAll('[data-drag-media]')){
   handle.onpointerdown=event=>{
    if(handle.disabled||event.button!==0)return;event.preventDefault();handle.setPointerCapture(event.pointerId);
    const id=handle.dataset.dragMedia,platformId=handle.dataset.dragPlatform,surface=handle.closest('[data-drag-surface]')||handle.closest('.asset-list'),dragged=handle.closest('[data-asset-id]');let targetId=id,after=false;
    dragged?.classList.add('dragging');
    handle.onpointermove=move=>{
     surface?.querySelectorAll('.drop-before,.drop-after').forEach(el=>el.classList.remove('drop-before','drop-after'));
     const target=document.elementFromPoint(move.clientX,move.clientY)?.closest('[data-asset-id]');
     if(!target||!surface?.contains(target)||target.dataset.assetId===id)return;
     const rect=target.getBoundingClientRect(),from=dragged.getBoundingClientRect(),sameRow=Math.abs(rect.top-from.top)<rect.height/2;
     targetId=target.dataset.assetId;after=sameRow?move.clientX>rect.left+rect.width/2:move.clientY>rect.top+rect.height/2;target.classList.add(after?'drop-after':'drop-before');
     const main=document.querySelector('#main'),bounds=main.getBoundingClientRect();if(move.clientY>bounds.bottom-35)main.scrollTop+=12;else if(move.clientY<bounds.top+35)main.scrollTop-=12;
    };
    const finish=up=>{
     if(handle.hasPointerCapture(up.pointerId))handle.releasePointerCapture(up.pointerId);handle.onpointermove=handle.onpointerup=handle.onpointercancel=null;
     surface?.querySelectorAll('.dragging,.drop-before,.drop-after').forEach(el=>el.classList.remove('dragging','drop-before','drop-after'));
     if(up.type==='pointercancel'||targetId===id||!surface?.contains(document.elementFromPoint(up.clientX,up.clientY)))return;
     const ids=platformId?platformMedia(platformId).map(m=>m.id):[...draft.mediaIds],order=ids.filter(value=>value!==id),index=order.indexOf(targetId);if(index<0)return;order.splice(index+(after?1:0),0,id);
     if(platformId){draft.mediaByPlatform[platformId]=order;saveDraft();shell();}else changeMediaOrder(order,'Image order updated.');
    };handle.onpointerup=handle.onpointercancel=finish;
   };
  }
  // Delegate most events once; only native file/form controls need per-render listeners.
  const file = document.querySelector('#file-input');
  if (file) file.onchange = () => upload(file.files);
  const zone = document.querySelector('#dropzone');
  if (zone) {
    zone.onkeydown = e => { if (e.target===zone&&(e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); file.click(); } };
    zone.onclick=e=>{if(!e.target.closest('button,a,input'))file.click();};
    const drop=zone.closest('[data-file-drop]')||zone;
    drop.ondragover = e => { e.preventDefault(); zone.classList.add('dragover'); };
    drop.ondragleave = () => zone.classList.remove('dragover');
    drop.ondrop = e => { e.preventDefault(); zone.classList.remove('dragover'); upload(e.dataTransfer.files); };
  }
  const form = document.querySelector('#settings-form');
  if (form) {
    form.oninput = e => { form.dataset.dirty = 'true'; e.target.dataset.edited = 'true'; };
    form.onsubmit = async e => {
      e.preventDefault();
      const updated = structuredClone(state.config);
      for (const [key, value] of new FormData(form)) { const [id, field] = key.split('.'); updated.platforms[id][field] = value; }
      try { state.config = await api('/api/config', { method: 'PUT', body: updated }); form.dataset.dirty = 'false'; toast('Connections saved.'); shell(); }
      catch (error) { toast(error.message, true); }
    };
  }
}
async function cleanExistingDraftImages(){
 if(cleaningMedia||uploading||workerBusy()||draft.submission)return;
 const pending=selectedMedia().filter(m=>mediaKind(m)==='image'&&!m.verification&&(m.metadata?.credentials||m.metadata?.aiMarkers?.length));if(!pending.length)return;
 try{for(const item of pending){if(!draft.mediaIds.includes(item.id))continue;cleaningMedia=item.id;shell();const result=await api('/api/media/'+item.id+'/clean',{method:'POST',body:{automatic:true}});state.media.push(result.media);updateDraftMedia(draft,draft.mediaIds.map(id=>id===item.id?result.media.id:id),{[item.id]:result.media.id});}saveDraft();}
 finally{cleaningMedia=null;shell();}
}
async function upload(files) {
  files=orderPosterFiles(files||[]);
  if (uploading || !files?.length) return;
  if (draft.mediaIds.length + files.length > 10) return toast('Choose up to 10 files. Remove a file to add another.', true);
  const kindForFile=file=>['image/jpeg','image/png','image/webp'].includes(file.type)?'image':['video/mp4','video/quicktime'].includes(file.type)?'video':file.type==='application/pdf'?'document':(!file.type||file.type==='application/octet-stream')&&/\.(mp4|mov)$/i.test(file.name)?'video':(!file.type||file.type==='application/octet-stream')&&/\.pdf$/i.test(file.name)?'document':null;
  for(const file of files){const kind=kindForFile(file);if(!kind)return toast(file.name+': choose a JPG, PNG, WEBP, MP4, MOV or PDF.',true);if(file.size>UPLOAD_LIMITS[kind])return toast(file.name+': '+(kind==='image'?'photos':kind==='video'?'videos':'PDFs')+' must be '+Math.round(UPLOAD_LIMITS[kind]/1024/1024)+' MB or smaller.',true);}
  const form = new FormData(); for (const f of files) form.append('images', f);
  pendingMedia = [...files].map((file, index) => ({ id: `pending-${Date.now()}-${index}`, name: file.name, url: URL.createObjectURL(file), size: file.size, kind:kindForFile(file), format:file.name.split('.').at(-1).toLowerCase(), pending: true }));
  mediaPreviewIndex = selectedMedia().length;
  lastMediaOrder = null; uploading = true; shell();
  try { const result = await api('/api/upload', { method: 'POST', body: form }); state.media.push(...(result.sources||[]),...result.media); updateDraftMedia(draft,[...draft.mediaIds,...result.media.map(m=>m.id)]);saveDraft(); toast(`${result.media.every(media=>mediaKind(media)==='image')?(result.media.length===1?'Image ready':'Images ready'):(result.media.length===1?'Media ready':'Media files ready')}.`); }
  catch (error) { toast(error.message, true); }
  finally {
    const temporaryUrls = pendingMedia.map(m => m.url); pendingMedia = []; uploading = false; shell();
    for (const url of temporaryUrls) URL.revokeObjectURL(url);
  }
}
function showDialog(title, body, actions) {
  modal.innerHTML = `<div class="dialog-heading"><h2 id="dialog-title">${title}</h2><button type="button" class="button subtle small dialog-gemini-help" data-ask-gemini>${icon('sparkle')} Ask Gemini</button></div>${body}<div class="dialog-actions">${actions}</div>`;
  if (!modal.open) modal.showModal();
}
function metadataPrompt(proceed,candidate=reviewDraft,library=selectedMedia(),retryRun=null){
 const images=metadataNeedsReview(candidate,library).filter(image=>liveMetadataConsent[image.id]!== (image.fileHash||image.id));
 if(!images.length){proceed();return;}
 showDialog('Clean image metadata?', '<p>Embedded AI-origin metadata is present in '+images.length+' selected image'+(images.length===1?'':'s')+'.</p><ul>'+images.map(m=>'<li>'+escape(m.name)+'</li>').join('')+'</ul><p class="text-muted">Cleaning preserves pixels and dimensions. Platform AI labels are still determined by the platform.</p><p id="metadata-prompt-error" role="alert"></p>', '<button class="button" data-dialog-close>Cancel</button><button class="button" id="metadata-keep">Keep originals</button><button class="button primary" id="metadata-clean-review">Clean &amp; review</button>');
 modal.querySelector('#metadata-keep').onclick=()=>{for(const image of images)liveMetadataConsent[image.id]=image.fileHash||image.id;modal.close();proceed();};
 modal.querySelector('#metadata-clean-review').onclick=async()=>{
  const button=modal.querySelector('#metadata-clean-review');button.disabled=true;button.textContent='Cleaning and verifying...';
  try{
   if(retryRun){draft={...freshDraft(),captions:structuredClone(retryRun.captions),selected:[...candidate.selected],mediaIds:retryRun.media.map(m=>m.id),mediaByPlatform:structuredClone(retryRun.mediaByPlatform||{})};draft.textOnlyPlatforms=TEXT_ONLY_PLATFORMS.filter(id=>draft.mediaByPlatform[id]?.length===0);}
   for(const image of images){const result=await api('/api/media/'+image.id+'/clean',{method:'POST',body:{}});state.media.push(result.media);updateDraftMedia(draft,draft.mediaIds.map(id=>id===image.id?result.media.id:id),{[image.id]:result.media.id});saveDraft();}
   modal.close();await preview();toast('Metadata cleaned. Review the updated images before publishing.');
  }catch(error){modal.querySelector('#metadata-prompt-error').textContent=error.message;button.disabled=false;button.textContent='Clean & review';}
 };
}
function confirmLive(onConfirm, label = 'Publish selected', destinations = draft.selected) {
  showDialog('Ready to publish publicly?', `<p>This will publish to <strong>${destinations.length} selected destination${destinations.length === 1 ? '' : 's'}</strong>: ${destinations.map(id => escape(platform(id).name)).join(', ')}. Review the posts first. Type <strong>POST</strong> to confirm this run.</p><label class="field"><span>Confirmation</span><input id="live-confirmation" autocomplete="off" placeholder="Type POST" spellcheck="false"></label><div id="dialog-error" class="dialog-error" role="alert"></div>`, `<button class="button" data-dialog-close>Cancel</button><button class="button danger" id="confirm-live" disabled>${icon('play')} ${label}</button>`);
  const input = document.querySelector('#live-confirmation');
  input.oninput = () => { document.querySelector('#confirm-live').disabled = input.value !== 'POST'; };
  document.querySelector('#confirm-live').onclick = async () => {
    const button = document.querySelector('#confirm-live'); button.disabled = true;
    try { await onConfirm(input.value); modal.close(); }
    catch (error) { document.querySelector('#dialog-error').textContent = error.message; button.disabled = false; }
  };
  input.focus();
}
function dependencyDialog(candidate,onApply) {
  const requirements=dependencyRequirements(candidate);if(!requirements.length)return onApply(candidate);
  showDialog('Choose the existing Instagram post','<p>Paste the published post link for each action you want to keep. Uncheck an action to skip it.</p><div class="dependency-choices">'+requirements.map(item=>'<section class="dependency-choice"><label class="dependency-toggle"><input type="checkbox" data-dependency-include="'+item.id+'" checked><strong>'+escape(platform(item.id).name)+'</strong></label><label class="field"><span>Instagram post link</span><input type="url" data-dependency-url="'+item.id+'" placeholder="https://www.instagram.com/p/..."></label></section>').join('')+'</div><p id="dependency-error" class="dialog-error" role="alert"></p>','<button class="button" data-dialog-close>Cancel</button><button class="button primary" id="apply-dependencies">Apply &amp; review</button>');
  for(const item of requirements){const include=modal.querySelector('[data-dependency-include="'+item.id+'"]'),input=modal.querySelector('[data-dependency-url="'+item.id+'"]');include.onchange=()=>{input.disabled=!include.checked;};}
  modal.querySelector('#apply-dependencies').onclick=async()=>{
    const button=modal.querySelector('#apply-dependencies');button.disabled=true;
    try {
      if(workerBusy())throw Error('Finish the current activity first.');
      let next=structuredClone(candidate);const links={};
      for(const item of requirements){if(!modal.querySelector('[data-dependency-include="'+item.id+'"]').checked)next=skipDestination(next,item.id);else links[item.id]=modal.querySelector('[data-dependency-url="'+item.id+'"]').value.trim();}
      next=resolveDependencyLinks(next,links);modal.close();await onApply(next);
    }catch(error){const el=modal.querySelector('#dependency-error');if(el)el.textContent=error.message;button.disabled=false;}
  };
}
async function changeSelectedActions(candidate,{review=view==='preview'}={}) {
  if(workerBusy()||uploading)return toast('Finish the current activity first.',true);
  const apply=async next=>{draft=next;saveDraft();if(review)await preview();else shell();};
  if(dependencyRequirements(candidate).length){dependencyDialog(candidate,apply);return;}
  await apply(candidate);
}
async function preview() {
  if(workerBusy()||uploading)return toast('Finish the current activity first.',true);
  try {
    await cleanExistingDraftImages();
    const source = structuredClone(draft), stamp = JSON.stringify(source);
    if(dependencyRequirements(source).length){dependencyDialog(source,async next=>{draft=next;saveDraft();await preview();});return;}
    const checked = await api('/api/readiness', { method: 'POST', body: source });
    if (stamp !== JSON.stringify(draft)) return toast('The draft changed during review. Preview it again.');
    remoteReadiness = checked.destinations;
    const selected = runnableIds();
    reviewBlocked = draft.selected.filter(id => !selected.includes(id));
    reviewDraft = { ...source, selected };
    if(dependencyRequirements(reviewDraft).length){dependencyDialog(reviewDraft,async next=>{draft=next;saveDraft();await preview();});return;}
    if (selected.length) await api('/api/validate', { method: 'POST', body: reviewDraft });
    reviewValid = true; navigate('preview');
    if (reviewBlocked.length) toast(`${reviewBlocked.length} destination${reviewBlocked.length === 1 ? '' : 's'} excluded until fixed. Select a destination to review its issue.`);
  } catch (error) { toast(error.message, true); }
}
async function startRun(confirmation) {
  if (sending) return;
  if (!reviewValid || !reviewDraft?.selected.length || reviewDraft.selected.some(id => !readiness()[id]?.ready)) throw new Error('Review the ready destinations before running.');
  sending = true;
  try {
    const fingerprint=workspaceFingerprint(draft),live=mode==='LIVE';
    const started=await api('/api/runs', { method: 'POST', body: { draft: reviewDraft, mode, confirmation, metadataConsent:liveMetadataConsent,captionConsent } });
    if(live){draft.submission={runId:started.id,fingerprint};saveDraft();}
    mode = 'TEST'; // Live authorization is one run only.
    await refresh(); navigate('activity');
    toast('Run started. You can follow every step here.');
  } finally { sending = false; }
}
async function checkLogins(selected = PLATFORMS.map(p => p.id)) {
  if (view === 'settings' && document.querySelector('#settings-form')?.dataset.dirty === 'true') return toast('Save your connection changes before checking logins.', true);
  if (!selected.length) return toast('Select at least one destination in Compose.', true);
  await api('/api/logins', { method: 'POST', body: { selected } });
  navigate('settings'); toast('Checking the selected connections.');
}
function exportText() {
  const text = PLATFORMS.filter(p=>draft.captions[p.id]?.trim()).map(p => `=====${p.delimiter}=====\n${draft.captions[p.id]}`).join('\n\n');
  download('social-studio-captions.txt', text, 'text/plain;charset=utf-8');
}
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function captionDialog(id,{only=false}={}){
 const p=platform(id),editing=draft.selected.includes(id);showDialog((editing?'Edit ':'Add ')+escape(p.name)+' caption','<label class="field"><span>Caption</span><textarea id="destination-caption" rows="7" placeholder="Write a caption"></textarea></label><div id="dialog-error" role="alert"></div>','<button class="button" data-dialog-close>Cancel</button><button class="button primary" id="save-destination-caption">'+(editing?'Save caption':'Enable '+escape(p.name))+'</button>');
 const input=modal.querySelector('#destination-caption');input.value=draft.captions[id]||'';input.focus();
 modal.querySelector('#save-destination-caption').onclick=()=>{if(!input.value.trim()){modal.querySelector('#dialog-error').textContent='Enter a caption to enable this destination.';return;}if(only){const next=structuredClone(draft);next.captions[id]=input.value.trim();next.selected=[id];captionTab=id;modal.close();changeSelectedActions(next).catch(error=>toast(error.message,true));return;}draft.captions[id]=input.value.trim();setDestinationSelected(draft,id,true);captionTab=id;saveDraft();modal.close();shell();};
}
function importDialog() {
  showDialog('Import captions', '<p>Paste your platform sections. Include only the platforms you need. Missing or empty captions stay off.</p><label class="field"><span>Structured captions</span><textarea id="import-captions" placeholder="=====LINKEDIN=====&#10;Your company update…&#10;&#10;=====X=====&#10;Your X post…"></textarea></label><div id="dialog-error" class="dialog-error" role="alert"></div>', '<button class="button" data-dialog-close>Cancel</button><button class="button primary" id="parse-captions">Import captions</button>');
  document.querySelector('#parse-captions').onclick = () => {
    const { captions, errors, warnings } = parseCaptions(document.querySelector('#import-captions').value);
    if (errors.length) { document.querySelector('#dialog-error').textContent = errors.join('\n'); return; }
    draft.captions=captions;draft.selected=PLATFORMS.filter(p=>captions[p.id]?.trim()).map(p=>p.id);saveDraft(); modal.close(); view = 'compose'; shell(); toast(warnings?.length?'Captions imported. '+warnings.join(' '):'Captions imported.');
  };
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied to clipboard.'); }
  catch {
    showDialog('Copy your message', '<p>Clipboard access is unavailable on this connection. Select and copy the message below.</p><label class="field"><span>Message</span><textarea id="copy-fallback" readonly></textarea></label>', '<button class="button primary" data-dialog-close>Done</button>');
    const area = document.querySelector('#copy-fallback'); area.value = text; area.focus(); area.select();
  }
}

document.addEventListener('click', async e => {
  const button = e.target.closest('button'); if (!button || button.disabled) return;
  try {
    if(button.dataset.designUtility){design.utility=button.dataset.designUtility==='close'?'':design.utility===button.dataset.designUtility?'':button.dataset.designUtility;shell();return;}
    if(button.hasAttribute('data-design-route')){disclosureExpansion.set('design-publishing',!disclosureExpansion.get('design-publishing'));shell();return;}
    if(button.hasAttribute('data-design-channels')){design.channelEditor=!design.channelEditor;shell();return;}
    if(button.hasAttribute('data-design-more')){design.more=!design.more;shell();return;}
    if(button.hasAttribute('data-design-mode')){design.modeMenu=!design.modeMenu;shell();return;}
    if(button.dataset.designView){design.mobilePreview=button.dataset.designView==='preview';shell();return;}
    if(button.dataset.designDevice){design.device=button.dataset.designDevice;shell();return;}
    if(button.hasAttribute('data-design-add-media')){document.querySelector('#file-input')?.click();return;}
    if(button.hasAttribute('data-design-media-settings')){const id='design-media-settings';disclosureExpansion.set(id,!disclosureExpansion.get(id));shell();return;}
    if(button.dataset.designFilter){design.activityFilter=button.dataset.designFilter;shell();return;}
    if(button.dataset.designReview){design.reviewId=button.dataset.designReview;design.mobilePreview=true;shell();return;}
    if(button.dataset.designInclude){const id=button.dataset.designInclude;if(!draft.captions[id]?.trim()){captionDialog(id);return;}const next=structuredClone(draft);setDestinationSelected(next,id,true);await changeSelectedActions(next);return;}
    if(button.hasAttribute('data-design-slide')){const target=button.closest('[data-design-preview]'),id=target.dataset.designPreview,length=platformMedia(id).length;if(length)platformPreviewIndex['design'+id]=((platformPreviewIndex['design'+id]||0)+Number(button.dataset.designSlide)+length)%length;refreshDesignPreview();return;}
    if(button.dataset.action==='command-palette'){ openCommandPalette(); return; }
    if(button.dataset.action==='storage-manager'){ try { await openStorageDialog(); } catch (err) { toast(err.message || 'Could not load storage info.', true); } return; }
    if(button.dataset.action==='health-check'){ try { await openHealthCheckDialog(); } catch (err) { toast(err.message || 'Could not open UI Health Check.', true); } return; }
    if(button.dataset.syncCaption){
      const srcId = button.dataset.syncCaption, text = draft.captions[srcId] || '';
      if (!text.trim()) { toast('Write a caption first before applying to all channels.', true); return; }
      const targets = draft.selected.filter(id => id !== srcId);
      if (!targets.length) { toast('No other selected channels to update.'); return; }
      localStorage.setItem('mrinal.social-studio.previous-draft', JSON.stringify(draft));
      for (const id of targets) draft.captions[id] = text;
      saveDraft(); shell(); toast('Applied caption to ' + targets.length + ' other channel' + (targets.length === 1 ? '' : 's') + '.'); return;
    }
    if(button.dataset.insertSnippet !== undefined){
      const sn = loadSnippets()[Number(button.dataset.insertSnippet)], id = button.dataset.targetPlatform;
      if (sn && id) { draft.captions[id] = (draft.captions[id] || '') + sn.text; saveDraft(); shell(); const ta = document.getElementById('caption-' + id); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } toast('Inserted "' + sn.label + '".'); } return;
    }
    if(button.hasAttribute('data-manage-snippets')){
      const renderSn = () => {
        const rows = loadSnippets().map((sn, idx) => '<div class="hc-row"><div class="hc-row-head"><strong>' + escape(sn.label) + '</strong><button type="button" class="button small subtle" data-del-snippet="' + idx + '">Remove</button></div><div class="muted">' + escape(sn.text.trim().slice(0, 90)) + '</div></div>').join('');
        showDialog('Quick Caption Snippets', rows + '<label class="field" style="margin-top:12px"><span>Label</span><input id="sn-label" placeholder="e.g. GATE DA 2027"></label><label class="field"><span>Text to append</span><textarea id="sn-text" rows="3" placeholder="Hashtags or CTA link…"></textarea></label>', '<button class="button" data-dialog-close>Done</button><button class="button primary" id="sn-add">Add snippet</button>');
        modal.querySelector('#sn-add')?.addEventListener('click', () => { const label = modal.querySelector('#sn-label').value.trim(), text = modal.querySelector('#sn-text').value; if (!label || !text.trim()) return toast('Enter both a label and snippet text.', true); saveSnippets([...loadSnippets(), { label: label.slice(0, 28), text: text.startsWith('\n') ? text : '\n\n' + text.trim() }]); shell(); renderSn(); toast('Snippet saved.'); });
        modal.querySelectorAll('[data-del-snippet]').forEach(el => el.addEventListener('click', () => { const next = loadSnippets().filter((_, i) => i !== Number(el.dataset.delSnippet)); saveSnippets(next.length ? next : DEFAULT_SNIPPETS); shell(); renderSn(); }));
      };
      renderSn(); return;
    }
    if(button.dataset.action==='go-connections'){design.utility='';navigate('settings');return;}
    if(button.hasAttribute('data-ask-gemini')){await openRecoveryHelp(button.dataset.geminiRun?{scope:'item',runId:button.dataset.geminiRun,itemId:button.dataset.geminiItem}:undefined);return;}
    if(button.hasAttribute('data-recovery-help-close')){recoveryHelpDialog?.close();return;}
    if(button.hasAttribute('data-recovery-help-request')){await requestRecoveryHelp();return;}
    if(button.hasAttribute('data-recovery-help-cancel')){await cancelRecoveryHelp();return;}
    if(button.hasAttribute('data-dialog-close')) { modal.close(); return; }
    if (button.dataset.action === 'theme') {
      theme = theme === 'system' ? 'dark' : theme === 'dark' ? 'light' : 'system';
      try { localStorage.setItem('mrinal.social-studio.theme', theme); } catch { /* Session preference still applies. */ }
      applyTheme();shell();return;
    }
    if (button.dataset.fixDestination) { captionTab = button.dataset.fixDestination; navigate('compose'); document.querySelector(`#editor-${captionTab}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    if (button.dataset.removeDestinationMedia) {
      const id = button.dataset.removeDestinationMedia, selected = platformMedia(id).map(media=>media.id), image = button.dataset.mediaId;
      if (!selected.includes(image)) return;
      draft.mediaByPlatform[id] = selected.filter(key => key !== image); setTextOnly(draft, id, !draft.mediaByPlatform[id].length);
      platformPreviewIndex['editor' + id] = Math.min(platformPreviewIndex['editor' + id] || 0, Math.max(0, draft.mediaByPlatform[id].length - 1));
      saveDraft(); shell(); return;
    }
    if (button.dataset.pickMedia) {
      const id = button.dataset.pickMedia, p = platform(id), selected = platformMedia(id).map(media=>media.id), image = button.dataset.mediaId;
      const chosen=selectedMedia().find(media=>media.id===image);if(!chosen)return;if(!selected.includes(image)&&!mediaSupport(id,chosen).supported)return toast(mediaSupport(id,chosen).reason,true);const kind=mediaKind(chosen),replace=kind!=='image'||platformMedia(id).some(media=>mediaKind(media)!=='image')||p.maxImages===1||SECOND_IMAGE_PLATFORMS.includes(id)&&selected.length<=1;draft.mediaByPlatform[id]=selected.includes(image)?selected.filter(key=>key!==image):replace?[image]:[...selected,image];setTextOnly(draft,id,!draft.mediaByPlatform[id].length);
      platformPreviewIndex['editor' + id] = Math.max(0, draft.mediaByPlatform[id].indexOf(image)); saveDraft(); shell(); return;
    }
    if(button.dataset.platformMediaAction){const id=button.dataset.platformMediaAction,action=button.dataset.selectionAction;if(action==='inherit'){draft.mediaByPlatform[id]=defaultMediaFor(id,selectedMedia()).map(m=>m.id);setTextOnly(draft,id,false);}else{draft.mediaByPlatform[id]=[];setTextOnly(draft,id,true);}saveDraft();shell();return;}

    if (button.dataset.destinationMove) {
      const id = button.dataset.destinationMove, ids = platformMedia(id).map(media=>media.id), index = ids.indexOf(button.dataset.mediaId), target = index + Number(button.dataset.direction);
      if (index >= 0 && target >= 0 && target < ids.length) { [ids[index], ids[target]] = [ids[target], ids[index]]; draft.mediaByPlatform[id] = ids; saveDraft(); shell(); } return;
    }
    if (button.dataset.carousel) {
      const id = button.dataset.carousel, scope = button.dataset.carouselScope, images = platformMedia(id), key = scope + id;
      if (!images.length) return;
      platformPreviewIndex[key] = button.hasAttribute('data-carousel-index') ? Number(button.dataset.carouselIndex) : ((platformPreviewIndex[key] || 0) + Number(button.dataset.carouselStep) + images.length) % images.length;
      document.querySelector(`[data-carousel-view="${scope}-${id}"]`).innerHTML = mediaCarousel(platform(id), images, scope);
      document.querySelector(`[data-carousel-view="${scope}-${id}"] .carousel-thumb.active`)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); return;
    }
    if (button.dataset.view) { if (button.dataset.view === 'preview') await preview(); else navigate(button.dataset.view); return; }
    if(button.dataset.skipDestination){await changeSelectedActions(skipDestination(draft,button.dataset.skipDestination));return;}
    if(button.dataset.onlyDestination){const id=button.dataset.onlyDestination;if(!draft.captions[id]?.trim()){captionDialog(id,{only:true});return;}const next=structuredClone(draft);next.selected=[id];await changeSelectedActions(next);return;}
    if (button.dataset.destination) {
      if(workerBusy())return toast('Finish the current activity first.',true);
      const id = button.dataset.destination;if(!draft.selected.includes(id)&&!draft.captions[id]?.trim()){captionDialog(id);return;}setDestinationSelected(draft,id,!draft.selected.includes(id));saveDraft();shell();return;
    }
    if (button.dataset.captionTab) { captionTab = button.dataset.captionTab; design.mobilePreview=false; shell(); document.querySelector(`#tab-${captionTab}`)?.focus(); return; }
    if (button.dataset.copyLinkedin) { draft.captions[button.dataset.copyLinkedin] = draft.captions.linkedin; saveDraft(); shell(); toast('LinkedIn caption copied. Make it your own.'); return; }
    if (button.hasAttribute('data-metadata-help')) { metadataHelp(); return; }
    if (button.dataset.metadata) { await showMetadata(button.dataset.metadata); return; }
    if (button.dataset.cleanMedia) {
      cleaningMedia = button.dataset.cleanMedia; shell();
      try {
        const result = await api(`/api/media/${cleaningMedia}/clean`, { method: 'POST', body: {} });
        state.media.push(result.media); changeMediaOrder(draft.mediaIds.map(id => id === cleaningMedia ? result.media.id : id), undefined, { [cleaningMedia]: result.media.id });
        toast('Embedded metadata removed. Identical pixels and dimensions verified; platform labels remain unknown.');
      } finally { cleaningMedia = null; shell(); }
      return;
    }
    if (button.dataset.restoreMedia) { const item = state.media.find(m => m.id === button.dataset.restoreMedia); if (item?.sourceId) changeMediaOrder(draft.mediaIds.map(id => id === item.id ? item.sourceId : id), 'Original image restored.', { [item.id]: item.sourceId }); return; }
    if (button.hasAttribute('data-undo-media')) { const restore = lastMediaOrder; if (restore) { draft.mediaIds = restore.ids; draft.mediaByPlatform = restore.selections;draft.textOnlyPlatforms=restore.textOnlyPlatforms||[]; lastMediaOrder = null; saveDraft(); shell(); toast('Image change undone.'); } return; }
    if (button.dataset.remove) { changeMediaOrder(draft.mediaIds.filter(id => id !== button.dataset.remove)); return; }
    if (button.dataset.move) { const ids = [...draft.mediaIds], i = ids.indexOf(button.dataset.move), target = i + Number(button.dataset.direction || -1); if (i >= 0 && target >= 0 && target < ids.length) { [ids[target], ids[i]] = [ids[i], ids[target]]; changeMediaOrder(ids, 'Image order updated.'); } return; }
    if (button.hasAttribute('data-media-preview')) { mediaPreviewIndex = Number(button.dataset.mediaPreview); shell(); return; }
    if (button.dataset.action === 'navigation-help') { await navigationHelp(); return; }
    if (button.dataset.action === 'recovery-stop') { await api('/api/navigation-ai/test/stop',{method:'POST',body:{}});await refresh();return; }
    if (button.dataset.action === 'recovery-test') { await startRecoveryPractice(); return; }
    if (button.dataset.action === 'continue-compose') {
      if (document.querySelector('#settings-form')?.dataset.dirty === 'true') return toast('Save your connection changes before continuing.', true);
      draft.selected=draft.selected.filter(id=>draft.captions[id]?.trim());
      saveDraft(); navigate('compose'); return;
    }
    if (button.dataset.mode) {
      design.modeMenu=false;
      if (button.dataset.mode === 'TEST') { mode = 'TEST'; shell(); }
      else if (mode !== 'LIVE') {
        showDialog('Switch to live publishing?', '<p>Live mode publishes publicly to the destinations you select. You’ll review your posts and type POST to confirm each run.</p>', '<button class="button" data-dialog-close>Stay in test mode</button><button class="button danger" id="enable-live">Enable live mode</button>');
        document.querySelector('#enable-live').onclick = () => { mode = 'LIVE'; modal.close(); shell(); };
      } return;
    }
    if (button.dataset.control) { await api('/api/control', { method: 'POST', body: { action: button.dataset.control,...((button.dataset.controlRun||button.closest('[data-run-id]')?.dataset.runId)?{runId:button.dataset.controlRun||button.closest('[data-run-id]').dataset.runId}:{}),...(button.dataset.controlItem?{itemId:button.dataset.controlItem}:{}) } }); await refresh(); if (view === 'activity') renderActivity(); return; }
    if(button.dataset.restartDraft){const run=state.runs.find(r=>r.id===button.dataset.restartDraft);if(run)restartDraftDialog(run);return;}
    if (button.dataset.retry) {
      const runId = button.dataset.retry;
      const retryPlatform = button.dataset.retryPlatform;
      const retry = async confirmation => {
        await api(`/api/runs/${runId}/retry`, { method: 'POST', body: { mode: confirmation === 'POST' ? 'LIVE' : 'TEST', confirmation, platform: retryPlatform, metadataConsent:liveMetadataConsent,captionConsent } });
        await refresh(); shell(); toast(retryPlatform ? `${platform(retryPlatform).name} queued.` : 'Failed destinations queued.');
      };
      const routeNote='';
      showDialog(retryPlatform ? `Retry ${platform(retryPlatform).name}` : 'Retry failed destinations', routeNote+`<p>${retryPlatform ? `Only ${escape(platform(retryPlatform).name)} will run, using its saved caption and image selection.` : 'Only destinations marked Failed will run again.'} Published, completed tests, skipped, and unverified outcomes are excluded. A test retry is selected by default.</p>`, '<button class="button" data-dialog-close>Cancel</button><button class="button" id="retry-live">Retry live…</button><button class="button primary" id="retry-test">Retry in TEST</button>');
      document.querySelector('#retry-test').onclick = async () => { try { await retry(); modal.close(); } catch (error) { toast(error.message, true); } };
      document.querySelector('#retry-live').onclick = () => {
        const selected = state.runs.find(r => r.id === runId).items.filter(i => i.status === 'failed' && (!retryPlatform || i.id === retryPlatform));
        const source=state.runs.find(r=>r.id===runId),candidate={selected:selected.map(i=>i.id),captions:source.captions,mediaByPlatform:source.mediaByPlatform,mediaIds:source.media.map(m=>m.id)};reviewCaptionFacts(()=>metadataPrompt(()=>confirmLive(retry,`Publish ${selected.length} failed destination${selected.length===1?'':'s'}`,candidate.selected),candidate,source.media,source),candidate);
      }; return;
    }
    if (button.dataset.resolve) {
      const instagram = false;
      showDialog(instagram ? 'Confirm the published Instagram post' : 'Verify the outcome on the platform', instagram ? '<p>Check the post’s account and caption, then paste its link. This saves the source for the pending Story without posting the feed again.</p><label class="field"><span>Published post link</span><input id="resolution-post-url" type="url" placeholder="https://www.instagram.com/p/…/" autocomplete="off"></label><p id="resolution-error" class="dialog-error" role="alert"></p>' : `<p>Only confirm after checking ${escape(platform(button.dataset.platform).name)} directly. ${button.dataset.resolution === 'failed' ? 'Marking this as not published makes it eligible for retry.' : 'Marking this as published prevents it from being retried.'}</p>`, '<button class="button" data-dialog-close>Cancel</button><button class="button primary" id="confirm-resolution">' + (instagram ? 'Save published post' : 'I checked · confirm') + '</button>');
      if (instagram) modal.querySelector('#resolution-post-url').focus();
      document.querySelector('#confirm-resolution').onclick = async () => {
        const confirm = modal.querySelector('#confirm-resolution');
        const postUrl = instagram ? modal.querySelector('#resolution-post-url').value.trim() : '';
        if (instagram && !postUrl) { modal.querySelector('#resolution-error').textContent = 'Paste the published Instagram post link.'; return; }
        confirm.disabled = true;
        try { await api(`/api/runs/${button.dataset.resolve}/resolve`, { method: 'POST', body: { platform: button.dataset.platform, resolution: button.dataset.resolution, ...(instagram ? { publication: { postUrl } } : {}) } }); modal.close(); await refresh(); renderActivity(); }
        catch (error) { if (instagram) modal.querySelector('#resolution-error').textContent = error.message; else toast(error.message, true); }
        finally { confirm.disabled = false; }
      }; return;
    }
    if (button.dataset.useChannel) {
      const input = document.querySelector(`[name="${button.dataset.useChannel}.channelId"]`); input.value = button.dataset.channelId; document.querySelector('#settings-form').dataset.dirty = 'true'; toast('Channel ID filled in. Verify it belongs to this destination, then Save connections.'); return;
    }
    if (button.dataset.checkLogin) { await checkLogins([button.dataset.checkLogin]); return; }
    if (button.dataset.finishLogin) {
      if (!state.manualLogin) return;
      button.disabled=true;
      try {
        await api('/api/manual-login/finish', {method:'POST',body:{platform:state.manualLogin.platform,action:button.dataset.finishLogin}});
        if(modal.open)modal.close();await refresh();
        toast(button.dataset.finishLogin==='check'?'Checking the saved Web session.':'Sign-in cancelled. Workspace unlocked.');
      } finally { button.disabled=false; }
      return;
    }
    if (button.dataset.manualLogin) {
      if (document.querySelector('#settings-form')?.dataset.dirty === 'true') return toast('Save your connection changes before signing in.', true);
      const result = await api('/api/manual-login', { method: 'POST', body: { platform: button.dataset.manualLogin } });
      await refresh();
      showDialog('Sign in with your regular browser', `<p>A separate ${escape(result.browser)} window is open with this tool’s saved profile. It has no automation connection during sign-in.</p><p>Finish signing in there, then click <strong>Finish sign-in &amp; check</strong>. Studio closes only its separate sign-in window and checks the saved session.</p>`, '<button class="button" data-dialog-close>Keep signing in</button><button class="button primary" data-finish-login="check">Finish sign-in &amp; check</button>');
      return;
    }
    if (button.dataset.imageStep) {
      const images = selectedMedia(); const id = button.dataset.previewPlatform; const img = document.querySelector(`#preview-image-${id}`); const i = (Number(img.dataset.index || 0) + Number(button.dataset.imageStep) + images.length) % images.length;
      img.src = images[i].url; img.alt = images[i].name; img.dataset.index = i; document.querySelector(`#image-count-${id}`).textContent = `${i + 1} / ${images.length}`; return;
    }
    if(button.hasAttribute('data-kill-run')){if(!button.dataset.killRun)return;button.disabled=true;await api('/api/runs/'+button.dataset.killRun+'/kill',{method:'POST',body:{}});await refresh();renderActivity();toast('Stopping. No further posts will be sent; an existing submission may still finish.');return;}
    if(button.dataset.action==='fresh-workspace'){if(workerBusy()||uploading)return toast('Stop the activity or finish the upload first.',true);showDialog('Fresh workspace','<p>Clear this draft and selected images?</p>','<button class="button" data-dialog-close>Cancel</button><button class="button primary" id="confirm-fresh-workspace">Clear workspace</button>');modal.querySelector('#confirm-fresh-workspace').onclick=()=>{if(workerBusy()||uploading)return;localStorage.setItem('mrinal.social-studio.previous-draft',JSON.stringify(draft));draft=freshDraft();mode='TEST';reviewDraft=null;reviewValid=false;reviewBlocked=[];remoteReadiness=null;lastMediaOrder=null;mediaPreviewIndex=0;captionTab='linkedin';for(const key of Object.keys(platformPreviewIndex))delete platformPreviewIndex[key];liveMetadataConsent={};saveDraft();modal.close();navigate('compose');toast('Workspace cleared. Connections and Activity are kept.');};return;}
    if(button.dataset.action==='updates'){await updatesDialog();return;}
    if (button.dataset.action === 'import') importDialog();
    if (button.dataset.action === 'export') exportText();
    if (button.dataset.action === 'preview') await preview();
    if(button.hasAttribute('data-caption-facts')){reviewCaptionFacts(()=>{},reviewDraft||draft);return;}
    if (button.dataset.action === 'run') { if (mode === 'LIVE') reviewCaptionFacts(()=>metadataPrompt(()=>confirmLive(startRun,'Publish selected',reviewDraft.selected)),reviewDraft); else await startRun(); }
    if (button.dataset.action === 'logins') await checkLogins();
    if (button.dataset.action === 'logout') { await api('/api/logout', { method: 'POST', body: {} }); showLogin(); }
    if (button.dataset.action === 'download-log') download('social-studio-report.json', JSON.stringify({ application: 'GO Classes Social Studio', createdBy: 'Mrinal', macosEditionBy: 'Sonu', exportedAt: new Date().toISOString(), runs: state.runs }, null, 2), 'application/json');
  } catch (error) { toast(error.message, true); }
});
document.addEventListener('input', e => {
  if(e.target.id==='activity-search'){design.activitySearch=e.target.value;renderActivity();return;}
  const id = e.target.dataset.caption;
  if (!id) return;
  draft.captions[id] = e.target.value;
  if(!e.target.value.trim())setDestinationSelected(draft,id,false);
  const p = platform(id), limit = captionLimit(p, platformMedia(id).length); const length = captionLength(p, e.target.value); const el = document.querySelector(`#count-${id}`);
  el.textContent = `${length.toLocaleString()} / ${limit.toLocaleString()}${id === 'x' ? ' *' : ''}`; el.classList.toggle('error-text', length > limit); const bar = document.getElementById(`bar-${id}`); if (bar) { const pct = Math.min(100, Math.round((length / Math.max(1, limit)) * 100)); bar.style.width = `${pct}%`; bar.className = length > limit ? 'over' : pct >= 85 ? 'near' : ''; }
  const saved = document.querySelector('#draft-status'); if (saved) saved.textContent = 'Saving…'; saveDraft(); renderReadiness();refreshDesignPreview();
});
document.addEventListener('keydown', e => {
  if(e.target.matches('[data-drag-media]')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();const id=e.target.dataset.dragMedia,scope=e.target.dataset.dragPlatform,ids=scope?platformMedia(scope).map(m=>m.id):[...draft.mediaIds],index=ids.indexOf(id),target=index+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1);
   if(target>=0&&target<ids.length){[ids[index],ids[target]]=[ids[target],ids[index]];if(scope){draft.mediaByPlatform[scope]=ids;saveDraft();shell();}else changeMediaOrder(ids,'Image order updated.');document.querySelector('[data-drag-media="'+id+'"]')?.focus();}return;
  }
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && view === 'compose' && !modal.open) { e.preventDefault(); preview(); }
  if ((e.metaKey || e.ctrlKey) && !modal.open && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) { const vm = { '1': 'compose', '2': 'preview', '3': 'activity', '4': 'settings' }; if (vm[e.key]) { e.preventDefault(); navigate(vm[e.key]); } }
  if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'h' && !modal.open) { e.preventDefault(); openHealthCheckDialog().catch(() => {}); }
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); if (modal.open) modal.close(); else openCommandPalette(); }
  if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 's' && !modal.open) { e.preventDefault(); openStorageDialog().catch(() => {}); }
  if (e.target.matches('.channelbar [data-caption-tab]') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
    e.preventDefault();const tabs=[...document.querySelectorAll('.channelbar [data-caption-tab]')],index=tabs.indexOf(e.target),next=tabs[e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];captionTab=next.dataset.captionTab;shell();document.querySelector('.channelbar [data-caption-tab="'+captionTab+'"]').focus();
  }
});
document.addEventListener('toggle', event => { if (event.target.matches?.('details[data-run-id]')) runExpansion.set(event.target.dataset.runId, event.target.open); }, true);
function renderActivity() {
  const stop=document.querySelector('.page-title [data-kill-run]'),active=activeRun();if(stop){stop.dataset.killRun=active?.id||'';stop.disabled=!active||active.status==='stopping';}
  const el = document.querySelector('#activity-runs');
  if(!el)return;
  const main=document.querySelector('#main'),y=main.scrollTop;
  const anchor=[...el.children].find(card=>card.getBoundingClientRect().bottom>0),id=anchor?.dataset.runId,top=anchor?.getBoundingClientRect().top;
  const html=renderRuns();if(el.dataset.rendered===html)return;el.dataset.rendered=html;el.innerHTML=html;
  const next=id?el.querySelector('[data-run-id="'+id+'"]'):null;
  main.scrollTop=next?y+next.getBoundingClientRect().top-top:y;
}
function applyStatus(data) {
  if (data.healthCheck) { state.healthCheck = data.healthCheck; if (healthDialogOpen && modal.open) openHealthCheckDialog({ healthCheck: data.healthCheck, selectors: null }).catch(() => {}); }
  const changedConnections = JSON.stringify(state.login.items) !== JSON.stringify(data.login.items);
  const changedBusy=state.workerBusy!==data.workerBusy;
  const changedRuns = JSON.stringify(state.runs) !== JSON.stringify(data.runs);
  state.runs = data.runs;
    const completed=reconcilePublishedDraft(draft,state.runs.find(run=>run.id===draft.submission?.runId));if(completed){draft=completed.draft;saveDraft();if(completed.cleared)toast('Published. Workspace cleared.');}
  state.login = data.login; state.workerBusy = data.workerBusy;state.manualLogin=data.manualLogin;
  const signInHost=document.querySelector('[data-manual-login-host]');if(signInHost)signInHost.innerHTML=manualLoginNotice();
  updateWorkerControls();
  const freshButton=document.querySelector('[data-action="fresh-workspace"]');if(freshButton)freshButton.disabled=workerBusy()||uploading;
   state.update=data.update;state.navigationAI=data.navigationAI;state.recovery=data.recovery||null;state.recoveryAdvice=data.recoveryAdvice||null;renderRecovery();renderRecoveryHelp();
  const updateLabel=document.querySelector('[data-update-label]');if(updateLabel)updateLabel.textContent=data.update?.available?'Update now':'Updates';
  if (data.config) {
    state.config = data.config;
    document.querySelectorAll('#settings-form input[name], #settings-form textarea[name]').forEach(input => {
      if (input.dataset.edited === 'true') return;
      const [id, key] = input.name.split('.'); input.value = state.config.platforms[id]?.[key] ?? '';
    });
  }
  if(completed&&['compose','preview'].includes(view)){view='compose';shell();}
  if (view === 'activity'&&(changedRuns||changedBusy)) renderActivity();
  if (view === 'settings') {
    for (const p of PLATFORMS) { const el = document.querySelector(`#login-status-${p.id}`); if (el) el.innerHTML = loginStatus(p.id); }
    const busy = workerBusy();
    document.querySelectorAll('[data-manual-login]').forEach(button => { button.disabled = busy; });
    const check = document.querySelector('[data-action="logins"]'); if (check) { check.disabled = busy; const span = check.querySelector('span'); if (span) span.textContent = state.login.running ? 'Checking…' : 'Check logins'; }
    const save = document.querySelector('#settings-form button[type="submit"]'); if (save) save.disabled = busy;
    const next = document.querySelector('[data-action="continue-compose"]'); if (next) next.disabled = busy || !verifiedDestinations().length;
    const count = document.querySelector('#verified-count'); if (count) count.textContent = `${verifiedDestinations().length} of ${PLATFORMS.length} connected`;
  }
  if ((view === 'compose' || view === 'preview')&&(changedRuns||changedBusy||changedConnections)) { const bar = document.querySelector('.actionbar'); if (bar) { const container = document.createElement('div'); container.innerHTML = actionbar(); bar.replaceWith(container.firstElementChild); } }
  if (changedConnections || changedRuns) { readinessVersion++; remoteReadiness = null; reviewValid = false; renderReadiness(); }
}
function setConnected(value) {
  connected = value;
  const label = document.querySelector('#connection-label'); if (label) label.textContent = value ? 'Worker connected' : 'Reconnecting to worker';
  document.querySelectorAll('.connection .dot').forEach(el => el.classList.toggle('offline', !value));
}
async function refresh() { const data = await api('/api/status'); applyStatus(data); setConnected(true); }
function connect() {
  events?.close(); clearInterval(pollTimer);
  events = new EventSource('/api/events');
  events.onmessage = e => { try { applyStatus(JSON.parse(e.data)); setConnected(true); } catch { /* A subsequent event will refresh the snapshot. */ } };
  events.onerror = () => setConnected(false);
  events.addEventListener('expired', showLogin);
  // Polling also works through proxies that do not support event streams (e.g. quick tunnels).
  pollTimer = setInterval(() => {if(events?.readyState!==EventSource.OPEN)refresh().catch(() => setConnected(false));}, 5000);
}
async function load() {
  const data = await api('/api/bootstrap'); state = data;
  updateDraftMedia(draft,draft.mediaIds.filter(id=>state.media.some(m=>m.id===id)));
  const completed=reconcilePublishedDraft(draft,state.runs.find(run=>run.id===draft.submission?.runId));if(completed){draft=completed.draft;saveDraft();}
  for (const [id, ids] of Object.entries(draft.mediaByPlatform)) { if (!platform(id) || !Array.isArray(ids)) delete draft.mediaByPlatform[id]; else draft.mediaByPlatform[id] = ids.filter(key => draft.mediaIds.includes(key)); }
  connected = true;
  if(activeRun()||state.recovery?.status==='running')view='activity';else if(draft.mediaIds.length||draft.selected.length||verifiedDestinations().length)view='compose';
  shell();connect();await cleanExistingDraftImages().catch(error=>toast('Automatic metadata cleanup: '+error.message,true));
}
function showLogin() {
  events?.close(); clearInterval(pollTimer);connected = false; mode = 'TEST'; if (modal.open) modal.close();
  app.innerHTML = `<div class="signin"><div><form class="panel signin-card" id="signin-form"><div class="brand"><div class="brand-mark">G</div><div><div class="brand-title">Social Studio</div><div class="brand-caption">GO CLASSES</div></div></div><h1>A little more connected.</h1><p>Sign in to your company publishing workspace.<br>Your next great post starts here.</p><label class="field"><span>Workspace password</span><input name="password" type="password" autocomplete="current-password" required autofocus></label><div id="signin-error" class="dialog-error" role="alert"></div><button class="button primary" type="submit">Enter workspace ${icon('arrow')}</button></form><div class="signin-credit">Created by Mrinal · macOS Edition by Sonu · © 2026</div></div></div>`;
  document.querySelector('#signin-form').onsubmit = async e => {
    e.preventDefault(); const button = e.target.querySelector('button'); button.disabled = true;
    try { await api('/api/login', { method: 'POST', body: { password: new FormData(e.target).get('password') } }); await load(); }
    catch (error) { const el = document.querySelector('#signin-error'); if (el) el.textContent = error.message; button.disabled = false; }
  };
}
setInterval(() => document.querySelectorAll('[data-elapsed-start]').forEach(el => { el.textContent = elapsed(el.dataset.elapsedStart, el.dataset.elapsedEnd); }), 1000);
try {
  const session = await api('/api/session');
  if (!session.authenticated) showLogin(); else await load();
} catch (error) {
  app.innerHTML = `<div class="signin"><div class="panel signin-card"><h1>The worker is unavailable.</h1><p>${escape(error.message)}<br>Start the server with npm start, then reload this page.</p><button class="button primary" id="reload-app">Try again</button><div class="signin-credit">Created by Mrinal · macOS Edition by Sonu</div></div></div>`;
  document.querySelector('#reload-app').onclick = () => location.reload();
}


async function updatesDialog(){
  let update=await api('/api/updates');
  const draw=()=>{
    showDialog('App updates','<p id="update-message" role="status">'+escape(update.message||'Check for the latest version')+'</p>'+(update.notes?'<pre class="update-notes">'+escape(update.notes)+'</pre>':'')+'<small class="text-muted">Created by Mrinal · macOS Edition by Sonu'+(update.revision?' &middot; '+escape(update.revision.slice(0,8)):'')+'</small><p id="update-error" role="alert"></p>',(update.supported?'<button class="button" id="check-app-updates">Check for updates</button>':'')+(update.available?'<button class="button primary" id="apply-app-update" '+(workerBusy()?'disabled':'')+'>Update now</button>':'')+'<button class="button subtle" data-dialog-close>Close</button>');
    const check=document.querySelector('#check-app-updates');if(check)check.onclick=async()=>{check.disabled=true;document.querySelector('#update-message').textContent='Checking GitHub...';try{update=await api('/api/updates/check',{method:'POST',body:{}});draw();}catch(e){document.querySelector('#update-error').textContent=e.message;check.disabled=false;}};
    const apply=document.querySelector('#apply-app-update');if(apply)apply.onclick=async()=>{
      try{localStorage.setItem('mrinal.social-studio.draft',JSON.stringify(draft));await api('/api/updates/apply',{method:'POST',body:{}});modal.querySelectorAll('button').forEach(button=>button.disabled=true);document.querySelector('#update-message').textContent='Preparing update. Your drafts and social logins will be kept.';
        const expected=update.target;
        const timer=setInterval(async()=>{
          try{const session=await api('/api/session');if(session.revision===expected){clearInterval(timer);location.reload();return;}if(!session.authenticated){clearInterval(timer);showLogin();return;}const next=await api('/api/updates');if(next.phase==='error'){clearInterval(timer);update=next;draw();}else{const label=document.querySelector('#update-message');if(label)label.textContent=next.message;}}
          catch{const label=document.querySelector('#update-message');if(label)label.textContent='Restarting Social Studio...';}
        },2000);
      }catch(e){document.querySelector('#update-error').textContent=e.message;apply.disabled=false;}
    };
  };draw();
}


function captionReviewBanner(candidate){
 const {issues}=captionFacts(candidate);if(!issues.length)return '';
 return '<div class="notice caption-facts-notice"><div><strong>'+issues.length+' caption fact'+(issues.length===1?'':'s')+' to review</strong><p>Possible number or date differences.</p></div><button class="button small" data-caption-facts>Review facts</button></div>';
}
function reviewCaptionFacts(proceed,candidate){
 const {issues}=captionFacts(candidate),key=captionReviewKey(candidate);if(!issues.length||captionConsent?.reviewed===true&&captionConsent.key===key){proceed();return;}
 showDialog('Review caption facts','<p>Check these values against your source before publishing.</p><div class="caption-facts-list">'+issues.map(issue=>'<section><strong>'+escape(issue.title)+'</strong><p>'+escape(issue.message)+'</p><ul>'+issue.sources.map(source=>'<li><b>'+escape(platform(source.id)?.name||source.id)+': '+escape(source.value)+'</b><span>'+escape(source.snippet)+'</span></li>').join('')+'</ul></section>').join('')+'</div><p class="text-muted">Compares supplied captions. It does not verify the official notice or image text.</p><label class="ig-check"><input type="checkbox" id="caption-facts-confirm"><span>I checked these values against my source.</span></label>','<button class="button" id="caption-facts-edit">Fix in Compose</button><button class="button primary" id="caption-facts-approve" disabled>Keep reviewed values</button>');
 const approve=modal.querySelector('#caption-facts-approve');modal.querySelector('#caption-facts-confirm').onchange=e=>{approve.disabled=!e.target.checked;};approve.onclick=()=>{captionConsent={reviewed:true,key};modal.close();proceed();};modal.querySelector('#caption-facts-edit').onclick=()=>{captionTab=issues[0].sources[0].id;modal.close();navigate('compose');document.querySelector('#caption-'+captionTab)?.focus();};
}
