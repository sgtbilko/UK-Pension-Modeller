// src/engine/phases/events.js — phase 2 (spec 7.5 step 2). Version 0.2, 21 December 2026 (stage 16: death first; no events for the dead). Earlier: v0.1 (stage 4).

import { deathEvent } from '../events.js';
import { houseEvents } from '../release.js';

export function events(state, ctx) {
  const postings = deathEvent(state, ctx);
  for (const p of ctx.inputs.people) {
    if (state.persons[p.id].status.dead) continue;
    for (const h of ctx.eventHandlers) if (h.due(p, state, ctx)) postings.push(...h.apply(p, state, ctx));
  }
  // After everyone's own events, so a move in this month is already known.
  postings.push(...houseEvents(state, ctx));
  return postings;
}
