// Copyright (c) 2026 Mrinal. All rights reserved.
// Storage & Space Management for GO Classes Social Studio v2.0 (macOS Edition by Sonu).
// Safely measures disk usage and prunes old uploads, orphaned logs, temp files,
// and disposable Chromium caches while strictly preserving active drafts & login sessions.
import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA, atomicWrite, readJson } from './config.js';

const SETTINGS_FILE = 'storage-settings.json';
const DEFAULT_SETTINGS = Object.freeze({
  autoClean: true,
  uploadRetentionDays: 14,
  logRetentionDays: 7,
  lastCleanedAt: null,
  lastFreedBytes: 0
});

// Only disposable Chromium cache folders — NEVER touches Cookies, Local Storage, IndexedDB, or Preferences.
const SAFE_BROWSER_CACHE_DIRS = new Set([
  'Cache',
  'Code Cache',
  'GPUCache',
  'DawnCache',
  'DawnGraphiteCache',
  'DawnWebGPUCache',
  'GrShaderCache',
  'GraphiteDawnCache',
  'ShaderCache',
  'CacheStorage',
  'ScriptCache',
  'Crashpad'
]);

async function safeStat(target) {
  try { return await fs.lstat(target); } catch { return null; }
}

async function dirStats(dir, { maxDepth = 6, depth = 0 } = {}) {
  let bytes = 0;
  let files = 0;
  const st = await safeStat(dir);
  if (!st) return { bytes: 0, files: 0 };
  if (!st.isDirectory()) return { bytes: st.size, files: 1 };
  if (depth >= maxDepth) return { bytes: 0, files: 0 };
  let entries = [];
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return { bytes: 0, files: 0 }; }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      const sub = await dirStats(full, { maxDepth, depth: depth + 1 });
      bytes += sub.bytes;
      files += sub.files;
    } else if (entry.isFile()) {
      const fst = await safeStat(full);
      if (fst) { bytes += fst.size; files += 1; }
    }
  }
  return { bytes, files };
}

async function findSafeBrowserCacheDirs(profilesRoot, depth = 0) {
  const hits = [];
  if (depth > 4) return hits;
  let entries = [];
  try { entries = await fs.readdir(profilesRoot, { withFileTypes: true }); } catch { return hits; }
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
    const full = path.join(profilesRoot, entry.name);
    if (SAFE_BROWSER_CACHE_DIRS.has(entry.name)) {
      hits.push(full);
    } else {
      hits.push(...await findSafeBrowserCacheDirs(full, depth + 1));
    }
  }
  return hits;
}

export class StorageManager {
  constructor({ dataDir = DATA } = {}) {
    this.dataDir = dataDir;
    this.settingsPath = path.join(dataDir, SETTINGS_FILE);
    this.settings = { ...DEFAULT_SETTINGS };
  }

  async init() {
    const saved = await readJson(this.settingsPath, DEFAULT_SETTINGS);
    this.settings = {
      autoClean: saved?.autoClean !== false,
      uploadRetentionDays: [0, 7, 14, 30].includes(Number(saved?.uploadRetentionDays)) ? Number(saved.uploadRetentionDays) : 14,
      logRetentionDays: [0, 3, 7, 14, 30].includes(Number(saved?.logRetentionDays)) ? Number(saved.logRetentionDays) : 7,
      lastCleanedAt: typeof saved?.lastCleanedAt === 'string' ? saved.lastCleanedAt : null,
      lastFreedBytes: Number.isFinite(saved?.lastFreedBytes) ? saved.lastFreedBytes : 0
    };
    return this.settings;
  }

  async updateSettings(patch = {}) {
    const next = { ...this.settings };
    if (typeof patch.autoClean === 'boolean') next.autoClean = patch.autoClean;
    if (patch.uploadRetentionDays !== undefined && [0, 7, 14, 30].includes(Number(patch.uploadRetentionDays))) {
      next.uploadRetentionDays = Number(patch.uploadRetentionDays);
    }
    if (patch.logRetentionDays !== undefined && [0, 3, 7, 14, 30].includes(Number(patch.logRetentionDays))) {
      next.logRetentionDays = Number(patch.logRetentionDays);
    }
    this.settings = next;
    await atomicWrite(this.settingsPath, this.settings);
    return this.settings;
  }

  protectedMediaIds({ runs = [], keepMediaIds = [] } = {}) {
    const keep = new Set(Array.isArray(keepMediaIds) ? keepMediaIds : []);
    for (const run of runs) {
      const activeOrUncertain = ['running', 'queued', 'pausing', 'paused', 'attention'].includes(run.status)
        || (run.items || []).some(item => item.status === 'uncertain');
      if (!activeOrUncertain) continue;
      for (const m of run.media || []) {
        if (m?.id) keep.add(m.id);
        if (m?.sourceId) keep.add(m.sourceId);
      }
    }
    return keep;
  }

