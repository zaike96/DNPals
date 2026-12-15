// Pixel hero mini-game: hero creator, top-right hero chip, character rooms,
// party battle scene and Lv 5 specialization. Used by app.js.
import * as C from './config.js';
import { html, raw, $, $$, setHTML, toast, timeAgo } from './ui.js';
import { SKINS, HAIR_COLORS, HAIR_STYLES, BASE_CLASSES, SPECS, drawCharacter, animateCharacter } from './pixel.js';
import { drawEmblem } from './emblems.js';
import { drawBoss, bossFor } from './bosses.js';
import { heroLook, heroTitle, hasHero, progress, levelFor, SPEC_LEVEL, expForClear } from './hero.js';

// ------------------------------------------------------------------ sprite slots
// Views write <canvas data-hero="id"> placeholders; mountSprites() starts them after render.
const slots = new Map();
let slotSeq = 0;
const slot = (data) => { const id = `s${++slotSeq}`; slots.set(id, data); return id; };

export const heroSlot = (profileOrLook, { anim = 'idle', cls = 'hero-canvas', battle = false, still = false } = {}) => {
  const look = profileOrLook && 'avatar_base' in profileOrLook ? heroLook(profileOrLook) : (profileOrLook?.base ? profileOrLook : heroLook(profileOrLook));
  return html`<canvas class="${cls}" data-sprite="${slot({ type: 'hero', look, anim, battle, still })}" aria-hidden="true"></canvas>`;
};
export const bossSlot = (nestName, { cls = 'boss-canvas', battle = true, defeated = false } = {}) =>
  html`<canvas class="${cls}" data-sprite="${slot({ type: 'boss', nestName, battle, defeated })}" aria-hidden="true"></canvas>`;
export const emblemSlot = (name, cls = 'emblem') =>
  html`<canvas class="${cls}" data-sprite="${slot({ type: 'emblem', name })}" aria-hidden="true"></canvas>`;

// Idle most of the time, with an occasional attack: heroes "preparing to fight".
function battleLoop(draw, { idleTicks = 22, attackTicks = 6, fps = 7, offset = 0 } = {}) {
  let tick = offset;
  const step = () => {
    const cycle = idleTicks + attackTicks;
    const t = tick % cycle;
    if (t < idleTicks) draw('idle', t);
    else draw('attack', Math.min(t - idleTicks, 3));
    tick++;
  };
  step();
  const id = setInterval(step, 1000 / fps);
  return () => clearInterval(id);
}

export function mountSprites(root) {
  if (!root) return;
  let i = 0;
  root.querySelectorAll('canvas[data-sprite]').forEach((c) => {
    if (c._mounted) return;
    const s = slots.get(c.dataset.sprite);
    slots.delete(c.dataset.sprite);
    if (!s) return;
    c._mounted = true;
    if (s.type === 'emblem') drawEmblem(c, s.name);
    else if (s.type === 'boss') {
      if (s.defeated) drawBoss(c, s.nestName, { anim: 'idle', frame: 0 });
      else c._stop = battleLoop((anim, f) => drawBoss(c, s.nestName, { anim, frame: f }), { idleTicks: 26, attackTicks: 5, fps: 6, offset: 9 });
    } else if (s.still) drawCharacter(c, s.look, { anim: s.anim, frame: 0 });
    else if (s.battle) c._stop = battleLoop((anim, f) => drawCharacter(c, s.look, { anim, frame: f }), { offset: (i++ * 7) % 22 });
    else c._stop = animateCharacter(c, s.look, { anim: s.anim });
  });
}

export function stopSprites(root) {
  if (!root) return;
  root.querySelectorAll('canvas[data-sprite]').forEach((c) => { if (c._stop) { c._stop(); c._stop = null; } });
}

// ------------------------------------------------------------------ header chip
export function heroChip(profile) {
  const pr = progress(profile?.exp || 0);
  return html`
    <div class="hero-menu-wrap">
      <button class="hero-chip" data-action="hero-menu" aria-haspopup="true" aria-expanded="false" title="Your hero">
        ${heroSlot(profile, { cls: 'hero-chip-canvas' })}
        <span class="hero-chip-text"><strong>${profile.display_name}</strong><small>${heroTitle(profile)} · Lv ${pr.lv}</small></span>
      </button>
      <div class="hero-menu" hidden>
        <a href="#/room/me">🏠 Visit my room</a>
        <a href="#/hero">🎨 Edit my hero</a>
        <a href="#/me">👤 My profile</a>
        <button data-action="signout">Log out</button>
      </div>
    </div>`;
}

