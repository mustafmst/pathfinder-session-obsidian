const { Plugin, MarkdownRenderChild, MarkdownView, Modal, Notice, TFile } = require('obsidian');
const { importEnemy } = require('./aon');
const creatures = require('./creatures');
const { StatusModal, formatStatuses } = require('./statuses');
const { PersistentDamageModal } = require('./persistent-damage');
const { LANGUAGE, createEncounter, createEnemy, readEncounter, locateEncounter, serialize } = require('./encounter');

class EnemyModal extends Modal {
  constructor(app, addEnemy) {
    super(app);
    this.addEnemy = addEnemy;
  }

  onOpen() {
    this.opened = true;
    this.titleEl.setText('Dodaj przeciwnika');
    const form = this.contentEl.createEl('form', { cls: 'pf2-import' });
    const label = form.createEl('label', { text: 'Nazwa przeciwnika lub link do Archives of Nethys' });
    const input = label.createEl('input', { type: 'text', placeholder: 'np. Goblin Warrior', attr: { autocomplete: 'off' } });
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
      if (!matches.length) results.setText('Brak wyników. Spróbuj innej nazwy lub wklej link.');
      for (const [name, level, path, legacy] of matches.slice(0, 30)) {
        const description = [name, 'poz. ' + (level ?? '?'), path.startsWith('/NPCs') ? 'NPC' : 'Potwór'];
        if (legacy) description.push('Legacy');
        const option = results.createEl('button', { text: description.join(' · '), attr: { type: 'button' } });
        option.onclick = (event) => {
          event.preventDefault();
          selectedUrl = 'https://2e.aonprd.com' + path + (legacy ? '&NoRedirect=1' : '');
          input.value = option.textContent;
          results.empty();
          submit.focus();
        };
      }
      if (matches.length > 30) results.createEl('small', { text: 'Pierwsze 30 z ' + matches.length + ' wyników. Doprecyzuj nazwę.' });
    };
    const actions = form.createDiv({ cls: 'modal-button-container' });
    const cancel = actions.createEl('button', { type: 'button', text: 'Anuluj' });
    cancel.onclick = () => this.close();
    const submit = actions.createEl('button', { type: 'submit', cls: 'mod-cta', text: 'Dodaj' });
    let busy = false;
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (busy) return;
      if (!selectedUrl && !/^https:\/\//i.test(input.value.trim())) {
        results.querySelector('button')?.focus();
        errorEl.setText('Wybierz przeciwnika z listy lub wklej link do karty.');
        return;
      }
      busy = true;
      submit.disabled = true;
      input.readOnly = true;
      submit.setText('Pobieranie…');
      errorEl.empty();
      try {
        const stats = await importEnemy(selectedUrl || input.value.trim());
        if (!this.opened) return;
        const enemy = createEnemy(stats);
        await this.addEnemy(enemy);
        if (enemy.initiative === null) new Notice('Brak modyfikatora Perception. Wpisz inicjatywę przeciwnika w tabeli.');
        if (this.opened) this.close();
      } catch (error) {
        if (this.opened) {
          errorEl.setText(error.message || 'Nie udało się dodać przeciwnika.');
          input.focus();
        }
      } finally {
        busy = false;
        input.readOnly = false;
        submit.disabled = false;
        submit.setText('Dodaj');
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
    this.titleEl.setText('Zmień HP: ' + this.label);
    const form = this.contentEl.createEl('form', { cls: 'pf2-import pf2-hp-adjustment' });
    form.createEl('p', { text: 'Wpisz zmianę HP, np. -12 lub +5. Zmiana zostanie zastosowana do aktualnego HP.' });
    const label = form.createEl('label', { text: 'Zmiana HP' });
    const input = label.createEl('input', { type: 'text', placeholder: '-12, +5 lub 5', autocomplete: 'off' });
    input.required = true;
    const errorEl = form.createDiv({ cls: 'pf2-adjust-error', attr: { role: 'alert', 'aria-live': 'polite' } });
    const actions = form.createDiv({ cls: 'modal-button-container' });
    const cancel = actions.createEl('button', { type: 'button', text: 'Anuluj' });
    cancel.onclick = () => this.close();
    const submit = actions.createEl('button', { type: 'submit', cls: 'mod-cta', text: 'Zastosuj' });
    let busy = false;
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (busy) return;
      const source = input.value.trim();
      if (!/^[+-]?\d+$/.test(source)) {
        errorEl.setText('Wpisz liczbę całkowitą, np. -12, +5 lub 5.');
        input.focus();
        return;
      }
      const delta = Number(source);
      if (!Number.isSafeInteger(delta)) {
        errorEl.setText('Ta liczba jest za duża. Wpisz mniejszą wartość.');
        input.focus();
        return;
      }
      busy = true;
      submit.disabled = true;
      input.readOnly = true;
      submit.setText('Zapisywanie…');
      errorEl.empty();
      try {
        await this.adjust(delta);
        if (this.opened) this.close();
      } catch (error) {
        if (this.opened) {
          errorEl.setText(error.message || 'Nie udało się zmienić HP.');
          input.focus();
        }
      } finally {
        busy = false;
        input.readOnly = false;
        submit.disabled = false;
        submit.setText('Zastosuj');
      }
    };
    input.focus();
  }

  onClose() {
    this.opened = false;
    this.contentEl.empty();
  }
}

