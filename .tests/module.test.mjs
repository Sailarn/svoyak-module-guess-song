// The module's own checks, with nothing to install: `node --test .tests/`. The folder starts
// with a dot, so the game leaves it out when it bundles the module. The game's manifest check
// still has the last word, in the pack editor's «Тест модуля» and in the game's own e2e.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const LANGUAGES = ['uk', 'ru', 'en'];
const folder = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('module.json', folder), 'utf8'));
const play = readFileSync(new URL('play.js', folder), 'utf8');

/** Every object in the manifest that holds the three languages: a name, a title, a hint. */
function localised(node, path = '', found = []) {
  if (!node || typeof node !== 'object') return found;
  if (LANGUAGES.some((language) => language in node)) found.push([path, node]);
  for (const [key, value] of Object.entries(node)) localised(value, `${path}.${key}`, found);
  return found;
}

/** play.js run as far as its first line that needs the game, to read its top-level tables. */
function topLevel(name) {
  const context = vm.createContext({
    document: { getElementById: () => ({}) },
    svoyak: { ready: () => new Promise(() => {}) },
  });
  vm.runInContext(play, context);
  return vm.runInContext(`typeof ${name} === 'undefined' ? undefined : ${name}`, context);
}

test('the manifest names itself, its version and the module api', () => {
  assert.match(manifest.id, /^[a-z0-9-]+$/);
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.equal(manifest.api, 1);
});

test('every text in the manifest is in Ukrainian, Russian and English', () => {
  const texts = localised(manifest);
  assert.ok(texts.length > 0);
  for (const [path, text] of texts) {
    for (const language of LANGUAGES) {
      assert.equal(typeof text[language], 'string', `${path}.${language} is missing`);
      assert.notEqual(text[language].trim(), '', `${path}.${language} is empty`);
    }
  }
});

test('every asset the manifest lists is in the folder', () => {
  for (const asset of manifest.assets ?? []) {
    assert.ok(existsSync(new URL(asset.file, folder)), `${asset.file} is missing`);
  }
});

test('the example fills every required field of the content', () => {
  if (manifest.example === undefined) return;
  for (const field of manifest.content?.required ?? []) {
    assert.ok(field in manifest.example, `the example has no ${field}`);
  }
});

test('play.js runs, and its own texts have the same keys in every language', () => {
  const text = topLevel('TEXT');
  if (text === undefined) return;
  const keys = (language) => Object.keys(text[language] ?? {}).sort();
  for (const language of LANGUAGES) assert.deepEqual(keys(language), keys('en'), language);
});
