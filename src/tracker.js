const { MarkdownRenderChild, Notice, setTooltip } = require('obsidian');
const { blocks, readEncounter, locateEncounter } = require('./encounter');
const { t } = require('./i18n');
const { conditionUrl, formatStatuses, editableStatuses } = require('./statuses');
const { formatPersistentDamage } = require('./persistent-damage');

function turnOrder(text) {
  const order = [];
  const ids = new Set();
  for (const block of blocks(text)) {
    if (ids.has(block.id)) throw new Error(t('duplicateEncounterId'));
    ids.add(block.id);
    const data = readEncounter(block.source);
    if (data.kind === 'tracker' || (data.kind !== 'players' && data.enabled === false)) continue;
    const names = new Map();
    for (const row of data.players ?? data.enemies ?? []) {
      const count = (names.get(row.name) || 0) + 1;
      names.set(row.name, count);
      if (row.initiative === null || (data.kind !== 'players' && row.enabled === false)) continue;
      const name = count === 1 ? row.name : row.name + ' (' + count + ')';
      const detail = row.player || row.token;
      order.push({
        id: JSON.stringify([block.id, row.id]),
        initiative: row.initiative,
        statuses: row.statuses,
        persistentDamage: row.persistentDamage,
        label: detail ? name + ' — ' + detail : name,
      });
    }
  }
  return order.sort((a, b) => b.initiative - a.initiative);
}

function renderTurn(title, round, current) {
  title.setText(current ? t('roundTurn', { round, name: current.label }) : t('noInitiative'));
  if (!current) return;

  function addEffect(column, index, text, name, values) {
    title.createEl('span', { text: index ? ', ' : ' · ' + t(column) + ': ' });
    const href = conditionUrl(name);
    if (!href) return title.createEl('span', { text });
    const effect = title.createEl('a', {
      text, cls: 'pf2-turn-effect',
      attr: { href, target: '_blank', rel: 'noopener noreferrer' },
    });
    const key = name === 'Stunned' && values.n && !/^\d+$/.test(values.n)
      ? 'ruleStunnedDuration' : 'rule' + name;
    setTooltip(effect, t(key, values), { placement: 'top', delay: 0 });
  }

  editableStatuses(current.statuses).forEach(({ name, value }, index) => {
    addEffect('statusColumn', index, formatStatuses([{ name, value }]), name, { n: value || 'N', amount: value });
  });
  current.persistentDamage.forEach((entry, index) => {
    const amount = formatPersistentDamage([entry]);
    addEffect('damageColumn', index, amount, 'Persistent Damage', { amount });
  });
}

function combatContext(text) {
  let tracker;
  for (const block of blocks(text)) {
    const data = JSON.parse(block.source);
    if (data.kind !== 'tracker' || !data.combat) continue;
    if (tracker) throw new Error(t('manyCombats'));
    tracker = readEncounter(block.source);
  }
  if (!tracker) return '';
  const order = turnOrder(text);
  const current = order.find(row => row.id === tracker.active) || order[0];
  return 'R' + tracker.round + (current ? ' · ' + current.label.replace(/[\r\n`]+/g, ' ') : '');
}

class Tracker extends MarkdownRenderChild {
  constructor(plugin, el, file, data) {
    super(el);
    this.plugin = plugin;
    this.file = file;
    this.data = data;
    this.revision = 0;
  }

  onload() {
    this.plugin.tables.add(this);
    const panel = this.containerEl.createDiv({ cls: 'pf2-tracker' });
    this.title = panel.createEl('strong', { attr: { 'aria-live': 'polite' } });
    this.buttons = [-1, 1, 0].map((step, index) => {
      const button = panel.createEl('button', {
        text: t(['previousTurn', 'nextTurn', 'resetTurns'][index]),
        cls: step === 1 ? 'mod-cta' : '',
      });
      button.onclick = () => this.move(step);
      return button;
    });
    this.combatButton = panel.createEl('button');
    this.combatButton.onclick = () => this.move('combat');
    this.registerEvent(this.plugin.app.vault.on('modify', file => {
      if (file === this.file) this.refresh();
    }));
    this.refresh();
  }

  onunload() {
    this.plugin.tables.delete(this);
    this.revision++;
  }

  async refresh() {
    const revision = ++this.revision;
    try {
      const text = this.plugin.sourceView(this.file, this.containerEl)?.editor.getValue()
        ?? await this.plugin.app.vault.read(this.file);
      if (revision !== this.revision) return;
      const state = locateEncounter(text, this.data.id).data;
      const order = turnOrder(text);
      const index = Math.max(0, order.findIndex(row => row.id === state.active));
      this.data = state;
      this.combatButton.setText(t(state.combat ? 'endCombat' : 'startCombat'));
      this.combatButton.disabled = !state.combat && !order.length;
      renderTurn(this.title, state.round, order[index]);
      this.buttons[0].disabled = !order.length || (state.round === 1 && index === 0);
      this.buttons[1].disabled = !order.length;
      this.buttons[2].disabled = state.round === 1 && state.active === null;
    } catch (error) {
      if (revision === this.revision) this.title.setText(error.message);
    }
  }

  async move(step) {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.plugin.updateEncounter(this.file, this.data.id, this.containerEl, (state, text) => {
        if (step === 'combat') {
          if (!state.combat) {
            if (combatContext(text)) throw new Error(t('manyCombats'));
            if (!turnOrder(text).length) throw new Error(t('noInitiative'));
            state.round = 1;
            state.active = null;
          }
          state.combat = !state.combat;
          return;
        }
        if (!step) {
          state.round = 1;
          state.active = null;
          return;
        }
        const order = turnOrder(text);
        if (!order.length) throw new Error(t('noInitiative'));
        const current = Math.max(0, order.findIndex(row => row.id === state.active));
        const next = current + step;
        if (next < 0 && state.round === 1) return;
        if (next < 0) state.round--;
        if (next === order.length) state.round++;
        state.active = order[(next + order.length) % order.length].id;
      });
    } catch (error) { new Notice(error.message); }
    finally { this.busy = false; }
  }
}

module.exports = { Tracker, combatContext };
