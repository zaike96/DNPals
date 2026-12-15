// Small UI helpers. `html` escapes everything you put in ${...} so player-written
// text can never inject code into the page. Use raw() only for trusted markup.
import { classInfo, roleInfo, categoryInfo, nstgLabel } from './config.js';

export class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(s);

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
const fmt = (v) => (v == null || v === false || v === true ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(fmt).join('') : esc(v));

export function html(strings, ...vals) {
  let out = strings[0];
  for (let i = 0; i < vals.length; i++) out += fmt(vals[i]) + strings[i + 1];
  return new Raw(out);
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const setHTML = (el, content) => { if (el) el.innerHTML = fmt(content); };
export const safeUrl = (u) => (typeof u === 'string' && /^https:\/\//i.test(u) ? u : null);

// ---- time ----
export function timeAgo(t) {
  const s = (Date.now() - new Date(t)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
export function timeUntil(t) {
  const s = (new Date(t) - Date.now()) / 1000;
  if (s <= 60) return 'now';
  if (s < 3600) return `in ${Math.round(s / 60)}m`;
  if (s < 86400) { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return `in ${h}h${m ? ` ${m}m` : ''}`; }
  return `in ${Math.round(s / 86400)}d`;
}
export const localTime = (t) => new Date(t).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export const isFuture = (t) => !!t && new Date(t) > Date.now() + 60e3;
export const startLabel = (t) => (isFuture(t) ? `Starts ${timeUntil(t)}` : 'Now');

// ---- bits of UI ----
export function avatar(p, size = 'md') {
  const name = p?.display_name || '?';
  const url = safeUrl(p?.avatar_url);
  if (url) return html`<img class="avatar ${size}" src="${url}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
  const hue = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
  return html`<span class="avatar ${size}" style="--h:${hue}" aria-hidden="true">${name.trim().slice(0, 1).toUpperCase()}</span>`;
}
export const classChip = (name) => html`<span class="chip class-chip" style="--c:${classInfo(name).color}">${name}</span>`;
export const roleChip = (name) => html`<span class="chip role-chip" style="--c:${roleInfo(name).color}">${name}</span>`;
export const tagChip = (name) => html`<span class="tag-chip" style="--c:${categoryInfo(name).color}">${name}</span>`;
export const nstgBadge = (n) => (n ? html`<span class="nstg-badge" title="NSTG">${nstgLabel(n)}</span>` : '');

export function options(list, selected, emptyLabel) {
  const items = list.map((o) => (typeof o === 'object' ? o : { value: o, label: o }));
  return html`${emptyLabel != null ? html`<option value="">${emptyLabel}</option>` : ''}${items.map(
    (o) => html`<option value="${o.value}" ${String(o.value) === String(selected ?? '') ? raw('selected') : ''}>${o.label}</option>`,
  )}`;
}

export function toast(msg, kind = 'info') {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.classList.add('out'), 3200);
  setTimeout(() => el.remove(), 3600);
}

export function openModal(content) {
  const root = $('#modal-root');
  setHTML(root, html`<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true">${content}</div></div>`);
  root.querySelector('.modal button, .modal a, .modal input')?.focus();
}
export const closeModal = () => setHTML($('#modal-root'), '');

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied!', 'ok'); }
  catch { prompt('Copy this:', text); }
}

export function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

export const ICONS = {
  discord: raw('<svg viewBox="0 0 127.14 96.36" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/></svg>'),
  crown: raw('<svg viewBox="0 0 24 24" width="14" height="14" aria-label="Leader"><path fill="currentColor" d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5L3 7z"/></svg>'),
};
