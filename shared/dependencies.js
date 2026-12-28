// Copyright (c) 2026 Mrinal. Draft selection helpers.
import { DESTINATIONS } from './platforms.js';

export function setDestinationSelected(draft, id, enabled) {
  if (!DESTINATIONS.some(destination => destination.id === id)) throw new Error('Unknown destination.');
  const selected = new Set(Array.isArray(draft.selected) ? draft.selected : []);
  if (enabled) selected.add(id);
  else selected.delete(id);
  draft.selected = DESTINATIONS.filter(destination => selected.has(destination.id)).map(destination => destination.id);
  return draft;
}

export function dependencyRequirements() {
  return [];
}

export function resolveDependencyLinks(draft) {
  return structuredClone(draft);
}

export function skipDestination(draft, id) {
  return setDestinationSelected(structuredClone(draft), id, false);
}
