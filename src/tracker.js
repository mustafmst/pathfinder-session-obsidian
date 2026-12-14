const { MarkdownRenderChild, Notice } = require('obsidian');
const { blocks, readEncounter, locateEncounter } = require('./encounter');
const { t } = require('./i18n');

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
        label: detail ? name + ' — ' + detail : name,
      });
    }
  }
  return order.sort((a, b) => b.initiative - a.initiative);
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
      this.title.setText(order.length
        ? t('roundTurn', { round: state.round, name: order[index].label })
        : t('noInitiative'));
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

module.exports = { Tracker };
