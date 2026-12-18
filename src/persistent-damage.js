const { t } = require('./i18n');
const { Modal } = require('obsidian');

class PersistentDamageModal extends Modal {
  constructor(app, label, entries, save) {
    super(app);
    this.label = label;
    this.entries = entries;
    this.save = save;
  }

  onOpen() {
    this.titleEl.setText(t('damageTitle') + this.label);
    const list = this.contentEl.createDiv({ cls: 'pf2-status-list' });
    const addRow = ({ type, value }) => {
      const row = list.createDiv({ cls: 'pf2-status-row pf2-damage-row' });
      const typeInput = row.createEl('input', { type: 'text', value: type, placeholder: t('damageTypeExample'), attr: { 'aria-label': t('damageType') } });
      row.createEl('input', { type: 'text', value, placeholder: t('damageAmountExample'), attr: { 'aria-label': t('damageAmount') } });
      const remove = row.createEl('button', { type: 'button', text: t('removeDamage') });
      remove.onclick = (event) => {
        event.stopPropagation();
        row.remove();
      };
      return typeInput;
    };
    this.entries.forEach(addRow);
    const add = this.contentEl.createEl('button', { type: 'button', text: t('addDamage') });
    add.onclick = () => addRow({ type: '', value: '' }).focus();
    const errorEl = this.contentEl.createDiv({ cls: 'pf2-damage-error', attr: { role: 'alert' } });
    const buttons = this.contentEl.createDiv({ cls: 'modal-button-container' });
    const cancel = buttons.createEl('button', { type: 'button', text: t('cancel') });
    const save = buttons.createEl('button', { type: 'button', text: t('save'), cls: 'mod-cta' });
    cancel.onclick = () => this.close();
    save.onclick = async () => {
      if (save.disabled) return;
      const entries = Array.from(list.children, (row) => {
        const [type, value] = row.querySelectorAll('input');
        return { type: type.value.trim(), value: value.value.trim() };
      });
      if (entries.some(({ type, value }) => !type || !value)) {
        errorEl.setText(t('incompleteDamage'));
        return;
      }
      save.disabled = true;
      try {
        await this.save(entries);
        this.close();
      } catch (error) {
        errorEl.setText(error.message);
        save.disabled = false;
      }
    };
    add.focus();
  }

  onClose() {
    this.contentEl.empty();
  }
}

function formatPersistentDamage(entries) {
  return entries.map(({ type, value }) => value + ' ' + type).join(', ');
}

module.exports = { PersistentDamageModal, formatPersistentDamage };
