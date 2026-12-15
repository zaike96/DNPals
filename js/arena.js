// Nest Clash: the Arena hub (chapter map + deck) and the battle screen.
import { html, raw, $, $$, setHTML, toast } from './ui.js';
import { animateCharacter } from './pixel.js';
import { animateBoss, bossFor } from './bosses.js';
import { heroLook, heroTitle, hasHero, levelFor } from './hero.js';
import { mountSprites, stopSprites, heroSlot, bossSlot } from './game.js';
import { cardHtml } from './battle.js';
import {
  CHAPTERS, STAGES, card, cardText, deckFor, lockedCards, loadProgress, saveResult, isUnlocked, starsFor,
  createBattle, playCard, endTurn, canPlay, intentSummary, STATUS_ICON, STATUS_HELP, MAX_ENERGY, ENERGY_PER_TURN,
} from './duel.js';

const TIER_ICON = { hatchling: '🥚', elite: '🛡️', boss: '🐉' };
const heroInfo = (p) => ({
  name: p.display_name, look: heroLook(p), base: p.avatar_base, spec: p.avatar_spec || null, level: levelFor(p.exp || 0),
});

// ------------------------------------------------------------------ hub (#/arena)
export function viewArena({ view, me, myProfile, signInPanel }) {
  if (!me) return setHTML(view, signInPanel('Log in to play Nest Clash with your hero.'));
  if (!hasHero(myProfile)) {
    return setHTML(view, html`<div class="panel center narrow"><h2>Create your hero first</h2>
      <p class="muted">Nest Clash uses your pixel hero: its class, look and level decide your cards.</p><a class="btn btn-primary" href="#/hero">🎨 Create my hero</a></div>`);
  }
  const hero = heroInfo(myProfile);
  const deck = deckFor(hero).map(card);
  const locked = lockedCards(hero);
  const progress = loadProgress();
  const totalStars = Object.values(progress.stars).reduce((a, b) => a + b, 0);

  setHTML(view, html`
    <section class="page-head arena-head">
      <div>
        <span class="hero-kicker">Arena · Nest Clash</span>
        <h1>Solo duels against the nest dragons</h1>
        <p class="muted">Turn-based card battles with your own hero. You gain ${ENERGY_PER_TURN} energy every round and unspent energy carries over (max ${MAX_ENERGY}), so you can save up for big turns. Clear stages to unlock the next; finish with more HP for more ⭐. Your hero level (from real party clears) unlocks new cards, and your specialization adds signature cards.</p>
      </div>
      <div class="arena-hero panel">
        ${heroSlot(myProfile, { cls: 'arena-hero-canvas' })}
        <div><strong>${myProfile.display_name}</strong>
          <div class="muted small">${heroTitle(myProfile)} · Lv ${hero.level}</div>
          <div class="arena-stats"><span>❤️ ${60 + 4 * hero.level}</span><span title="Energy per round (unspent energy carries over, max ${MAX_ENERGY})">⚡ +${ENERGY_PER_TURN}/round</span><span>🃏 ${deck.length}</span><span>⭐ ${totalStars}/${STAGES.length * 3}</span></div></div>
      </div>
    </section>

    <h2 class="section-title">🗺️ Adventure</h2>
    <div class="chapters">
      ${CHAPTERS.map((ch) => {
        const boss = bossFor(ch.nest);
        return html`<section class="chapter panel">
          <div class="chapter-art" style="--a:${boss.colors?.[2] || '#8a6fd1'};--b:${boss.colors?.[0] || '#2a2140'}">
            ${bossSlot(ch.nest, { cls: 'chapter-boss', defeated: true })}
            <div class="chapter-title"><span>Chapter ${ch.chapter}</span><strong>${ch.nest}</strong></div>
          </div>
          <ol class="stage-path">${ch.stages.map((s) => {
            const open = isUnlocked(s, progress);
            const stars = progress.stars[s.id] || 0;
            return html`<li>
              <${raw(open ? 'a' : 'span')} class="stage-node tier-${s.tier} ${open ? '' : 'locked'} ${stars ? 'cleared' : ''}" ${open ? raw(`href="#/arena/battle/${s.id}"`) : ''} title="${s.name}">
                <span class="stage-icon" aria-hidden="true">${open ? TIER_ICON[s.tier] : '🔒'}</span>
                <span class="stage-name">${s.tierLabel}</span>
                <span class="stage-stars" aria-label="${stars} of 3 stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
              </${raw(open ? 'a' : 'span')}></li>`;
          })}</ol>
        </section>`;
      })}
    </div>

    <h2 class="section-title">🃏 Your deck <span class="count-pill">${deck.length} cards</span></h2>
    <div class="deck-grid">${deck.map((c) => cardHtml(c))}</div>
    ${locked.length ? html`<h3 class="section-title small-title">🔒 Still locked</h3>
      <div class="deck-grid">${locked.map((c) => cardHtml(c, { locked: (c.unlock || 1) > hero.level ? `Lv ${c.unlock}` : 'Pick specialization', playable: false }))}</div>` : ''}
  `);
}

export { viewBattle, leaveBattle } from './battle.js';
