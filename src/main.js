const { registerScratchpad } = require('./scratchpad');
const { t } = require('./i18n');
const { Plugin, MarkdownRenderChild, MarkdownView, Modal, Notice, TFile } = require('obsidian');
const { importEnemy } = require('./aon');
const creatures = require('./creatures');
const { StatusModal, formatStatuses } = require('./statuses');
const { PersistentDamageModal, formatPersistentDamage } = require('./persistent-damage');
const { Tracker } = require('./tracker');
const { LANGUAGE, newId, createEncounter, createEnemy, readEncounter, locateEncounter, serialize } = require('./encounter');

class EnemyModal extends Modal {
  constructor(app, addEnemy) {
    super(app);
    this.addEnemy = addEnemy;
  }

  onOpen() {
    this.opened = true;
    this.titleEl.setText(t('addEnemy'));
    const form = this.contentEl.createEl('form', { cls: 'pf2-import' });
    const label = form.createEl('label', { text: t('enemySearchLabel') });
    const input = label.createEl('input', { type: 'text', placeholder: t('enemySearchExample'), attr: { autocomplete: 'off' } });
    input.required = true;
    const results = form.createDiv({ cls: 'pf2-results' });
    const errorEl = form.createDiv({ attr: { role: 'alert' } });
    let selectedUrl = '';
    input.oninput = () => {
      selectedUrl = '';
      results.empty();
      errorEl.empty();
      const query = input.value.trim().toLowerCase();
      if (!query || query.startsWith('https://')) return;
      const words = query.split(/\s+/);
      const matches = creatures.filter(([name]) => words.every(word => name.toLowerCase().includes(word)));
      const rank = ([name]) => name.toLowerCase() === query ? 0 : name.toLowerCase().startsWith(query) ? 1 : 2;
      matches.sort((a, b) => rank(a) - rank(b));
      if (!matches.length) results.setText(t('noSearchResults'));
      for (const [name, level, path, legacy] of matches.slice(0, 30)) {
        const description = [name, t('levelPrefix') + (level ?? '?'), path.startsWith('/NPCs') ? 'NPC' : t('monsterCategory')];
        if (legacy) description.push(t('legacyEdition'));
        const option = results.createEl('button', { text: description.join(' · '), attr: { type: 'button' } });
        option.onclick = (event) => {
          event.preventDefault();
          selectedUrl = 'https://2e.aonprd.com' + path + (legacy ? '&NoRedirect=1' : '');
          input.value = option.textContent;
          results.empty();
          submit.focus();
        };
      }
      if (matches.length > 30) results.createEl('small', { text: t('searchLimit', { count: matches.length }) });
    };
    const actions = form.createDiv({ cls: 'modal-button-container' });
    const cancel = actions.createEl('button', { type: 'button', text: t('cancel') });
    cancel.onclick = () => this.close();
    const submit = actions.createEl('button', { type: 'submit', cls: 'mod-cta', text: t('add') });
    let busy = false;
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (busy) return;
      if (!selectedUrl && !/^https:\/\//i.test(input.value.trim())) {
        results.querySelector('button')?.focus();
        errorEl.setText(t('selectEnemyFirst'));
        return;
      }
      busy = true;
      submit.disabled = true;
      input.readOnly = true;
      submit.setText(t('downloading'));
      errorEl.empty();
      try {
        const stats = await importEnemy(selectedUrl || input.value.trim());
        if (!this.opened) return;
        const enemy = createEnemy(stats);
        await this.addEnemy(enemy);
        if (enemy.initiative === null) new Notice(t('missingPerception'));
        if (this.opened) this.close();
      } catch (error) {
        if (this.opened) {
          errorEl.setText(error.message || t('addEnemyFailed'));
          input.focus();
        }
      } finally {
        busy = false;
        input.readOnly = false;
        submit.disabled = false;
        submit.setText(t('add'));
      }
    };
    input.focus();
  }

  onClose() {
    this.opened = false;
    this.contentEl.empty();
  }
}

class HpAdjustmentModal extends Modal {
  constructor(app, label, adjust) {
    super(app);
    this.label = label;
    this.adjust = adjust;
  }