export function toggleHeroMenu(force) {
  const menu = $('.hero-menu');
  const btn = $('.hero-chip');
  if (!menu || !btn) return;
  const open = force ?? menu.hidden;
  menu.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.hero-menu-wrap')) toggleHeroMenu(false);
  else if (e.target.closest('.hero-menu a')) toggleHeroMenu(false);
});

// ------------------------------------------------------------------ hero creator (#/hero)
export async function viewHero({ view, store, me, myProfile, myChars, onSaved, signInPanel }) {
  if (!me) return setHTML(view, signInPanel('Log in to create your hero.'));
  const firstBase = myChars?.find((c) => c.class)?.class;
  const draft = {
    avatar_base: myProfile?.avatar_base || (firstBase && C.classInfo(firstBase).base) || 'Warrior',
    avatar_skin: myProfile?.avatar_skin || 'light',
    avatar_hair: myProfile?.avatar_hair || null,
    avatar_hair_color: myProfile?.avatar_hair_color || 'black',
  };
  const isNew = !hasHero(myProfile);
  const pr = progress(myProfile?.exp || 0);

  setHTML(view, html`
    <a class="back" href="#/me">← My profile</a>
    <h1>${isNew ? 'Create your hero' : 'Edit your hero'}</h1>
    <p class="muted">${isNew
      ? 'Your pixel hero appears in the top-right corner, in your room and in party battle scenes. Pick your base class and look. At Lv 5 you unlock your specialization.'
      : `Lv ${pr.lv} ${heroTitle(myProfile)}. Changing your base class resets your specialization (you can pick a new one at Lv 5).`}</p>
    <div class="hero-builder">
      <section class="panel hero-stage">
        <canvas id="hero-preview" class="hero-preview" aria-label="Hero preview"></canvas>
        <div class="anim-pills" role="group" aria-label="Animation">
          ${['idle', 'walk', 'attack'].map((a, i) => html`<button type="button" class="pill ${i === 0 ? 'on' : ''}" data-anim="${a}">${a[0].toUpperCase() + a.slice(1)}</button>`)}
        </div>
        <p class="hero-preview-name" id="hero-preview-name"></p>
      </section>
      <section class="panel stack">
        <h2>Base class</h2>
        <div class="base-grid" role="radiogroup" aria-label="Base class">
          ${BASE_CLASSES.map((b) => html`
            <button type="button" class="base-option" data-base="${b.name}" style="--c:${C.CLASS_GROUPS.find((g) => g.base === b.name)?.color}" role="radio">
              ${heroSlot({ ...heroLook({}), base: b.name, skin: draft.avatar_skin, hairColor: draft.avatar_hair_color }, { cls: 'base-option-canvas', still: true })}
              <span>${b.name}</span>
            </button>`)}
        </div>
        <h2>Skin</h2>
        <div class="swatch-row" data-group="avatar_skin">
          ${SKINS.map((s) => html`<button type="button" class="swatch" data-value="${s.id}" title="${s.id}" style="--sw:${s.S}" aria-label="${s.id} skin"></button>`)}
        </div>
        <h2>Hair style</h2>
        <div class="pill-row" data-group="avatar_hair">
          <button type="button" class="pill" data-value="">Class default</button>
          ${HAIR_STYLES.map((h) => html`<button type="button" class="pill" data-value="${h}">${h[0].toUpperCase() + h.slice(1)}</button>`)}
        </div>
        <h2>Hair color</h2>
        <div class="swatch-row" data-group="avatar_hair_color">
          ${HAIR_COLORS.map((h) => html`<button type="button" class="swatch" data-value="${h.id}" title="${h.id}" style="--sw:${h.H}" aria-label="${h.id} hair"></button>`)}
        </div>
        <button class="btn btn-primary btn-lg" id="save-hero">${isNew ? 'Create hero' : 'Save hero'}</button>
      </section>
    </div>`);
  mountSprites(view);

  let anim = 'idle';
  let stop = null;
  const look = () => ({ base: draft.avatar_base, skin: draft.avatar_skin, hair: draft.avatar_hair || undefined, hairColor: draft.avatar_hair_color,
    spec: draft.avatar_base === myProfile?.avatar_base ? myProfile?.avatar_spec || undefined : undefined });
  const sync = () => {
    if (stop) stop();
    stop = animateCharacter($('#hero-preview'), look(), { anim });
    $('#hero-preview')._stop = stop;
    const l = look();
    $('#hero-preview-name').textContent = l.spec ? `${l.spec} (${l.base})` : `${l.base} · base class`;
    $$('.base-option', view).forEach((b) => { const on = b.dataset.base === draft.avatar_base; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    $$('[data-group]', view).forEach((g) => $$('button', g).forEach((b) => b.classList.toggle('on', (b.dataset.value || null) === (draft[g.dataset.group] || null))));
    $$('[data-anim]', view).forEach((b) => b.classList.toggle('on', b.dataset.anim === anim));
  };
  view.querySelector('.hero-builder').addEventListener('click', (e) => {
    const base = e.target.closest('.base-option');
    const opt = e.target.closest('[data-group] button');
    const a = e.target.closest('[data-anim]');
    if (base) draft.avatar_base = base.dataset.base;
    else if (opt) draft[opt.closest('[data-group]').dataset.group] = opt.dataset.value || null;
    else if (a) anim = a.dataset.anim;
    else return;
    sync();
  });
  $('#save-hero').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (myProfile?.avatar_spec && draft.avatar_base !== myProfile.avatar_base
      && !confirm(`Changing your base class removes your ${myProfile.avatar_spec} specialization. Continue?`)) return;
    btn.disabled = true;
    try {
      const saved = await store.saveHero(draft);
      toast(isNew ? 'Hero created! 🎉' : 'Hero saved', 'ok');
      onSaved(saved);
    } catch (err) { toast(err.message, 'error'); btn.disabled = false; }
  });
  sync();
}

