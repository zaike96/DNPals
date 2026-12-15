// Design sheet for the DNPals pixel characters.
import {
  SIZE, BASE_CLASSES, SKINS, HAIR_COLORS, HAIR_STYLES, ANIMATIONS,
  animateCharacter, drawCharacter, spriteSheet, SPECS,
} from './pixel.js';
import { drawEmblem, EMBLEM_NAMES } from './emblems.js';
import { CLASS_GROUPS } from './config.js';

const classColor = (name) => CLASS_GROUPS.find((g) => g.base === name)?.color || '#f0b44c';

const DESC = {
  Warrior: 'Heavy greatsword, steel pauldrons and a headband. Front-line fighter.',
  Archer: 'Green hood, quiver and longbow. Ranged precision.',
  Sorceress: 'Flowing hair, gem circlet, long robe and a glowing orb staff.',
  Cleric: 'White and gold robe, holy headpiece, mace and round shield.',
  Academic: 'Goggles, satchel and a chunky arcane blaster.',
  Kali: 'Dancer outfit with sash ribbons, flower ornament and a golden chakram.',
  Assassin: 'Dark hood, face scarf and twin curved blades. Silent and fast.',
  Lancea: 'Crimson armor, plumed headpiece, navy cape and a long spear.',
  Machina: 'Mechanical headset and big glowing knuckle gauntlets.',
  Vandar: 'Red bandana with flowing tails and a katana.',
  Arta: 'Ringmaster style: mini top hat, star wand and a hoop.',
};

const look = { skin: 'light', hairColor: 'black', hair: null };
let selected = 'Warrior';
let animation = 'idle';
let spec = null; // specialization of the selected base (unlocked at Lv 5)
let stops = [];

const byId = (id) => document.getElementById(id);

function clear(element) {
  while (element.firstChild) element.removeChild(element.firstChild);
}

function capitalise(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function swatch(button, color) {
  // A canvas supplies the color without an inline style attribute.
  const sample = document.createElement('canvas');
  sample.width = 26;
  sample.height = 26;
  sample.setAttribute('aria-hidden', 'true');
  const ctx = sample.getContext('2d');
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(13, 13, 12, 0, Math.PI * 2);
  ctx.fill();
  button.appendChild(sample);
}

function picker(element, items, key, render) {
  clear(element);
  items.forEach((item) => {
    const value = item && typeof item === 'object' ? item.id : item;
    const button = document.createElement('button');
    button.type = 'button';
    render(button, item, value);
    button.setAttribute('aria-pressed', String(look[key] === value));
    button.addEventListener('click', () => {
      look[key] = value;
      refresh();
    });
    element.appendChild(button);
  });
}

function controls() {
  picker(byId('skins'), SKINS, 'skin', (button, item, value) => {
    button.className = 'swatch' + (look.skin === value ? ' on' : '');
    button.title = capitalise(value);
    button.setAttribute('aria-label', capitalise(value) + ' skin');
    swatch(button, item.S);
  });

  picker(byId('hairs'), HAIR_COLORS, 'hairColor', (button, item, value) => {
    button.className = 'swatch' + (look.hairColor === value ? ' on' : '');
    button.title = capitalise(value);
    button.setAttribute('aria-label', capitalise(value) + ' hair');
    swatch(button, item.H);
  });

  picker(byId('styles'), [null, ...HAIR_STYLES], 'hair', (button, item, value) => {
    button.className = 'pill' + (look.hair === value ? ' on' : '');
    button.textContent = value ? capitalise(value) : 'Class default';
  });

  clear(animationButtons);
  ANIMATIONS.forEach((name) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pill' + (animation === name ? ' on' : '');
    button.textContent = capitalise(name);
    button.setAttribute('aria-pressed', String(animation === name));
    button.addEventListener('click', () => {
      animation = name;
      refresh();
    });
    animationButtons.appendChild(button);
  });

  // Specialization pills for the selected base class.
  clear(specButtons);
  [null, ...Object.keys(SPECS).filter((name) => SPECS[name].base === selected)].forEach((name) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pill spec-pill' + (spec === name ? ' on' : '');
    button.setAttribute('aria-pressed', String(spec === name));
    if (name) {
      button.appendChild(emblem(name, 'emblem-sm'));
      button.append(name + (SPECS[name].kind === 'spin-off' ? ' ★' : ''));
      button.title = `${SPECS[name].theme} · ${SPECS[name].weapon}`;
    } else button.textContent = 'Base (Lv 1-4)';
    button.addEventListener('click', () => { spec = name; refresh(); });
    specButtons.appendChild(button);
  });
}

function emblem(name, cls) {
  const c = document.createElement('canvas');
  drawEmblem(c, name);
  c.className = cls;
  c.setAttribute('aria-hidden', 'true');
  return c;
}