  onOpen() {
    this.opened = true;
    this.titleEl.setText(t('adjustHpTitle') + this.label);
    const form = this.contentEl.createEl('form', { cls: 'pf2-import pf2-hp-adjustment' });
    form.createEl('p', { text: t('hpChangeHelp') });
    const label = form.createEl('label', { text: t('hpChange') });
    const input = label.createEl('input', { type: 'text', placeholder: t('hpChangeExample'), autocomplete: 'off' });
    input.required = true;
    const errorEl = form.createDiv({ cls: 'pf2-adjust-error', attr: { role: 'alert', 'aria-live': 'polite' } });
    const actions = form.createDiv({ cls: 'modal-button-container' });
    const cancel = actions.createEl('button', { type: 'button', text: t('cancel') });
    cancel.onclick = () => this.close();
    const submit = actions.createEl('button', { type: 'submit', cls: 'mod-cta', text: t('apply') });
    let busy = false;
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (busy) return;
      const source = input.value.trim();
      if (!/^[+-]?\d+$/.test(source)) {
        errorEl.setText(t('invalidHpChange'));
        input.focus();
        return;
      }
      const delta = Number(source);
      if (!Number.isSafeInteger(delta)) {
        errorEl.setText(t('hpChangeTooLarge'));
        input.focus();
        return;
      }
      busy = true;
      submit.disabled = true;
      input.readOnly = true;
      submit.setText(t('saving'));
      errorEl.empty();
      try {
        await this.adjust(delta);
        if (this.opened) this.close();
      } catch (error) {
        if (this.opened) {
          errorEl.setText(error.message || t('hpChangeFailed'));
          input.focus();
        }
      } finally {
        busy = false;
        input.readOnly = false;
        submit.disabled = false;
        submit.setText(t('apply'));
      }
    };
    input.focus();
  }

  onClose() {
    this.opened = false;
    this.contentEl.empty();
  }
}

class PlayerModal extends Modal {
  constructor(app, save) {
    super(app);
    this.save = save;
  }

  onOpen() {
    this.titleEl.setText(t('addPlayer'));
    const form = this.contentEl.createEl('form', { cls: 'pf2-import' });
    const field = (key, type) => form.createEl('label', { text: t(key) }).createEl('input', { type });
    const name = field('characterName', 'text');
    const player = field('playerName', 'text');
    const initiative = field('initiative', 'number');
    const perception = field('perception', 'number');
    name.required = true;
    const add = form.createEl('button', { text: t('add'), cls: 'mod-cta', attr: { type: 'submit' } });
    form.onsubmit = async event => {
      event.preventDefault();
      if (add.disabled) return;
      if (!name.value.trim()) { name.focus(); return; }
      add.disabled = true;
      try {
        await this.save({
          id: newId(), name: name.value.trim(), player: player.value.trim(),
          perception: perception.value === '' ? null : perception.valueAsNumber,
          initiative: initiative.value === '' ? null : initiative.valueAsNumber,
          statuses: [], persistentDamage: [],
        });
        this.close();
      } catch (error) { new Notice(error.message); add.disabled = false; }
    };
    name.focus();
  }
}

class EncounterTable extends MarkdownRenderChild {
  constructor(plugin, el, file, data) {
    super(el);
    this.plugin = plugin;
    this.file = file;
    this.data = data;
    this.players = data.kind === 'players';
    this.collection = this.players ? 'players' : 'enemies';
    this.rows = new Map();
  }

  onload() {
    this.plugin.tables.add(this);
    const panel = this.containerEl.createDiv({ cls: 'pf2-encounter' });
    const scroll = panel.createDiv({ cls: 'pf2-scroll' });
    const table = scroll.createEl('table', { attr: { 'aria-label': t(this.players ? 'playersTable' : 'encounterTable') } });
    const head = table.createEl('thead').createEl('tr');
    const headers = this.players
      ? [t('characterName'), t('playerName'), t('initiative'), t('perception'), t('statusColumn'), t('damageColumn'), t('controls')]
      : [t('enemyName'), t('tokenLabel'), t('initiative'), 'AC', 'HP', t('statusColumn'), t('damageColumn'), t('controls')];
    for (const text of headers) head.createEl('th', { text, attr: { scope: 'col' } });
    this.body = table.createEl('tbody');
    this.empty = panel.createEl('p', { text: t(this.players ? 'emptyPlayers' : 'emptyEncounter') });
    const add = panel.createEl('button', { text: t(this.players ? 'addPlayer' : 'addEnemy'), cls: 'mod-cta', type: 'button' });
    const AddModal = this.players ? PlayerModal : EnemyModal;
    add.onclick = () => new AddModal(this.plugin.app, (enemy) =>
      this.update((data) => data[this.collection].push(enemy))).open();
    if (!this.players) {
      this.panel = panel;
      this.toggle = panel.createEl('button', { type: 'button', cls: 'pf2-toggle' });
      this.toggle.onclick = async () => {
        const enabled = this.data.enabled === false;
        this.toggle.disabled = true;
        try {
          await this.update(data => { data.enabled = enabled; });
        } catch (error) {
          new Notice(error.message);
        } finally {
          this.toggle.disabled = false;
        }
      };
    }
    this.sync(this.data);
  }

