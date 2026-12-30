// Copyright (c) 2026 Mrinal. All rights reserved.
// Hot-reloaded, read-safe selector registry for GO Classes Social Studio.
import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA, atomicWrite } from './config.js';

const VALID_PLATFORMS = new Set(['linkedin', 'x', 'youtubeDA', 'youtubeCS', 'whatsapp', 'telegram']);
const VALID_SLOTS = new Set(['login', 'composer', 'fileInput', 'caption', 'postButton', 'attachButton']);
const VALID_ROLES = new Set(['dialog', 'textbox', 'button', 'link', 'menuitem', 'tab', 'region']);
const FORBIDDEN_CSS = /[<>`]|javascript:|expression\(|url\(/i;
const cacheByDir = new Map();

function sanitizeDescriptor(input) {
  if (!input || typeof input !== 'object') return null;
  const kind = String(input.kind || '').trim();
  const value = String(input.value || '').trim().slice(0, 220);
  if (!value) return null;
  if (kind === 'css') return FORBIDDEN_CSS.test(value) ? null : { kind: 'css', value };
  if (kind === 'testId') return /^[A-Za-z0-9_.:-]+$/.test(value) ? { kind: 'testId', value } : null;
  if (kind === 'role') {
    const role = String(input.role || '').trim().toLowerCase();
    return VALID_ROLES.has(role) ? { kind: 'role', role, value } : null;
  }
  if (kind === 'placeholder') return { kind: 'placeholder', value };
  return null;
}

export function descriptorToLocator(root, descriptor) {
  if (!root || !descriptor) return null;
  if (descriptor.kind === 'testId') return root.getByTestId(descriptor.value);
  if (descriptor.kind === 'role') return root.getByRole(descriptor.role, { name: descriptor.value });
  if (descriptor.kind === 'placeholder') return root.getByPlaceholder(descriptor.value);
  if (descriptor.kind === 'css') return root.locator(descriptor.value);
  return null;
}

export class SelectorRegistry {
  constructor({ dataDir = DATA } = {}) {
    this.dataDir = dataDir;
    this.filePath = path.join(dataDir, 'selectors.json');
    this.mtimeMs = 0;
    this.data = { version: 1, updatedAt: null, platforms: {} };
    this.writeChain = Promise.resolve();
  }
  async load(force = false) {
    try {
      const stat = await fs.stat(this.filePath);
      if (!force && stat.mtimeMs === this.mtimeMs && this.data) return this.data;
      const raw = JSON.parse(await fs.readFile(this.filePath, 'utf8'));
      this.mtimeMs = stat.mtimeMs;
      this.data = { version: 1, updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : null, platforms: raw?.platforms && typeof raw.platforms === 'object' ? raw.platforms : {} };
    } catch (error) {
      if (error.code === 'ENOENT') { this.mtimeMs = 0; this.data = { version: 1, updatedAt: null, platforms: {} }; }
    }
    return this.data;
  }
  async getPlatformOverrides(platform) {
    if (!VALID_PLATFORMS.has(platform)) return {};
    return (await this.load()).platforms?.[platform] || {};
  }
  async getSlotLocators(root, platform, slot) {
    const entry = (await this.getPlatformOverrides(platform))?.[slot];
    if (!entry) return [];
    const list = Array.isArray(entry.candidates) ? entry.candidates : entry.descriptor ? [entry.descriptor] : [];
    return list.map(desc => descriptorToLocator(root, desc)).filter(Boolean);
  }
  async saveUpdate(platform, slot, candidate, meta = {}) {
    if (!VALID_PLATFORMS.has(platform) || !VALID_SLOTS.has(slot)) return null;
    const clean = sanitizeDescriptor(candidate);
    if (!clean) return null;
    const run = async () => {
      await this.load(true);
      const platforms = structuredClone(this.data.platforms || {});
      const current = platforms[platform] || {};
      const existingList = Array.isArray(current[slot]?.candidates) ? current[slot].candidates : [];
      const deduped = [clean, ...existingList.filter(i => !(i.kind === clean.kind && i.value === clean.value && i.role === clean.role))].slice(0, 4);
      const updatedAt = new Date().toISOString();
      current[slot] = { descriptor: clean, candidates: deduped, source: String(meta.source || 'health-check-heuristic').slice(0, 60), reason: String(meta.reason || 'Primary selector missed; generalized check matched.').slice(0, 180), interaction: meta.interaction ? String(meta.interaction).slice(0, 30) : undefined, verifiedAt: updatedAt };
      platforms[platform] = current;
      const next = { version: 1, updatedAt, platforms };
      await atomicWrite(this.filePath, next);
      try { this.mtimeMs = (await fs.stat(this.filePath)).mtimeMs; } catch { this.mtimeMs = Date.now(); }
      this.data = next;
      return current[slot];
    };
    this.writeChain = this.writeChain.catch(() => {}).then(run);
    return this.writeChain;
  }
  async resetPlatform(platform) {
    if (!VALID_PLATFORMS.has(platform)) return false;
    const run = async () => {
      await this.load(true);
      const platforms = structuredClone(this.data.platforms || {});
      if (!Object.hasOwn(platforms, platform)) return false;
      delete platforms[platform];
      const next = { version: 1, updatedAt: new Date().toISOString(), platforms };
      await atomicWrite(this.filePath, next);
      try { this.mtimeMs = (await fs.stat(this.filePath)).mtimeMs; } catch { this.mtimeMs = Date.now(); }
      this.data = next;
      return true;
    };
    this.writeChain = this.writeChain.catch(() => {}).then(run);
    return this.writeChain;
  }
  async snapshot() { return structuredClone(await this.load()); }
}

export function getSharedSelectorRegistry(dataDir = DATA) {
  const key = path.resolve(dataDir);
  if (!cacheByDir.has(key)) cacheByDir.set(key, new SelectorRegistry({ dataDir: key }));
  return cacheByDir.get(key);
}
