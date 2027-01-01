import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { TOOLS } from '../js/config.js';
import en from '../js/lang/en.js';
import nl from '../js/lang/nl.js';
import { LEVELS } from '../js/levels.js';

const values = (text) => [...text.matchAll(/\{\w+\}/g)].map(String).sort().join();
/** Every key with the {values} its text needs. Lists of jokes may differ in length. */
const shape = (texts, path = '') =>
  Object.entries(texts).flatMap(([key, v]) => {
    if (typeof v === 'string') return `${path}${key} ${values(v)}`;
    return Array.isArray(v) ? `${path}${key}[]` : shape(v, `${path}${key}.`);
  });

test('Dutch has the same texts as English', () => {
  assert.deepEqual(shape(nl).sort(), shape(en).sort());
});
for (const [name, texts] of Object.entries({ en, nl }))
  test(`${name} names every level and explains every tool`, () => {
    assert.equal(texts.levels.length, LEVELS.length);
    assert.equal(texts.lessons.length, 8);
    assert.deepEqual(Object.keys(texts.tools).sort(), TOOLS.map(({ id }) => id).sort());
  });

test('every text that the code and the page ask for exists', () => {
  const files = ['index.html', 'js/ui.js', 'js/game/flow.js', 'js/game/controls.js'];
  for (const file of files) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    for (const [, key] of source.matchAll(/(?:\bt\(|data-t[\w-]*=)["']([\w.]+)["']/g))
      assert.ok(
        key.split('.').reduce((o, k) => o?.[k], en),
        `${file} asks for ${key}`,
      );
  }
});