  async inspect({ media = [], runs = [], keepMediaIds = [] } = {}) {
    const uploadsDir = path.join(this.dataDir, 'uploads');
    const logsDir = path.join(this.dataDir, 'logs');
    const incomingDir = path.join(this.dataDir, 'incoming');
    const profilesDir = path.join(this.dataDir, 'browser-profiles');

    const [uploads, logs, incoming, profilesTotal] = await Promise.all([
      dirStats(uploadsDir, { maxDepth: 2 }),
      dirStats(logsDir, { maxDepth: 3 }),
      dirStats(incomingDir, { maxDepth: 2 }),
      dirStats(profilesDir, { maxDepth: 6 })
    ]);

    const cacheDirs = await findSafeBrowserCacheDirs(profilesDir);
    let browserCacheBytes = 0;
    let browserCacheFiles = 0;
    for (const dir of cacheDirs) {
      const s = await dirStats(dir, { maxDepth: 5 });
      browserCacheBytes += s.bytes;
      browserCacheFiles += s.files;
    }

    const keepIds = this.protectedMediaIds({ runs, keepMediaIds });
    const protectedFiles = new Set();
    for (const m of media) {
      if (keepIds.has(m.id) || (m.sourceId && keepIds.has(m.sourceId))) {
        if (m.filename) protectedFiles.add(m.filename);
      }
    }

    let reclaimableUploadBytes = 0;
    let reclaimableUploadFiles = 0;
    try {
      const uploadEntries = await fs.readdir(uploadsDir, { withFileTypes: true });
      for (const entry of uploadEntries) {
        if (!entry.isFile() || protectedFiles.has(entry.name)) continue;
        const st = await safeStat(path.join(uploadsDir, entry.name));
        if (st) { reclaimableUploadBytes += st.size; reclaimableUploadFiles += 1; }
      }
    } catch { /* uploads dir may not exist yet */ }

    const activeRunIds = new Set(runs.slice(0, 10).map(r => r.id));
    let reclaimableLogBytes = 0;
    let reclaimableLogFolders = 0;
    try {
      const logEntries = await fs.readdir(logsDir, { withFileTypes: true });
      for (const entry of logEntries) {
        if (!entry.isDirectory()) continue;
        if (activeRunIds.has(entry.name)) continue;
        const s = await dirStats(path.join(logsDir, entry.name), { maxDepth: 2 });
        reclaimableLogBytes += s.bytes;
        reclaimableLogFolders += 1;
      }
    } catch { /* logs dir may not exist yet */ }

    const totalBytes = uploads.bytes + logs.bytes + incoming.bytes + profilesTotal.bytes;
    const reclaimableBytes = reclaimableUploadBytes + reclaimableLogBytes + incoming.bytes + browserCacheBytes;

    return {
      totalBytes,
      reclaimableBytes,
      categories: {
        uploads: { bytes: uploads.bytes, files: uploads.files, reclaimableBytes: reclaimableUploadBytes, reclaimableFiles: reclaimableUploadFiles },
        logs: { bytes: logs.bytes, files: logs.files, reclaimableBytes: reclaimableLogBytes, reclaimableFolders: reclaimableLogFolders },
        incoming: { bytes: incoming.bytes, files: incoming.files, reclaimableBytes: incoming.bytes },
        browserCache: { bytes: browserCacheBytes, files: browserCacheFiles, reclaimableBytes: browserCacheBytes },
        browserSessions: { bytes: Math.max(0, profilesTotal.bytes - browserCacheBytes) }
      },
      settings: this.settings
    };
  }

