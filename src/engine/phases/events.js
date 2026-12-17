// src/engine/phases/events.js — phase 2 (spec 7.5 step 2). Version 0.1, 13 December 2026 (stage 4).

export function events(state, ctx) {
  const postings = [];
  for (const p of ctx.inputs.people) {
    for (const h of ctx.eventHandlers) if (h.due(p, state, ctx)) postings.push(...h.apply(p, state, ctx));
  }
  return postings;
}
