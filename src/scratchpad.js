const { ItemView, Notice } = require('obsidian');
const { t } = require('./i18n');
const { combatContext } = require('./tracker');
const { section, types, insertEvent } = require('./journal');

const VIEW = 'pathfinder-session-scratchpad';

class Scratchpad extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.revision = 0;
  }

  getViewType() { return VIEW; }
  getDisplayText() { return 'Scratchpad'; }
  getIcon() { return 'notebook-pen'; }

  async onOpen() {
    this.contentEl.empty();
    const panel = this.contentEl.createDiv({ cls: 'pf2-pad' });
    this.target = panel.createEl('strong');
    const typeLabel = panel.createEl('label', { text: t('eventType') });
    this.type = typeLabel.createEl('select', { cls: 'dropdown' });
    for (const key of types) this.type.createEl('option', { text: t(key), value: key });
    const textLabel = panel.createEl('label', { text: t('eventText') });
    this.input = textLabel.createEl('textarea', { attr: { rows: '5' } });
    this.context = panel.createDiv({ cls: 'pf2-context' });
    this.add = panel.createEl('button', { text: t('addEvent'), cls: 'mod-cta' });
    this.add.onclick = () => this.submit();
    this.input.onkeydown = event => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.isComposing) {
        event.preventDefault();
        event.stopPropagation();
        this.submit();
      }
    };
    panel.createEl('strong', { text: t('history') });
    this.history = panel.createDiv();
    this.plugin.pads.add(this);
    await this.refresh();
  }

  async onClose() {
    this.revision++;
    this.plugin.pads.delete(this);
  }

  async refresh() {
    const revision = ++this.revision;
    const file = this.plugin.session;
    this.target.setText(file?.path ?? t('noSession'));
    this.add.disabled = !file || !!this.busy;
    this.input.disabled = this.type.disabled = this.add.disabled;
    this.history.empty();
    this.context.empty();
    if (!file) return;
    try {
      const text = this.plugin.sourceView(file, this.containerEl)?.editor.getValue()
        ?? await this.app.vault.read(file);
      if (revision !== this.revision) return;
      const context = combatContext(text);
      if (context) this.context.setText('⚔️ ' + context);
      for (const event of section(text).history) {
        const row = this.history.createDiv({ cls: 'pf2-event' });
        row.createEl('small', { text: [event.time, event.type, event.context].filter(Boolean).join(' · ') });
        row.createDiv({ text: event.body });
      }
    } catch (error) {
      if (revision === this.revision) this.context.setText(error.message);
    }
  }

  async submit() {
    const file = this.plugin.session;
    if (!file || this.busy || !this.input.value.trim()) return;
    this.busy = this.input.disabled = this.type.disabled = this.add.disabled = true;
    const date = new Date();
    try {
      await this.plugin.editNote(file, this.containerEl, text =>
        insertEvent(text, this.type.value, this.input.value, date));
      this.input.value = '';
      this.type.value = types[0];
    } catch (error) { new Notice(error.message); }
    finally {
      this.busy = false;
      this.plugin.refreshPads();
      this.input.focus();
    }
  }
}

function registerScratchpad(plugin) {
  const { workspace, vault } = plugin.app;
  plugin.pads = new Set();
  plugin.registerView(VIEW, leaf => new Scratchpad(leaf, plugin));
  async function open() {
    let [leaf] = workspace.getLeavesOfType(VIEW);
    if (!leaf) {
      leaf = workspace.getRightLeaf(false);
      if (!leaf) return;
      await leaf.setViewState({ type: VIEW, active: true });
    }
    await workspace.revealLeaf(leaf);
    leaf.view.input?.focus();
  }

  async function pin(file) {
    plugin.session = file;
    plugin.refreshPads();
    try { await plugin.saveData({ session: file?.path ?? null }); }
    catch (error) { new Notice(error.message); }
  }

  plugin.addCommand({ id: 'start-session', name: t('startSession'), checkCallback(checking) {
    const file = workspace.getActiveFile();
    if (file?.extension !== 'md') return false;
    if (!checking) {
      pin(file);
      open().catch(error => new Notice(error.message));
    }
    return true;
  } });
  plugin.addCommand({ id: 'end-session', name: t('endSession'), checkCallback(checking) {
    if (!plugin.session) return false;
    if (!checking) pin(null);
    return true;
  } });
  plugin.addCommand({ id: 'open-scratchpad', name: t('openPad'), callback: open });
  plugin.registerEvent(vault.on('rename', file => {
    if (file === plugin.session) pin(file.extension === 'md' ? file : null);
  }));
  plugin.registerEvent(vault.on('delete', file => {
    if (file === plugin.session) pin(null);
  }));
  plugin.registerEvent(vault.on('modify', file => {
    if (file === plugin.session) plugin.refreshPads();
  }));
  plugin.registerEvent(workspace.on('editor-change', (_, info) => {
    if (info.file === plugin.session && plugin.session) plugin.refreshPads();
  }));
  workspace.onLayoutReady(async () => {
    const saved = await plugin.loadData();
    if (!saved?.session || plugin.session !== undefined) return;
    const file = vault.getAbstractFileByPath(saved.session);
    if (file?.extension === 'md') {
      plugin.session = file;
      plugin.refreshPads();
    }
  });
}

module.exports = { registerScratchpad };
