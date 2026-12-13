const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { webcrypto } = require('node:crypto');

const bundle = readFileSync('dist/pathfinder-session/main.js', 'utf8');

function loadPlugin(api = {}) {
  const obsidian = {
    Plugin: class {}, Modal: class {}, MarkdownRenderChild: class {},
    MarkdownView: class {}, moment: { locale: () => 'en' }, ...api,
  };
  const module = {};
  runInNewContext(bundle, {
    module, crypto: webcrypto, URL, URLSearchParams, setTimeout, clearTimeout,
    require(name) {
      assert.equal(name, 'obsidian');
      return obsidian;
    },
  });
  const plugin = new module.exports();
  plugin.addCommand = command => { plugin.command = command; };
  plugin.registerMarkdownCodeBlockProcessor = language => { plugin.language = language; };
  plugin.onload();
  return plugin;
}

test('language selection supports older hosts and regional locales', () => {
  assert.equal(loadPlugin().command.name, 'Insert encounter table');
  assert.equal(loadPlugin({ getLanguage: () => 'pl-PL' }).command.name, 'Wstaw tabelę potyczki');
  assert.equal(loadPlugin({ moment: { locale: () => 'pl' } }).command.name,
    loadPlugin({ getLanguage: () => 'pl' }).command.name);
});

for (const source of [true, false]) {
  test('insert and edit an encounter via ' + (source ? 'Editor' : 'Vault.process'), async () => {
    class MarkdownView {}
    const plugin = loadPlugin({ MarkdownView });
    const file = { path: 'example.md' };
    let text = '';
    const editor = {
      getCursor: () => ({ line: 0 }), getLine: () => '', getValue: () => text,
      posToOffset: pos => pos.ch, offsetToPos: ch => ({ ch }), setCursor() {},
      replaceRange(value, from, to = from) {
        text = text.slice(0, from.ch) + value + text.slice(to.ch);
      },
    };
    plugin.command.editorCallback(editor);
    const block = text;
    const id = JSON.parse(block.split('```')[1].slice(plugin.language.length)).id;
    const view = Object.assign(new MarkdownView(), {
      editor, file, getMode: () => 'source', containerEl: { contains: () => true },
    });
    plugin.app = {
      vault: {
        getAbstractFileByPath: () => file,
        process(target, change) {
          assert.equal(source, false);
          assert.equal(target, file);
          text = change(text);
        },
      },
      workspace: { getLeavesOfType: () => source ? [{ view }] : [] },
    };
    text = 'before\n' + block + 'after';
    await plugin.updateEncounter(file, id, null, data => { data.id = 'updated'; });
    assert.equal(text, 'before\n' + block.replace(id, 'updated') + 'after');
    text = block + block;
    await assert.rejects(plugin.updateEncounter(file, id, null, () => {}), /share an ID/);
    assert.equal(text, block + block);
  });
}

test('AoN import rejects unrelated hosts and strips unexpected parameters', async () => {
  const requests = [];
  const module = {};
  runInNewContext(readFileSync('src/aon.js', 'utf8'), {
    module, URL, URLSearchParams, setTimeout, clearTimeout,
    require(name) {
      if (name === './i18n') return { t: key => key };
      return { requestUrl({ url }) { requests.push(url); return { status: 404 }; } };
    },
  });
  const { importEnemy } = module.exports;
  await assert.rejects(importEnemy('https://example.org/NPCs.aspx?ID=1'), /invalidCreatureUrl/);
  await assert.rejects(importEnemy('https://2e.aonprd.com/NPCs.aspx?ID=1&id=2'), /invalidCreatureUrl/);
  await assert.rejects(importEnemy('https://2e.aonprd.com/NPCs.aspx?ID=1&note=private&Elite=1'), /httpError/);
  assert.deepEqual(requests, ['https://2e.aonprd.com/NPCs.aspx?ID=1&Elite=1']);
});
