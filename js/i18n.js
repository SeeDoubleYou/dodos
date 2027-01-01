import en from './lang/en.js';
import nl from './lang/nl.js';
import { $, store } from './utils.js';

/** To add a language: copy lang/en.js, translate it, and list it here. */
const LANGUAGES = { en: { name: 'English', texts: en }, nl: { name: 'Nederlands', texts: nl } };

/** The player's own choice, else the first browser language the dodos speak, else English. */
function preferred() {
  const wanted = [store.get('language'), ...(navigator.languages ?? [navigator.language])];
  return wanted.map((l) => l?.slice(0, 2).toLowerCase()).find((l) => l in LANGUAGES) ?? 'en';
}
let language = preferred();

const find = (texts, key) => key.split('.').reduce((o, k) => o?.[k], texts);

/** Text by key, such as 'hud.saved'. `values` replace the {names} in it. */
export function t(key, values = {}) {
  const text = find(LANGUAGES[language].texts, key) ?? find(en, key);
  return typeof text === 'string' ? text.replace(/\{(\w+)\}/g, (_, k) => values[k]) : text;
}

/** Fill in the page: data-t is the text, data-t-<attribute> an attribute. */
function translatePage() {
  document.documentElement.lang = language;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const name of ['title', 'aria-label', 'placeholder'])
    for (const e of document.querySelectorAll(`[data-t-${name}]`))
      e.setAttribute(name, t(e.getAttribute(`data-t-${name}`)));
  for (const b of $('languages').children) b.setAttribute('aria-pressed', b.lang === language);
}

const listeners = [];
/** Call `f` after the player picks another language. */
export const onLanguage = (f) => listeners.push(f);

$('languages').replaceChildren(
  ...Object.entries(LANGUAGES).map(([id, { name }]) => {
    const b = document.createElement('button');
    b.lang = id;
    b.textContent = name;
    b.addEventListener('click', () => {
      language = id;
      store.set('language', id);
      translatePage();
      for (const f of listeners) f();
    });
    return b;
  }),
);
translatePage();
