// Copyright (c) 2026 Mrinal. Draft lifecycle helpers shared with offline tests.
import { PLATFORMS } from './platforms.js';
import { TEXT_ONLY_PLATFORMS } from './media.js';

export function freshDraft() {
  return {
    captions: Object.fromEntries(PLATFORMS.map(p => [p.id, ''])),
    selected: [],
    mediaIds: [],
    mediaByPlatform: {},
    textOnlyPlatforms: []
  };
}

export function workspaceFingerprint(draft) {
  return JSON.stringify(Object.fromEntries(['captions', 'selected', 'mediaIds', 'mediaByPlatform', 'textOnlyPlatforms'].map(key => [key, draft[key]])));
}

export function reconcilePublishedDraft(draft, run) {
  const marker = draft.submission;
  if (!marker || marker.runId !== run?.id || run.mode !== 'LIVE' || !['completed', 'completed_with_errors', 'stopped', 'interrupted'].includes(run.status)) return null;
  const next = structuredClone(draft);
  delete next.submission;
  if (marker.fingerprint !== workspaceFingerprint(draft)) return { draft: next, cleared: false };
  const posted = run.items.filter(item => item.status === 'posted').map(item => item.id);
  if (!posted.length) return { draft: next, cleared: false };
  if (next.selected.every(id => posted.includes(id))) return { draft: freshDraft(), cleared: true };
  for (const id of posted) next.captions[id] = '';
  next.selected = next.selected.filter(id => !posted.includes(id));
  return { draft: next, cleared: false, posted };
}

export function restartChoices(run) {
  const items = new Map((run.items || []).map(item => [item.id, item]));
  const ids = new Set(items.keys());
  return PLATFORMS.filter(p => ids.has(p.id)).map(p => {
    const item = items.get(p.id), published = item?.status === 'posted', uncertain = item?.status === 'uncertain';
    return { id: p.id, published, uncertain, available: Boolean(run.captions?.[p.id]?.trim()), checked: !published && !uncertain };
  });
}

export function draftFromRun(run, selected) {
  const choices = restartChoices(run);
  const requested = selected ?? choices.filter(c => c.available && c.checked).map(c => c.id);
  if (!Array.isArray(requested) || new Set(requested).size !== requested.length || requested.some(id => !choices.some(c => c.id === id && c.available && !c.uncertain))) {
    throw new Error('Choose available destinations. Verify uncertain outcomes in Activity first.');
  }
  if (!requested.length) throw new Error('Select at least one destination.');
  const d = freshDraft();
  d.restartOf = run.id;
  d.captions = Object.fromEntries(PLATFORMS.map(p => [p.id, typeof run.captions?.[p.id] === 'string' ? run.captions[p.id] : '']));
  d.selected = choices.filter(c => requested.includes(c.id)).map(c => c.id);
  d.mediaIds = [...new Set((run.media || []).map(m => m.id))];
  d.mediaByPlatform = Object.fromEntries(PLATFORMS.filter(p => Object.hasOwn(run.mediaByPlatform || {}, p.id)).map(p => [p.id, [...new Set(run.mediaByPlatform[p.id].filter(id => d.mediaIds.includes(id)))]]));
  d.textOnlyPlatforms = TEXT_ONLY_PLATFORMS.filter(id => Object.hasOwn(d.mediaByPlatform, id) && d.mediaByPlatform[id].length === 0);
  return d;
}
