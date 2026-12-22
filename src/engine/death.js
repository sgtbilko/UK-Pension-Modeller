// src/engine/death.js — who is alive, and who holds an inherited pot (spec 4.17). Version 0.1, 21 December 2026 (stage 16).

/** Tax on inherited pension money depends on whether the owner died before this age. */
export const TAX_FREE_DEATH_AGE = 75;

/** The people still alive, in input order. */
export const living = (state, people) => people.filter((p) => !state.persons?.[p.id]?.status.dead);

/** The person who uses an account and is taxed on it: the survivor once its owner has died. */
export const holderOf = (state, ctx, ownerId) => (state.persons[ownerId].status.dead ? ctx.death.survivor : ownerId);