const animationRow = document.createElement('div');
animationRow.className = 'ctl-row';
const animationLabel = document.createElement('span');
animationLabel.textContent = 'Animation';
const animationButtons = document.createElement('div');
animationButtons.className = 'ctl-row';
animationButtons.setAttribute('role', 'group');
animationButtons.setAttribute('aria-label', 'Animation');
animationRow.append(animationLabel, animationButtons);
document.querySelector('.lab-controls').appendChild(animationRow);

const specRow = document.createElement('div');
specRow.className = 'ctl-row';
const specLabel = document.createElement('span');
specLabel.textContent = 'Specialization';
const specButtons = document.createElement('div');
specButtons.className = 'ctl-row';
specButtons.setAttribute('role', 'group');
specButtons.setAttribute('aria-label', 'Specialization');
specRow.append(specLabel, specButtons);
document.querySelector('.lab-controls').appendChild(specRow);

// Emblem gallery: every base class followed by its specializations.
const emblemSection = document.createElement('section');
emblemSection.className = 'emblem-gallery';
const emblemTitle = document.createElement('h2');
emblemTitle.textContent = 'Class emblems';
const emblemNote = document.createElement('p');
emblemNote.className = 'note';
emblemNote.textContent = 'Original 16×16 emblems, shown at 2×. Base classes first in each row; ★ = spin-off class.';
emblemSection.append(emblemTitle, emblemNote);
document.querySelector('.lab').appendChild(emblemSection);
function renderEmblems() {
  [...emblemSection.querySelectorAll('.emblem-row')].forEach((el) => el.remove());
  CLASS_GROUPS.forEach((g) => {
    const row = document.createElement('div');
    row.className = 'emblem-row';
    [g.base, ...g.jobs].forEach((name, i) => {
      const item = document.createElement('figure');
      item.className = 'emblem-item' + (i === 0 ? ' is-base' : '');
      const label = document.createElement('figcaption');
      label.textContent = name + (SPECS[name]?.kind === 'spin-off' ? ' ★' : '');
      item.append(emblem(name, 'emblem-lg'), label);
      row.appendChild(item);
    });
    emblemSection.appendChild(row);
  });
}
renderEmblems();

// Place the sheet after the existing preview section so its native 192 × 144
// size remains usable on phones and is not affected by the big-preview CSS.
const sheetSection = document.createElement('section');
sheetSection.setAttribute('aria-label', 'Selected character sprite sheet');
const sheetTitle = document.createElement('h3');
sheetTitle.textContent = 'Sprite sheet';
const sheetDescription = document.createElement('p');
sheetDescription.className = 'note';
sheetDescription.textContent = 'Rows: idle, walk, attack. Columns: frames 1–4.';
const sheetHolder = document.createElement('div');
sheetSection.append(sheetTitle, sheetDescription, sheetHolder);
const bigSection = byId('big').closest('.big');
bigSection.insertAdjacentElement('afterend', sheetSection);

function refresh() {
  stops.forEach((stop) => stop());
  stops = [];
  controls();

  const grid = byId('grid');
  clear(grid);

  BASE_CLASSES.forEach((cls) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'class-card' + (cls.name === selected ? ' on' : '');
    card.setAttribute('aria-pressed', String(cls.name === selected));
    card.style.setProperty('--c', classColor(cls.name)); // CSSOM is allowed by the site's CSP

    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    canvas.setAttribute('aria-hidden', 'true');

    const name = document.createElement('strong');
    name.textContent = cls.name;
    const description = document.createElement('small');
    description.textContent = DESC[cls.name].split('.')[0];
    card.append(canvas, name, description);
    card.addEventListener('click', () => {
      if (selected !== cls.name) spec = null;
      selected = cls.name;
      refresh();
    });
    grid.appendChild(card);

    stops.push(animateCharacter(canvas, {
      ...look,
      base: cls.name,
      hair: look.hair || undefined,
    }, { anim: animation }));
  });

  const selectedLook = {
    ...look,
    base: selected,
    spec: spec || undefined,
    hair: look.hair || undefined,
  };

  stops.push(animateCharacter(byId('big'), selectedLook, { anim: animation }));
  drawCharacter(byId('chip'), selectedLook, { shadow: false });
  const title = byId('big-name');
  clear(title);
  title.append(emblem(spec || selected, 'emblem-title'), spec || selected);
  const info = spec ? SPECS[spec] : null;
  byId('big-desc').textContent = info
    ? `${selected} specialization${info.kind === 'spin-off' ? ' (spin-off)' : ''}, unlocks at Lv 5. ${info.theme}. Weapon: ${info.weapon}. Look: ${info.motifs}.`
    : DESC[selected];
  byId('chip-sub').textContent = spec ? `${spec} · Lv 5` : `${selected} · Lv 1`;

  clear(sheetHolder);
  const sheet = spriteSheet(selectedLook);
  sheet.setAttribute('aria-label', `${selected} sprite sheet: idle, walk and attack`);
  sheetHolder.appendChild(sheet);
}

refresh();