  onunload() {
    this.plugin.tables.delete(this);
  }

  update(mutate) {
    return this.plugin.updateEncounter(this.file, this.data.id, this.containerEl, mutate);
  }

  createRow(enemy) {
    const tr = this.body.createEl('tr');
    const nameCell = tr.createEl('td');
    const link = this.players ? null : nameCell.createEl('a', { cls: 'external-link', attr: { target: '_blank', rel: 'noopener noreferrer' } });
    const cells = this.players
      ? { name: nameCell, player: tr.createEl('td'), initiative: tr.createEl('td'), perception: tr.createEl('td') }
      : { token: tr.createEl('td'), initiative: tr.createEl('td') };
    const ac = this.players ? null : tr.createEl('td', { cls: 'pf2-ac' });
    if (!this.players) cells.hp = tr.createEl('td');
    const labels = { name: 'characterName', player: 'playerName', token: 'tokenLabel', initiative: 'initiative', perception: 'perception', hp: 'currentHp' };
    const inputs = {};
    let hpLimit;
    for (const [key, cell] of Object.entries(cells)) {
      const label = t(labels[key]);
      const number = key === 'hp' || key === 'initiative' || key === 'perception';
      const input = cell.createEl('input', { type: number ? 'number' : 'text', cls: 'pf2-' + key });
      input.ariaLabel = label + ' — ' + enemy.name;
      if (number) input.step = '1';
      if (key === 'hp') {
        input.min = '0';
        input.required = true;
        hpLimit = cell.createSpan();
        const adjust = cell.createEl('button', { cls: 'pf2-hp-adjust', text: '±', type: 'button' });
        adjust.title = t('adjustHpHint');
        adjust.setAttribute('aria-label', t('adjustHpTitle') + enemy.name);
        adjust.onclick = () => new HpAdjustmentModal(this.plugin.app, link?.textContent || inputs.name?.value || enemy.name, (delta) =>
          this.update((data) => {
            const target = data[this.collection].find((entry) => entry.id === enemy.id);
            if (!target) throw new Error(t(this.players ? 'playerMissing' : 'enemyMissing'));
            target.hp = Math.max(0, Math.min(target.maxHp, target.hp + delta));
          })).open();
      }
      let original;
      const current = () => this.data[this.collection].find((entry) => entry.id === enemy.id);
      input.onfocus = () => { original = current()?.[key]; };
      input.onkeydown = (event) => {
        if (event.key === 'Enter') { event.preventDefault(); input.blur(); }
        if (event.key === 'Escape') { input.value = String(current()?.[key] ?? ''); input.blur(); }
      };
      input.onchange = async () => {
        if (!input.reportValidity() || (number && input.value !== '' && !Number.isSafeInteger(input.valueAsNumber))) {
          new Notice(t('invalidField', { field: label }));
          input.value = String(current()?.[key] ?? '');
          return;
        }
        const value = number ? (input.value === '' ? null : input.valueAsNumber) : input.value.trim();
        const expected = original;
        try {
          await this.update((data) => {
            const target = data[this.collection].find((entry) => entry.id === enemy.id);
            if (!target) throw new Error(t(this.players ? 'playerMissing' : 'enemyRemoved'));
            if (target[key] !== expected && target[key] !== value) throw new Error(t('fieldConflict'));
            target[key] = value;
          });
          original = value;
        } catch (error) {
          input.value = String(current()?.[key] ?? '');
          new Notice(error.message);
        }
      };
      inputs[key] = input;
    }
    const statuses = tr.createEl('td').createEl('button', { type: 'button', cls: 'pf2-statuses' });
    statuses.onclick = () => {
      const current = this.data[this.collection].find((entry) => entry.id === enemy.id);
      if (!current) return;
      const original = JSON.stringify(current.statuses);
      new StatusModal(this.plugin.app, link?.textContent || inputs.name?.value || enemy.name, current.statuses, (entries) =>
        this.update((data) => {
          const target = data[this.collection].find((entry) => entry.id === enemy.id);
          if (!target) throw new Error(t(this.players ? 'playerMissing' : 'enemyMissing'));
          if (JSON.stringify(target.statuses) !== original) throw new Error(t('statusConflict'));
          target.statuses = entries;
        })).open();
    };
    const damage = tr.createEl('td').createEl('button', { type: 'button', cls: 'pf2-statuses' });
    damage.onclick = () => {
      const current = this.data[this.collection].find((entry) => entry.id === enemy.id);
      if (!current) return;
      const original = JSON.stringify(current.persistentDamage);
      new PersistentDamageModal(this.plugin.app, link?.textContent || inputs.name?.value || enemy.name, current.persistentDamage, (entries) =>
        this.update((data) => {
          const target = data[this.collection].find((entry) => entry.id === enemy.id);
          if (!target) throw new Error(t(this.players ? 'playerMissing' : 'enemyMissing'));
          if (JSON.stringify(target.persistentDamage) !== original) throw new Error(t('damageConflict'));
          target.persistentDamage = entries;
        })).open();
    };
    const actions = tr.createEl('td').createDiv({ cls: 'pf2-row-actions' });
    let toggleEnemy;
    if (!this.players) {
      toggleEnemy = actions.createEl('button', { type: 'button' });
      toggleEnemy.onclick = async () => {
        const enabled = tr.classList.contains('pf2-inactive-enemy');
        toggleEnemy.disabled = true;
        try {
          await this.update(data => {
            const target = data.enemies.find(entry => entry.id === enemy.id);
            if (!target) throw new Error(t('enemyRemoved'));
            target.enabled = enabled;
          });
        } catch (error) {
          new Notice(error.message);
        } finally {
          toggleEnemy.disabled = false;
        }
      };
      const copy = actions.createEl('button', { text: t('copyEnemy'), type: 'button' });
      copy.onclick = async () => {
        try {
          await this.update((data) => {
            const target = data[this.collection].find((entry) => entry.id === enemy.id);
            if (!target) throw new Error(t(this.players ? 'playerMissing' : 'enemyRemoved'));
            data[this.collection].push(createEnemy(target));
          });
        } catch (error) { new Notice(error.message); }
      };
    }
    const remove = actions.createEl('button', { cls: 'mod-warning', text: t('remove'), type: 'button', attr: { 'aria-label': t(this.players ? 'removePlayerLabel' : 'removeEnemyLabel') + enemy.name } });
    remove.onclick = () => {
      const current = this.data[this.collection].find((entry) => entry.id === enemy.id);
      if (!current) return;
      const name = link?.textContent || current.name;
      const label = current.token ? name + ' — ' + current.token : name;
      const modal = new Modal(this.plugin.app);
      modal.titleEl.setText(t(this.players ? 'removePlayerTitle' : 'confirmRemovalTitle'));
      modal.contentEl.createEl('p', { text: t(this.players ? 'confirmPlayerRemoval' : 'confirmRemoval', { enemy: label }) });
      const buttons = modal.contentEl.createDiv({ cls: 'modal-button-container' });
      const cancel = buttons.createEl('button', { text: t('cancel'), type: 'button' });
      const confirm = buttons.createEl('button', { cls: 'mod-warning', text: t('remove'), type: 'button' });
      cancel.onclick = () => modal.close();
      confirm.onclick = async () => {
        confirm.disabled = true;
        try {
          await this.update((data) => { data[this.collection] = data[this.collection].filter((entry) => entry.id !== enemy.id); });
          modal.close();
        } catch (error) {
          new Notice(error.message);
          confirm.disabled = false;
        }
      };
      modal.open();
      cancel.focus();
    };
    return { tr, link, ac, toggleEnemy, inputs, hpLimit, statuses, damage, adjust: tr.querySelector('.pf2-hp-adjust') };
  }

