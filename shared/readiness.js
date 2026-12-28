// Copyright (c) 2026 Mrinal. All rights reserved.
import { DESTINATIONS, validateDraft } from './platforms.js';
import { mediaFor } from './media.js';

export function setupIssues(config, id) {
  const p = config?.platforms?.[id] || {};
  if (id === 'x' && !p.handle) return ['Set the expected account handle in Connections.'];
  if (id === 'linkedin' && (!p.companyPageUrl || !p.companyName)) return ['Set the company admin URL and exact name in Connections.'];
  if (id.startsWith('youtube') && (!p.channelId || !p.channelName || !p.handle)) return ['Set the channel ID, exact name and handle in Connections.'];
  if (['whatsapp', 'telegram'].includes(id) && (!p.channelName || !p.channelUrl)) return ['Set the exact channel name and public channel link in Connections.'];
  return [];
}

export const blockedLoginStatuses = ['needs_login', 'wrong_account', 'needs_access', 'needs_setup', 'verification_failed', 'loading_timeout', 'network_error', 'needs_attention', 'manual_login'];

export function destinationReadiness(draft, media, config, login = {}, xLength, runs = []) {
  return Object.fromEntries(DESTINATIONS.map(p => {
    const errors = validateDraft({ ...draft, selected: [p.id] }, media, xLength);
    errors.push(...setupIssues(config, p.id));
    const connection = login[p.id];
    if (blockedLoginStatuses.includes(connection?.status)) errors.push(connection.message || 'Check this connection before running.');
    const last = runs.find(run => run.items.some(item => item.id === p.id));
    const item = last?.items.find(item => item.id === p.id);
    const previousIds = last?.mediaByPlatform?.[p.id] || last?.media.map(m => m.id);
    const currentIds = mediaFor(draft, media, p.id).map(m => m.id);
    const sameDraft = last?.captions[p.id] === draft.captions?.[p.id] && JSON.stringify(previousIds) === JSON.stringify(currentIds);
    const reviewedFreshAttempt = Boolean(draft.restartOf && draft.restartOf === last?.id && item?.status === 'failed' && !item.submitting);
    if (sameDraft && !reviewedFreshAttempt && ['failed', 'uncertain', 'attention', 'needs_setup'].includes(item?.status)) errors.push(`Last attempt needs review in Activity: ${String(item.message).slice(0, 300)}`);
    return [p.id, { ready: !errors.length, errors: [...new Set(errors)] }];
  }));
}
