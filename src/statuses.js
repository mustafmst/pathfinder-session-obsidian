const { Modal } = require('obsidian');

// Player Core condition index, plus Cursebound from Player Core 2.
const CONDITIONS = [
  'Blinded', 'Broken', 'Clumsy', 'Concealed', 'Confused', 'Controlled', 'Cursebound',
  'Dazzled', 'Deafened', 'Doomed', 'Drained', 'Dying', 'Encumbered', 'Enfeebled',
  'Fascinated', 'Fatigued', 'Fleeing', 'Friendly', 'Frightened', 'Grabbed', 'Helpful',
  'Hidden', 'Hostile', 'Immobilized', 'Indifferent', 'Invisible', 'Observed',
  'Off-Guard', 'Paralyzed', 'Petrified', 'Prone', 'Quickened',
  'Restrained', 'Sickened', 'Slowed', 'Stunned', 'Stupefied', 'Unconscious',
  'Undetected', 'Unfriendly', 'Unnoticed', 'Wounded',
];
const NUMERIC = new Set([
  'Clumsy', 'Cursebound', 'Doomed', 'Drained', 'Dying', 'Enfeebled',
  'Frightened', 'Sickened', 'Slowed', 'Stupefied', 'Wounded',
]);

function formatStatuses(statuses) {
  return typeof statuses === 'string' ? statuses : statuses.map(({ name, value }) =>
    value ? name + ' ' + value : name).join(', ');
}

function editableStatuses(statuses) {
  if (Array.isArray(statuses)) return statuses.map((entry) => ({ ...entry }));
  if (!statuses.trim()) return [];
  const text = statuses.trim();
  for (const name of CONDITIONS) {
    if (text.toLowerCase() === name.toLowerCase()) return [{ name, value: '' }];
    if (!text.toLowerCase().startsWith(name.toLowerCase() + ' ')) continue;
    const value = text.slice(name.length).trim();
    if ((NUMERIC.has(name) && /^[1-9]\d*$/.test(value)) || name === 'Stunned') {
      return [{ name, value }];
    }
  }
  return [{ name: text, value: '' }];
}

class StatusModal extends Modal {
  constructor(app, label, statuses, save) {
    super(app);
    this.label = label;
    this.entries = editableStatuses(statuses);
    this.save = save;
  }

  onOpen() {
    this.titleEl.setText('Statusy: ' + this.label);
    const panel = this.contentEl.createDiv({ cls: 'pf2-status-form' });
    const picker = panel.createDiv({ cls: 'pf2-status-row' });
    const select = picker.createEl('select', { attr: { 'aria-label': 'Status z podręcznika' } });
    select.createEl('option', { text: 'Wybierz status…', value: '' });
    for (const name of CONDITIONS) select.createEl('option', { text: name, value: name });
    const add = picker.createEl('button', { type: 'button', text: 'Dodaj' });
    add.disabled = true;
    select.onchange = () => { add.disabled = !select.value; };
    const customRow = panel.createDiv({ cls: 'pf2-status-row' });
    const custom = customRow.createEl('input', { type: 'text', placeholder: 'Własny status', attr: { 'aria-label': 'Nazwa własnego statusu' } });
    const customAdd = customRow.createEl('button', { type: 'button', text: 'Dodaj własny' });
    const list = panel.createDiv({ cls: 'pf2-status-list' });
    const errorEl = panel.createDiv({ attr: { role: 'alert' } });
    const addEntry = (name) => {
      if (!name) return;
      if (name !== 'Persistent Damage' && this.entries.some((entry) => entry.name.toLowerCase() === name.toLowerCase())) {
        errorEl.setText('Ten status jest już na liście.');
        return;
      }
      errorEl.empty();
      this.entries.push({ name, value: NUMERIC.has(name) || name === 'Stunned' ? '1' : '' });
      render();
      list.lastElementChild.querySelector('input')?.focus();
      return true;
    };
    add.onclick = () => addEntry(select.value);
    customAdd.onclick = () => {
      const typed = custom.value.trim();
      const name = CONDITIONS.find((condition) => condition.toLowerCase() === typed.toLowerCase()) || typed;
      if (addEntry(name)) custom.value = '';
    };
    custom.onkeydown = (event) => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        customAdd.click();
      }
    };
    const render = () => {
      list.empty();
      for (const entry of this.entries) {
        const row = list.createDiv({ cls: 'pf2-status-row' });
        row.createSpan({ text: entry.name });
        const numeric = NUMERIC.has(entry.name);
        if (numeric || entry.name === 'Stunned' || entry.name === 'Persistent Damage') {
          const value = row.createEl('input', {
            type: numeric ? 'number' : 'text', value: entry.value,
            placeholder: entry.name === 'Persistent Damage' ? 'np. 1d6 fire' : '',
            attr: { 'aria-label': 'Wartość: ' + entry.name },
          });
          value.required = true;
          if (numeric) { value.min = '1'; value.step = '1'; }
          value.oninput = () => { entry.value = value.value; };
        }
        const remove = row.createEl('button', { type: 'button', text: 'Usuń', attr: { 'aria-label': 'Usuń status: ' + entry.name } });
        remove.onclick = (event) => {
          event.stopPropagation();
          this.entries = this.entries.filter((item) => item !== entry);
          render();
        };
      }
    };
    render();
    const actions = panel.createDiv({ cls: 'modal-button-container' });
    const cancel = actions.createEl('button', { type: 'button', text: 'Anuluj' });
    const submit = actions.createEl('button', { type: 'button', cls: 'mod-cta', text: 'Zapisz' });
    cancel.onclick = () => this.close();
    submit.onclick = async () => {
      if (submit.disabled) return;
      const entries = this.entries.map(({ name, value }) => ({ name, value: value.trim() }));
      if (entries.some(({ name, value }) => NUMERIC.has(name)
        ? !Number.isSafeInteger(Number(value)) || Number(value) < 1
        : (name === 'Stunned' || name === 'Persistent Damage') && !value)) {
        errorEl.setText('Uzupełnij poprawną wartość statusu.');
        return;
      }
      submit.disabled = true;
      try {
        await this.save(entries);
        this.close();
      } catch (error) {
        errorEl.setText(error.message);
        submit.disabled = false;
      }
    };
    select.focus();
  }

  onClose() {
    this.contentEl.empty();
  }
}

module.exports = { StatusModal, formatStatuses };