  sync(data) {
    this.data = data;
    if (this.toggle) {
      const inactive = data.enabled === false;
      this.panel.classList.toggle('pf2-inactive', inactive);
      this.toggle.setText(t(inactive ? 'activateEncounter' : 'deactivateEncounter'));
    }
    this.empty.hidden = data[this.collection].length !== 0;
    const ids = new Set(data[this.collection].map((enemy) => enemy.id));
    for (const [id, row] of this.rows) {
      if (!ids.has(id)) { row.tr.remove(); this.rows.delete(id); }
    }
    const names = new Map();
    const ordered = data[this.collection].map((enemy) => {
      const nth = (names.get(enemy.name) || 0) + 1;
      names.set(enemy.name, nth);
      return { enemy, label: nth === 1 ? enemy.name : enemy.name + ' (' + nth + ')' };
    });
    ordered.sort((a, b) => (b.enemy.initiative ?? -Infinity) - (a.enemy.initiative ?? -Infinity));
    for (let i = 0; i < ordered.length; i++) {
      const { enemy, label } = ordered[i];
      const row = this.rows.get(enemy.id) || this.createRow(enemy);
      this.rows.set(enemy.id, row);
      if (!this.players) {
        const inactive = enemy.enabled === false;
        row.tr.classList.toggle('pf2-inactive-enemy', inactive);
        const action = t(inactive ? 'activateEnemy' : 'deactivateEnemy');
        row.toggleEnemy.setText(action);
        row.toggleEnemy.setAttribute('aria-label', action + ' — ' + label);
        row.link.setText(label);
        row.adjust.setAttribute('aria-label', t('adjustHpTitle') + label);
        row.link.href = enemy.url;
        row.ac.setText(String(enemy.ac));
        row.inputs.hp.max = String(enemy.maxHp);
        row.hpLimit.setText(' / ' + enemy.maxHp);
      }
      const statusText = formatStatuses(enemy.statuses);
      row.statuses.setText(statusText || t('setConditions'));
      row.statuses.setAttribute('aria-label', t('editConditions') + label + (statusText ? ' — ' + statusText : ''));
      const damageText = formatPersistentDamage(enemy.persistentDamage);
      row.damage.setText(damageText || t('setDamage'));
      row.damage.setAttribute('aria-label', t('editDamage') + label + (damageText ? ' — ' + damageText : ''));
      for (const [key, input] of Object.entries(row.inputs)) {
        if (input.ownerDocument.activeElement !== input) input.value = String(enemy[key] ?? '');
      }
      if (this.body.children[i] !== row.tr) this.body.insertBefore(row.tr, this.body.children[i] || null);
    }
  }
}

