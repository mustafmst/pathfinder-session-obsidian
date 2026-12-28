const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { webcrypto } = require('node:crypto');

const bundle = readFileSync('dist/pathfinder-session/main.js', 'utf8');

function loadPlugin(api = {}) {
  const obsidian = {
    Plugin: class {}, Modal: class {}, MarkdownRenderChild: class {},
    ItemView: class { constructor(leaf) { this.app = leaf.app; this.contentEl = new Element(); } },
    Notice: class {},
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
  plugin.commands = {};
  plugin.addCommand = command => { plugin.commands[command.id] = plugin.command = command; };
  plugin.app = {
    vault: { on() {} },
    workspace: { on() {}, onLayoutReady(fn) { plugin.ready = fn; } },
  };
  plugin.registerEvent = () => {};
  plugin.registerView = (_, factory) => { plugin.createPad = factory; };
  plugin.registerMarkdownCodeBlockProcessor = (language, render) => { plugin.language = language; plugin.render = render; };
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

class Element {
  children = [];
  createEl(tag, props) {
    const el = Object.assign(new Element(), { tag }, props);
    this.children.push(el);
    return el;
  }
  createDiv(props) { return this.createEl('div', props); }
  empty() { this.children = []; this.text = ''; }
  setText(text) { this.empty(); this.text = text; }
  focus() { this.focused = true; }
}

for (const source of [true, false]) {
  test('scratchpad pins, records combat and reads Markdown via ' + (source ? 'editor' : 'vault'), async () => {
    class MarkdownView {}
    class TFile {}
    class MarkdownRenderChild {
      constructor(el) { this.containerEl = el; }
      registerEvent() {}
    }
    const tooltips = new WeakMap();
    const plugin = loadPlugin({
      MarkdownView, MarkdownRenderChild, TFile, getLanguage: () => 'pl',
      setTooltip(element, rule) { tooltips.set(element, rule); },
    });
    const { workspace, vault } = plugin.app;
    const file = Object.assign(new TFile(), { path: 'session.md', extension: 'md' });
    const block = data => '```pf2-encounter\n' + JSON.stringify({ version: 1, ...data }) + '\n```\n';
    const players = block({ id: 'p', kind: 'players', players: [
      { id: 'a', name: 'Ada', initiative: 15, player: '', statuses: [], persistentDamage: [] },
      { id: 'b', name: 'Ben', initiative: 10, player: '',
        statuses: [{ name: 'Frightened', value: '2' }, { name: 'Prone', value: '' }],
        persistentDamage: [{ type: 'fire', value: '1d6' }, { type: 'bleed', value: '3' }] },
    ] });
    const tracker = block({ id: 't', kind: 'tracker', active: null, round: 1 });
    const prefix = players + 'Między tabelami\n' + block({ id: 'e', enemies: [] }) + tracker
      + '```md\n## Notatki\n```\n## Notatki\n';
    let text = prefix + '## Dalej\nTreść';
    const editor = {
      getValue: () => text, offsetToPos: n => n,
      replaceRange(value, from, to) { text = text.slice(0, from) + value + text.slice(to); },
    };
    const view = Object.assign(new MarkdownView(), { editor, file, getMode: () => 'source',
      containerEl: { contains: () => true } });
    const leaf = { app: plugin.app };
    const pad = leaf.view = plugin.createPad(leaf);
    let saved;
    plugin.saveData = data => { saved = data; };
    plugin.loadData = () => saved;
    workspace.getActiveFile = () => file;
    workspace.getLeavesOfType = type => type === 'markdown' ? (source ? [{ view }] : []) : [leaf];
    workspace.revealLeaf = () => {};
    vault.getAbstractFileByPath = path => path === file.path ? file : null;
    vault.read = () => text;
    vault.process = (target, fn) => {
      assert.equal(source, false);
      assert.equal(target, file);
      text = fn(text);
    };
    await pad.onOpen();
    await plugin.commands['start-session'].checkCallback(false);
    workspace.getActiveFile = () => ({ path: 'other.md' });
    assert.equal(saved.session, file.path);
    pad.type.value = 'decision';
    pad.input.value = '[[Karim]]\ndrugi wiersz';
    await pad.submit();
    assert.ok(text.startsWith(prefix + '- '));
    assert.match(text, /`\d\d:\d\d` \*\*Decyzja\*\* — \[\[Karim\]\]\n  drugi wiersz\n\n## Dalej\nTreść$/);
    assert.equal(pad.type.value, 'event');
    assert.equal(pad.input.value, '');
    let turns;
    plugin.render(tracker.split('\n')[1], new Element(), {
      sourcePath: file.path, addChild(child) { turns = child; },
    });
    turns.onload();
    await turns.refresh();
    assert.equal(turns.combatButton.text, 'Rozpocznij walkę');
    await turns.combatButton.onclick();
    await turns.refresh();
    assert.equal(turns.combatButton.text, 'Zakończ walkę');
    for (let i = 0; i < 5; i++) await turns.buttons[1].onclick();
    await pad.refresh();
    await turns.refresh();
    assert.equal(turns.title.text + turns.title.children.map(el => el.text).join(''), 'Runda 3 · Ben · Status: Frightened 2, Prone · Obrażenia trwałe: 1d6 fire, 3 bleed');
    const links = turns.title.children.filter(el => el.tag === 'a');
    assert.deepEqual(links.map(el => el.attr.href), [76, 88, 86, 86].map(id =>
      'https://2e.aonprd.com/Conditions.aspx?ID=' + id));
    assert.ok(links.every(el => el.attr.target === '_blank'));
    const tips = links.map(el => tooltips.get(el));
    assert.equal(tips.length, 4);
    assert.match(tips[0], /−2.*na końcu swojej tury/);
    assert.match(tips[1], /Crawl i Stand/);
    assert.match(tips[2], /1d6 fire.*ST 15/);
    assert.match(tips[3], /3 bleed.*ST 15/);
    await turns.buttons[0].onclick();
    await turns.refresh();
    assert.equal(turns.title.text, 'Runda 3 · Ada');
    assert.equal(turns.title.children.length, 0);
    await turns.buttons[1].onclick();
    await pad.refresh();
    assert.equal(pad.context.text, '⚔️ R3 · Ben');
    for (let i = 1; i <= 6; i++) {
      pad.input.value = 'test ' + i;
      await pad.submit();
    }
    assert.match(text, /⚔️ `R3 · Ben` — test 5\n- /);
    text = text.replace('test 6', 'zmiana');
    plugin.session = undefined;
    await plugin.ready();
    await pad.refresh();
    assert.equal(plugin.session, file);
    assert.equal(pad.history.children.length, 5);
    assert.equal(pad.history.children[0].children[1].text, 'zmiana');
    await turns.combatButton.onclick();
    await pad.refresh();
    assert.equal(pad.context.text, '');
    text = '# Sesja\r\n';
    pad.input.value = 'po walce';
    await pad.submit();
    assert.match(text, /^# Sesja\r\n\r\n## Notatki\r\n\r\n- `[0-9:]+` \*\*Wydarzenie\*\* — po walce\r\n$/);
    text += '\n## Notes\n';
    pad.input.value = 'draft';
    await pad.submit();
    assert.equal(pad.input.value, 'draft');
    plugin.commands['end-session'].checkCallback(false);
    assert.equal(saved.session, null);
    assert.equal(pad.add.disabled, true);
  });
}

test('every standard condition has a rule in both languages', () => {
  const module = {};
  runInNewContext(readFileSync('src/statuses.js', 'utf8'), {
    module, require: () => ({ Modal: class {} }),
  });
  const { conditionUrl } = module.exports;
  assert.equal(conditionUrl('Custom'), null);
  assert.equal(conditionUrl('Off-Guard'), 'https://2e.aonprd.com/Conditions.aspx?ID=58');
  assert.match(conditionUrl('Cursebound'), /Classes.aspx\?ID=61#/);
  for (const language of Object.values(require('../src/messages'))) {
    for (const name of [...module.exports.CONDITIONS, 'StunnedDuration', 'Persistent Damage']) {
      assert.ok(language['rule' + name], name);
    }
  }
});