  async clean({ scope = 'all', media = [], runs = [], keepMediaIds = [], browserIdle = true, retentionDaysOverride = null } = {}) {
    const scopes = scope === 'all' ? new Set(['uploads', 'logs', 'incoming', 'browserCache']) : new Set([scope]);
    let freedBytes = 0;
    let removedFiles = 0;
    const removedFilenames = new Set();
    const now = Date.now();

    // 1. Clean abandoned temp files in data/incoming
    if (scopes.has('incoming')) {
      const incomingDir = path.join(this.dataDir, 'incoming');
      const minAgeMs = scope === 'auto' ? 2 * 3600000 : 0;
      try {
        for (const entry of await fs.readdir(incomingDir, { withFileTypes: true })) {
          const full = path.join(incomingDir, entry.name);
          const st = await safeStat(full);
          if (!st || (now - st.mtimeMs) < minAgeMs) continue;
          const stats = await dirStats(full, { maxDepth: 2 });
          await fs.rm(full, { recursive: true, force: true });
          freedBytes += stats.bytes;
          removedFiles += stats.files || 1;
        }
      } catch { /* ignore */ }
    }

    // 2. Clean old/orphaned screenshot logs in data/logs
    if (scopes.has('logs')) {
      const logsDir = path.join(this.dataDir, 'logs');
      const keepRecentRuns = new Set(runs.slice(0, 10).map(r => r.id));
      const maxAgeDays = retentionDaysOverride ?? (scope === 'all' || scope === 'logs' ? 0 : this.settings.logRetentionDays);
      const maxAgeMs = maxAgeDays > 0 ? maxAgeDays * 86400000 : 0;
      try {
        for (const entry of await fs.readdir(logsDir, { withFileTypes: true })) {
          if (!entry.isDirectory()) continue;
          if (keepRecentRuns.has(entry.name)) continue;
          const full = path.join(logsDir, entry.name);
          const st = await safeStat(full);
          if (!st) continue;
          if (maxAgeMs > 0 && (now - st.mtimeMs) < maxAgeMs) continue;
          const stats = await dirStats(full, { maxDepth: 3 });
          await fs.rm(full, { recursive: true, force: true });
          freedBytes += stats.bytes;
          removedFiles += stats.files || 1;
        }
      } catch { /* ignore */ }
    }

    // 3. Clean unreferenced/old uploads in data/uploads (never touches protected draft/active media)
    if (scopes.has('uploads')) {
      const uploadsDir = path.join(this.dataDir, 'uploads');
      const keepIds = this.protectedMediaIds({ runs, keepMediaIds });
      const protectedFiles = new Set();
      for (const m of media) {
        if (keepIds.has(m.id) || (m.sourceId && keepIds.has(m.sourceId))) {
          if (m.filename) protectedFiles.add(m.filename);
        }
      }
      const maxAgeDays = retentionDaysOverride ?? (scope === 'all' || scope === 'uploads' ? 0 : this.settings.uploadRetentionDays);
      const maxAgeMs = maxAgeDays > 0 ? maxAgeDays * 86400000 : 0;
      try {
        for (const entry of await fs.readdir(uploadsDir, { withFileTypes: true })) {
          if (!entry.isFile() || protectedFiles.has(entry.name)) continue;
          const full = path.join(uploadsDir, entry.name);
          const st = await safeStat(full);
          if (!st) continue;
          if (maxAgeMs > 0 && (now - st.mtimeMs) < maxAgeMs) continue;
          await fs.rm(full, { force: true });
          freedBytes += st.size;
          removedFiles += 1;
          removedFilenames.add(entry.name);
        }
      } catch { /* ignore */ }
    }

    // 4. Clean disposable Chromium caches (only when browser is idle; preserves all sessions/cookies)
    if (scopes.has('browserCache') && browserIdle) {
      const profilesDir = path.join(this.dataDir, 'browser-profiles');
      const cacheDirs = await findSafeBrowserCacheDirs(profilesDir);
      for (const dir of cacheDirs) {
        const stats = await dirStats(dir, { maxDepth: 5 });
        if (!stats.bytes) continue;
        try {
          await fs.rm(dir, { recursive: true, force: true });
          freedBytes += stats.bytes;
          removedFiles += stats.files || 1;
        } catch { /* file locked by OS; skip safely */ }
      }
    }

    const remainingMedia = removedFilenames.size
      ? media.filter(m => !removedFilenames.has(m.filename))
      : media;

    this.settings = {
      ...this.settings,
      lastCleanedAt: new Date().toISOString(),
      lastFreedBytes: freedBytes
    };
    await atomicWrite(this.settingsPath, this.settings).catch(() => {});

    return { freedBytes, removedFiles, removedFilenames: [...removedFilenames], remainingMedia };
  }

  async runAutoPrune({ media = [], runs = [], browserIdle = true } = {}) {
    if (!this.settings.autoClean) return null;
    let totalFreed = 0;
    let totalRemoved = 0;
    let currentMedia = media;

    const inc = await this.clean({ scope: 'incoming', media: currentMedia, runs, browserIdle, retentionDaysOverride: 0 });
    totalFreed += inc.freedBytes; totalRemoved += inc.removedFiles;

    if (this.settings.logRetentionDays > 0) {
      const lg = await this.clean({ scope: 'logs', media: currentMedia, runs, browserIdle, retentionDaysOverride: this.settings.logRetentionDays });
      totalFreed += lg.freedBytes; totalRemoved += lg.removedFiles;
    }
    if (this.settings.uploadRetentionDays > 0) {
      const up = await this.clean({ scope: 'uploads', media: currentMedia, runs, browserIdle, retentionDaysOverride: this.settings.uploadRetentionDays });
      totalFreed += up.freedBytes; totalRemoved += up.removedFiles;
      currentMedia = up.remainingMedia;
    }
    return { freedBytes: totalFreed, removedFiles: totalRemoved, remainingMedia: currentMedia };
  }
}