// ------------------------------------------------------------------ room (#/room/:id)
const DECOR = [
  { lv: 1, key: 'rug', label: 'Woven rug' },
  { lv: 3, key: 'banner', label: 'Class banner' },
  { lv: 5, key: 'crest', label: 'Specialization crest' },
  { lv: 8, key: 'torches', label: 'Wall torches' },
  { lv: 12, key: 'gold', label: 'Golden trim' },
  { lv: 20, key: 'aura', label: 'Hero aura' },
];

export async function viewRoom({ view, store, me, id, current, onSpecChosen }) {
  const uid = id === 'me' ? me?.id : id;
  if (!uid) return setHTML(view, html`<div class="panel center narrow"><h2>Log in first</h2><p class="muted">Log in to visit your room.</p><button class="btn btn-primary" data-action="signin">Log in</button></div>`);
  const [profile, clears] = await Promise.all([store.getProfile(uid), store.listClears(uid).catch(() => [])]);
  if (!current()) return;
  if (!profile) return setHTML(view, html`<div class="panel center"><h2>Player not found</h2><a class="btn" href="#/">Back</a></div>`);
  const own = me && me.id === uid;
  const pr = progress(profile.exp || 0);
  const color = C.CLASS_GROUPS.find((g) => g.base === profile.avatar_base)?.color || '#f0b44c';
  const unlocked = DECOR.filter((d) => pr.lv >= d.lv).map((d) => d.key);
  const byNest = {};
  clears.forEach((c) => { const n = C.nestInfo(c.kind); byNest[n.name] = (byNest[n.name] || 0) + 1; });
  const nests = [...new Set(C.NESTS.map((n) => n.name))];
  const specChoices = profile.avatar_base ? Object.keys(SPECS).filter((s) => SPECS[s].base === profile.avatar_base) : [];
  const canPick = own && hasHero(profile) && pr.lv >= SPEC_LEVEL;

  setHTML(view, html`
    <a class="back" href="javascript:history.back()">← Back</a>
    <section class="room ${unlocked.map((k) => `has-${k}`).join(' ')}" style="--c:${color}">
      <div class="room-wall">
        ${unlocked.includes('banner') ? html`<div class="room-banner left"></div><div class="room-banner right"></div>` : ''}
        ${unlocked.includes('torches') ? html`<div class="room-torch left"></div><div class="room-torch right"></div>` : ''}
        ${unlocked.includes('crest') && profile.avatar_spec ? html`<div class="room-crest">${emblemSlot(profile.avatar_spec, 'room-crest-canvas')}</div>` : ''}
        <div class="room-shelf">
          ${nests.map((n) => html`<div class="trophy ${byNest[n] ? 'won' : ''}" title="${n}: ${byNest[n] || 0} clear${byNest[n] === 1 ? '' : 's'}">
            ${bossSlot(n, { cls: 'trophy-canvas', defeated: true })}<span>${byNest[n] || 0}</span></div>`)}
        </div>
      </div>
      <div class="room-floor">${unlocked.includes('rug') ? html`<div class="room-rug"></div>` : ''}</div>
      <div class="room-hero">
        ${hasHero(profile) ? heroSlot(profile, { cls: 'room-hero-canvas' }) : html`<p class="muted">No hero yet.</p>`}
      </div>
      <div class="room-plate">
        <div class="room-name">${profile.avatar_spec || profile.avatar_base ? emblemSlot(profile.avatar_spec || profile.avatar_base, 'emblem-title') : ''}<strong>${profile.display_name}</strong></div>
        <div class="room-sub">${heroTitle(profile)} · Lv ${pr.lv}</div>
        <div class="exp-bar" role="progressbar" aria-valuenow="${pr.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="EXP to next level"><i style="width:${pr.pct}%"></i></div>
        <div class="room-sub small">${pr.exp - pr.from} / ${pr.to - pr.from} EXP to Lv ${pr.lv + 1} · ${profile.clears || 0} clears</div>
      </div>
    </section>

    ${own && !hasHero(profile) ? html`<section class="panel center"><h2>Create your hero</h2><p class="muted">Your room needs a hero.</p><a class="btn btn-primary" href="#/hero">Create my hero</a></section>` : ''}

    ${own && hasHero(profile) && specChoices.length ? html`
      <section class="panel spec-picker">
        <div class="panel-title"><h2>${profile.avatar_spec ? 'Specialization' : 'Choose your specialization'}</h2>
          <span class="muted small">${pr.lv >= SPEC_LEVEL ? (profile.avatar_spec ? 'You can switch any time.' : 'You reached Lv 5!') : `Unlocks at Lv ${SPEC_LEVEL} (${Math.max(0, 140 - (profile.exp || 0))} EXP to go)`}</span></div>
        <div class="spec-grid">
          ${specChoices.map((s) => html`
            <button type="button" class="spec-card ${profile.avatar_spec === s ? 'on' : ''} ${SPECS[s].kind === 'spin-off' ? 'spin' : ''}" data-action="choose-spec" data-spec="${s}" ${canPick ? '' : raw('disabled')}>
              ${heroSlot({ ...heroLook(profile), spec: s }, { cls: 'spec-card-canvas', still: !canPick })}
              <span class="spec-card-name">${emblemSlot(s, 'emblem-sm')} ${s}${SPECS[s].kind === 'spin-off' ? ' ★' : ''}</span>
              <small>${SPECS[s].theme}</small>
            </button>`)}
        </div>
      </section>` : ''}

    <div class="two-col">
      <section class="panel">
        <h2>Room upgrades</h2>
        <ul class="decor-list">${DECOR.map((d) => html`<li class="${pr.lv >= d.lv ? 'on' : ''}">${pr.lv >= d.lv ? '✅' : '🔒'} ${d.label} <span class="muted small">Lv ${d.lv}</span></li>`)}</ul>
      </section>
      <section class="panel">
        <h2>Recent clears</h2>
        ${clears.length ? html`<ul class="activity">${clears.slice(0, 8).map((c) => html`<li><span>${C.nestInfo(c.kind).label}</span><span class="status open">+${c.exp} EXP</span><span class="muted small">${timeAgo(c.created_at)}</span></li>`)}</ul>`
        : html`<p class="muted">No clears yet. Join a party and ask the leader to mark the run as cleared.</p>`}
      </section>
    </div>`);

  view.querySelector('.spec-grid')?.addEventListener('click', async (e) => {
    const card = e.target.closest('[data-spec]');
    if (!card || card.disabled) return;
    e.stopPropagation();
    const s = card.dataset.spec;
    if (s === profile.avatar_spec) return;
    if (!confirm(`Become a ${s}?`)) return;
    try { await store.chooseSpec(s); toast(`You are now a ${s}! ✨`, 'ok'); onSpecChosen(); }
    catch (err) { toast(err.message, 'error'); }
  }, true);
}

// ------------------------------------------------------------------ party battle scene
export function battleScene(p, heroes) {
  const n = C.nestInfo(p.kind);
  const boss = bossFor(n.name);
  const cleared = !!p.cleared_at;
  const later = p.starts_at && new Date(p.starts_at) > Date.now();
  return html`
    <section class="battle ${cleared ? 'cleared' : ''}" aria-label="Party battle scene">
      <div class="battle-boss">
        ${bossSlot(n.name, { cls: 'battle-boss-canvas', defeated: cleared })}
        <span class="battle-boss-name">${boss.name || n.name}${boss.title ? html` <small>${boss.title}</small>` : ''}</span>
      </div>
      <div class="battle-heroes">
        ${heroes.map((h, i) => html`<figure class="battle-hero" style="--i:${i}">
          ${heroSlot(h, { cls: 'battle-hero-canvas', battle: !cleared })}
          <figcaption>${h.display_name}</figcaption></figure>`)}
      </div>
      <div class="battle-caption">${cleared ? '🏆 Cleared!' : later ? '⏳ Gathering the party…' : '⚔️ Preparing to fight…'}</div>
    </section>`;
}

export { expForClear, levelFor, SPEC_LEVEL, hasHero, heroTitle, progress };