module.exports = class PathfinderSession extends Plugin {
  onload() {
    this.tables = new Set();
    registerScratchpad(this);
    const registerBlock = (id, name, create) => this.addCommand({
      id, name: t(name),
      editorCallback: (editor) => {
        const line = editor.getCursor().line;
        const text = editor.getLine(line);
        const at = { line, ch: text.length };
        const block = (text.length ? '\n\n' : '') + '```' + LANGUAGE + '\n' + serialize(create()) + '```\n\n';
        const offset = editor.posToOffset(at);
        editor.replaceRange(block, at);
        editor.setCursor(editor.offsetToPos(offset + block.length));
      },
    });
    registerBlock('insert-players', 'insertPlayers', () => ({ version: 1, id: newId(), kind: 'players', players: [] }));
    registerBlock('insert-tracker', 'insertTracker', () => ({ version: 1, id: newId(), kind: 'tracker', round: 1, active: null }));
    registerBlock('insert-encounter', 'insertEncounter', createEncounter);
    this.registerMarkdownCodeBlockProcessor(LANGUAGE, (source, el, ctx) => {
      try {
        const data = readEncounter(source);
        const file = this.app.vault.getAbstractFileByPath(ctx.sourcePath);
        if (!(file instanceof TFile)) throw new Error(t('noteMissing'));
        const View = data.kind === 'tracker' ? Tracker : EncounterTable;
        ctx.addChild(new View(this, el, file, data));
      } catch (error) { el.createEl('p', { text: error.message, attr: { role: 'alert' } }); }
    });
  }

  sourceView(file, container) {
    const views = this.app.workspace.getLeavesOfType('markdown').map((leaf) => leaf.view)
      .filter((view) => view instanceof MarkdownView && view.file === file && view.getMode() === 'source');
    return views.find((v) => v.containerEl.contains(container)) || views[0];
  }

  refreshPads() {
    for (const pad of this.pads) pad.refresh();
  }

  async editNote(file, container, edit) {
    const { vault } = this.app;
    if (vault.getAbstractFileByPath(file.path) !== file) throw new Error(t('noteDeleted'));
    const view = this.sourceView(file, container);
    let changed;
    if (view) {
      const editor = view.editor;
      changed = edit(editor.getValue());
      editor.replaceRange(changed.body, editor.offsetToPos(changed.from), editor.offsetToPos(changed.to));
    } else {
      await vault.process(file, (text) => {
        changed = edit(text);
        return text.slice(0, changed.from) + changed.body + text.slice(changed.to);
      });
    }
    return changed;
  }

  async updateEncounter(file, id, container, mutate) {
    const edit = (text) => {
      const block = locateEncounter(text, id);
      mutate(block.data, text);
      const body = serialize(block.data, block.indent, block.eol);
      readEncounter(body);
      return { ...block, body };
    };
    const changed = await this.editNote(file, container, edit);
    if (file === this.session) this.refreshPads();
    for (const table of this.tables) {
      if (table.file !== file) continue;
      if (table instanceof Tracker) table.refresh();
      else if (table.data.id === id) table.sync(changed.data);
    }
  }
};
