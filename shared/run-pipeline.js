// Copyright (c) 2026 Mrinal. Browser-only execution pipeline helpers.

export const executionLane = () => 'browser';

export function executionDependency() {
  return { state: 'ready', message: '', dependsOn: [] };
}

export function pipelineCandidates(run, occupied = new Set()) {
  if (occupied.has('browser')) return [];
  const next = run.items.find(i => i.status === 'queued');
  return next ? [next] : [];
}

export function pipelineContinuable(run, item) {
  return item?.status === 'attention';
}
