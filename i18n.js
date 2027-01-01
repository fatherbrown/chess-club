// Languages. The app is written in Hebrew; in English, every piece of text is swapped for its
// translation at the moment it reaches the screen. So the rest of the code stays as it is, and
// a text with no translation yet simply stays in Hebrew.
import EN from './en.js';

const KEY = 'chess-club-lang';
const HEBREW = /[\u0590-\u05FF]/;

function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
// First visit: Hebrew for a phone set to Hebrew, English for everyone else.
export const lang = saved() || (/^(he|iw)/i.test(navigator.language || '') ? 'he' : 'en');
export function setLang(next) {
  try { localStorage.setItem(KEY, next); } catch (e) { /* private mode: the choice lasts for this visit only */ }
  location.reload();
}

const keys = Object.keys(EN).sort((a, b) => b.length - a.length);   // longest first, so a sentence wins over a word inside it

export function translate(text) {
  if (lang !== 'en' || !text || !HEBREW.test(text)) return text;
  const core = text.trim();
  if (core in EN) return text.replace(core, EN[core]);
  let out = text;                       // a text built from parts: a known phrase around a name or a number
  for (const k of keys) {
    if (out.includes(k)) {
      out = out.split(k).join(EN[k]);
      if (!HEBREW.test(out)) break;
    }
  }
  return out;
}

const ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];
function sweep(node) {
  if (node.nodeType === 3) {
    const next = translate(node.nodeValue);
    if (next !== node.nodeValue) node.nodeValue = next;
    return;
  }
  if (node.nodeType !== 1 || node.tagName === 'SCRIPT' || node.tagName === 'STYLE') return;
  for (const a of ATTRS) {
    const v = node.getAttribute(a);
    if (v && HEBREW.test(v)) node.setAttribute(a, translate(v));
  }
  if (node.tagName === 'INPUT' && node.type === 'text' && HEBREW.test(node.value)) node.value = translate(node.value);
  for (const child of node.childNodes) sweep(child);
}

if (lang === 'en') {
  const root = document.documentElement;
  root.lang = 'en';
  root.dir = 'ltr';
  document.title = translate(document.title);
  sweep(document.body);
  // Everything the app draws later passes through here before the screen is painted.
  new MutationObserver((changes) => {
    for (const c of changes) {
      if (c.type === 'characterData') sweep(c.target);
      else for (const n of c.addedNodes) sweep(n);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