class EncounterTable extends MarkdownRenderChild {
  constructor(plugin, el, file, data) {
    super(el);
    this.plugin = plugin;
    this.file = file;
    this.data = data;
    this.rows = new Map();
  }

  onload() {
    this.plugin.tables.add(this);
    const panel = this.containerEl.createDiv({ cls: 'pf2-encounter' });
    const scroll = panel.createDiv({ cls: 'pf2-scroll' });
    const table = scroll.createEl('table', { attr: { 'aria-label': 'Potyczka' } });
    const head = table.createEl('thead').createEl('tr');
    for (const text of ['Nazwa', 'Token', 'Inicjatywa', 'AC', 'HP', 'Status', 'Persistent Damage', 'Przyciski kontrolne']) head.createEl('th', { text, attr: { scope: 'col' } });
    this.body = table.createEl('tbody');
    this.empty = panel.createEl('p', { text: 'W potyczce nie ma jeszcze przeciwników.' });
    const add = panel.createEl('button', { text: 'Dodaj przeciwnika', cls: 'mod-cta', type: 'button' });
    add.onclick = () => new EnemyModal(this.plugin.app, (enemy) =>
      this.update((data) => data.enemies.push(enemy))).open();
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
    const link = tr.createEl('td').createEl('a', { cls: 'external-link', attr: { target: '_blank', rel: 'noopener noreferrer' } });
    const cells = {
      token: tr.createEl('td'),
      initiative: tr.createEl('td'),
    };
    const ac = tr.createEl('td', { cls: 'pf2-ac' });
    cells.hp = tr.createEl('td');
    const inputs = {};
    let hpLimit;
    for (const [key, label] of [['token', 'Token'], ['initiative', 'Inicjatywa'], ['hp', 'Aktualne HP']]) {
      const cell = cells[key];
      const number = key === 'hp' || key === 'initiative';
      const input = cell.createEl('input', { type: number ? 'number' : 'text', cls: 'pf2-' + key });
      input.ariaLabel = label + ' — ' + enemy.name;
      if (number) input.step = '1';
      if (key === 'hp') {
        input.min = '0';
        input.required = true;
        hpLimit = cell.createSpan();
        const adjust = cell.createEl('button', { cls: 'pf2-hp-adjust', text: '±', type: 'button' });
        adjust.title = 'Zmień HP względem aktualnej wartości';
        adjust.setAttribute('aria-label', 'Zmień HP: ' + enemy.name);
        adjust.onclick = () => new HpAdjustmentModal(this.plugin.app, link.textContent || enemy.name, (delta) =>
          this.update((data) => {
            const target = data.enemies.find((entry) => entry.id === enemy.id);
            if (!target) throw new Error('Tego przeciwnika nie ma już w potyczce.');
            target.hp = Math.max(0, Math.min(target.maxHp, target.hp + delta));
          })).open();
      }
      let original;
      const current = () => this.data.enemies.find((entry) => entry.id === enemy.id);
      input.onfocus = () => { original = current()?.[key]; };
      input.onkeydown = (event) => {
        if (event.key === 'Enter') { event.preventDefault(); input.blur(); }
        if (event.key === 'Escape') { input.value = String(current()?.[key] ?? ''); input.blur(); }
      };
      input.onchange = async () => {
        if (!input.reportValidity() || (number && input.value !== '' && !Number.isSafeInteger(input.valueAsNumber))) {
          new Notice('Wpisz poprawną wartość pola „' + label + '”.');
          input.value = String(current()?.[key] ?? '');
          return;
        }
        const value = number ? (input.value === '' ? null : input.valueAsNumber) : input.value.trim();
        const expected = original;
        try {
          await this.update((data) => {
            const target = data.enemies.find((entry) => entry.id === enemy.id);
            if (!target) throw new Error('Ten przeciwnik został już usunięty.');
            if (target[key] !== expected && target[key] !== value) throw new Error('To pole zmieniło się w innej edycji. Otwórz ponownie tabelę.');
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
      const current = this.data.enemies.find((entry) => entry.id === enemy.id);
      if (!current) return;
      const original = JSON.stringify(current.statuses);
      new StatusModal(this.plugin.app, link.textContent || enemy.name, current.statuses, (entries) =>
        this.update((data) => {
          const target = data.enemies.find((entry) => entry.id === enemy.id);
          if (!target) throw new Error('Tego przeciwnika nie ma już w potyczce.');
          if (JSON.stringify(target.statuses) !== original) throw new Error('Statusy zmieniły się w innej edycji. Otwórz okno ponownie.');
          target.statuses = entries;
        })).open();
    };
    const damage = tr.createEl('td').createEl('button', { type: 'button', cls: 'pf2-statuses' });
    damage.onclick = () => {
      const current = this.data.enemies.find((entry) => entry.id === enemy.id);
      if (!current) return;
      const original = JSON.stringify(current.persistentDamage);
      new PersistentDamageModal(this.plugin.app, link.textContent || enemy.name, current.persistentDamage, (entries) =>
        this.update((data) => {
          const target = data.enemies.find((entry) => entry.id === enemy.id);
          if (!target) throw new Error('Tego przeciwnika nie ma już w potyczce.');
          if (JSON.stringify(target.persistentDamage) !== original) throw new Error('Obrażenia zmieniły się w innej edycji. Otwórz okno ponownie.');
          target.persistentDamage = entries;
        })).open();
    };
    const actions = tr.createEl('td').createDiv({ cls: 'pf2-row-actions' });
    const copy = actions.createEl('button', { text: 'Kopiuj', type: 'button' });
    copy.onclick = async () => {
      try {
        await this.update((data) => {
          const target = data.enemies.find((entry) => entry.id === enemy.id);
          if (!target) throw new Error('Ten przeciwnik został już usunięty.');
          data.enemies.push(createEnemy(target));
        });
      } catch (error) { new Notice(error.message); }
    };
    const remove = actions.createEl('button', { cls: 'mod-warning', text: 'Usuń', type: 'button', attr: { 'aria-label': 'Usuń z potyczki: ' + enemy.name } });
    remove.onclick = () => {
      const current = this.data.enemies.find((entry) => entry.id === enemy.id);
      if (!current) return;
      const name = link.textContent || current.name;
      const label = current.token ? name + ' — ' + current.token : name;
      const modal = new Modal(this.plugin.app);
      modal.titleEl.setText('Usunąć przeciwnika?');
      modal.contentEl.createEl('p', { text: 'Czy na pewno chcesz usunąć „' + label + '” z potyczki?' });
      const buttons = modal.contentEl.createDiv({ cls: 'modal-button-container' });
      const cancel = buttons.createEl('button', { text: 'Anuluj', type: 'button' });
      const confirm = buttons.createEl('button', { cls: 'mod-warning', text: 'Usuń', type: 'button' });
      cancel.onclick = () => modal.close();
      confirm.onclick = async () => {
        confirm.disabled = true;
        try {
          await this.update((data) => { data.enemies = data.enemies.filter((entry) => entry.id !== enemy.id); });
          modal.close();
        } catch (error) {
          new Notice(error.message);
          confirm.disabled = false;
        }
      };
      modal.open();
      cancel.focus();
    };
    return { tr, link, ac, inputs, hpLimit, statuses, damage, adjust: tr.querySelector('.pf2-hp-adjust') };
  }

  sync(data) {
    this.data = data;
    this.empty.hidden = data.enemies.length !== 0;
    const ids = new Set(data.enemies.map((enemy) => enemy.id));
    for (const [id, row] of this.rows) {
      if (!ids.has(id)) { row.tr.remove(); this.rows.delete(id); }
    }
    const names = new Map();
    const ordered = data.enemies.map((enemy) => {
      const nth = (names.get(enemy.name) || 0) + 1;
      names.set(enemy.name, nth);
      return { enemy, label: nth === 1 ? enemy.name : enemy.name + ' (' + nth + ')' };
    });
    ordered.sort((a, b) => (b.enemy.initiative ?? -Infinity) - (a.enemy.initiative ?? -Infinity));
    for (let i = 0; i < ordered.length; i++) {
      const { enemy, label } = ordered[i];
      const row = this.rows.get(enemy.id) || this.createRow(enemy);
      this.rows.set(enemy.id, row);
      row.link.setText(label);
      row.adjust.setAttribute('aria-label', 'Zmień HP: ' + label);
      row.link.href = enemy.url;
      row.ac.setText(String(enemy.ac));
      const statusText = formatStatuses(enemy.statuses);
      row.statuses.setText(statusText || 'Ustaw statusy');
      row.statuses.setAttribute('aria-label', 'Edytuj statusy: ' + label + (statusText ? ' — ' + statusText : ''));
      const damageText = enemy.persistentDamage.map(({ type, value }) => value + ' ' + type).join(', ');
      row.damage.setText(damageText || 'Ustaw obrażenia');
      row.damage.setAttribute('aria-label', 'Edytuj Persistent Damage: ' + label + (damageText ? ' — ' + damageText : ''));
      row.inputs.hp.max = String(enemy.maxHp);
      row.hpLimit.setText(' / ' + enemy.maxHp);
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
    this.addCommand({
      id: 'insert-encounter', name: 'Wstaw tabelę potyczki',
      editorCallback: (editor) => {
        const line = editor.getCursor().line;
        const text = editor.getLine(line);
        const at = { line, ch: text.length };
        const block = (text.length ? '\n\n' : '') + '```' + LANGUAGE + '\n' + serialize(createEncounter()) + '```\n\n';
        const offset = editor.posToOffset(at);
        editor.replaceRange(block, at);
        editor.setCursor(editor.offsetToPos(offset + block.length));
      },
    });
    this.registerMarkdownCodeBlockProcessor(LANGUAGE, (source, el, ctx) => {
      try {
        const data = readEncounter(source);
        const file = this.app.vault.getAbstractFileByPath(ctx.sourcePath);
        if (!(file instanceof TFile)) throw new Error('Nie znaleziono notatki z potyczką.');
        ctx.addChild(new EncounterTable(this, el, file, data));
      } catch (error) { el.createEl('p', { text: error.message, attr: { role: 'alert' } }); }
    });
  }

  async updateEncounter(file, id, container, mutate) {
    const { vault, workspace } = this.app;
    if (vault.getAbstractFileByPath(file.path) !== file) throw new Error('Notatka z tą potyczką już nie istnieje.');
    const edit = (text) => {
      const block = locateEncounter(text, id);
      mutate(block.data);
      const body = serialize(block.data, block.indent, block.eol);
      readEncounter(body);
      return { ...block, body };
    };
    const views = workspace.getLeavesOfType('markdown').map((leaf) => leaf.view)
      .filter((view) => view instanceof MarkdownView && view.file === file && view.getMode() === 'source');
    const view = views.find((v) => v.containerEl.contains(container)) || views[0];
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
    for (const table of this.tables) {
      if (table.file === file && table.data.id === id) table.sync(changed.data);
    }
  }
};
