const { Modal } = require('obsidian');

class PersistentDamageModal extends Modal {
  constructor(app, label, entries, save) {
    super(app);
    this.label = label;
    this.entries = entries;
    this.save = save;
  }

  onOpen() {
    this.titleEl.setText('Persistent Damage: ' + this.label);
    const list = this.contentEl.createDiv({ cls: 'pf2-status-list' });
    const addRow = ({ type, value }) => {
      const row = list.createDiv({ cls: 'pf2-status-row pf2-damage-row' });
      const typeInput = row.createEl('input', { type: 'text', value: type, placeholder: 'np. fire', attr: { 'aria-label': 'Typ obrażeń' } });
      row.createEl('input', { type: 'text', value, placeholder: 'np. 1d6', attr: { 'aria-label': 'Wartość obrażeń' } });
      const remove = row.createEl('button', { type: 'button', text: 'Usuń wpis' });
      remove.onclick = (event) => {
        event.stopPropagation();
        row.remove();
      };
      return typeInput;
    };
    this.entries.forEach(addRow);
    const add = this.contentEl.createEl('button', { type: 'button', text: 'Dodaj obrażenia' });
    add.onclick = () => addRow({ type: '', value: '' }).focus();
    const errorEl = this.contentEl.createDiv({ cls: 'pf2-damage-error', attr: { role: 'alert' } });
    const buttons = this.contentEl.createDiv({ cls: 'modal-button-container' });
    const cancel = buttons.createEl('button', { type: 'button', text: 'Anuluj' });
    const save = buttons.createEl('button', { type: 'button', text: 'Zapisz', cls: 'mod-cta' });
    cancel.onclick = () => this.close();
    save.onclick = async () => {
      if (save.disabled) return;
      const entries = Array.from(list.children, (row) => {
        const [type, value] = row.querySelectorAll('input');
        return { type: type.value.trim(), value: value.value.trim() };
      });
      if (entries.some(({ type, value }) => !type || !value)) {
        errorEl.setText('Uzupełnij typ i wartość każdego wpisu lub usuń pusty wiersz.');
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

module.exports = { PersistentDamageModal };
