// Hero mini-game rules shared by the pages. These match the database functions in
// supabase/006-hero-minigame.sql, so what players see is what the server awards.
import { drawCharacter, animateCharacter } from './pixel.js';

export const SPEC_LEVEL = 5;
export const MAX_LEVEL = 99;

// Lv N needs 5 * (N - 1) * (N + 2) total EXP (Lv 2 = 20, Lv 5 = 140).
export const expForLevel = (lv) => 5 * (lv - 1) * (lv + 2);
export const levelFor = (exp = 0) => Math.min(MAX_LEVEL, Math.max(1, Math.floor((-1 + Math.sqrt(9 + (4 * Math.max(exp, 0)) / 5)) / 2)));

// EXP for one clear: Light 10, Normal 15, EX 20, Hardcore 25, +5 for 8-man nests.
export function expForClear(kind = '', size = 4) {
  const base = /-hc$/.test(kind) ? 25 : kind === 'rcr-ex' ? 20 : /-light$/.test(kind) ? 10 : 15;
  return base + (size >= 8 ? 5 : 0);
}

export function progress(exp = 0) {
  const lv = levelFor(exp);
  const from = expForLevel(lv);
  const to = expForLevel(Math.min(lv + 1, MAX_LEVEL));
  return { lv, exp, from, to, pct: lv >= MAX_LEVEL ? 100 : Math.round(((exp - from) / (to - from)) * 100) };
}

export const hasHero = (p) => !!p?.avatar_base;

// The look object the pixel renderer understands, from a profile row.
export function heroLook(p) {
  return {
    base: p?.avatar_base || 'Warrior',
    spec: p?.avatar_spec || undefined,
    skin: p?.avatar_skin || 'light',
    hair: p?.avatar_hair || undefined,
    hairColor: p?.avatar_hair_color || 'black',
  };
}

export const heroTitle = (p) => p?.avatar_spec || p?.avatar_base || 'No hero yet';

// Small helpers to put a hero on the page.
export function heroCanvas(p, { anim = 'idle', animate = true, cls = 'hero-canvas', shadow = true } = {}) {
  const c = document.createElement('canvas');
  c.className = cls;
  c.setAttribute('aria-hidden', 'true');
  if (animate) c._stop = animateCharacter(c, heroLook(p), { anim });
  else drawCharacter(c, heroLook(p), { shadow });
  return c;
}

// Stop all hero animations inside an element (call before re-rendering it).
export function stopHeroes(root = document) {
  root.querySelectorAll('canvas').forEach((c) => { if (c._stop) { c._stop(); c._stop = null; } });
}
