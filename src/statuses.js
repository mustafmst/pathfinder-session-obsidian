const { t } = require('./i18n');
const { Modal } = require('obsidian');

// Player Core condition index, plus Cursebound from Player Core 2.
const conditionPaths = new Map([
  ['Blinded', 'Conditions.aspx?ID=59'],
  ['Broken', 'Conditions.aspx?ID=60'],
  ['Clumsy', 'Conditions.aspx?ID=61'],
  ['Concealed', 'Conditions.aspx?ID=62'],
  ['Confused', 'Conditions.aspx?ID=63'],
  ['Controlled', 'Conditions.aspx?ID=64'],
  ['Cursebound', 'Classes.aspx?ID=61#:~:text=The%20Cursebound%20Condition'],
  ['Dazzled', 'Conditions.aspx?ID=65'],
  ['Deafened', 'Conditions.aspx?ID=66'],
  ['Doomed', 'Conditions.aspx?ID=67'],
  ['Drained', 'Conditions.aspx?ID=68'],
  ['Dying', 'Conditions.aspx?ID=69'],
  ['Encumbered', 'Conditions.aspx?ID=70'],
  ['Enfeebled', 'Conditions.aspx?ID=71'],
  ['Fascinated', 'Conditions.aspx?ID=72'],
  ['Fatigued', 'Conditions.aspx?ID=73'],
  ['Fleeing', 'Conditions.aspx?ID=74'],
  ['Friendly', 'Conditions.aspx?ID=75'],
  ['Frightened', 'Conditions.aspx?ID=76'],
  ['Grabbed', 'Conditions.aspx?ID=77'],
  ['Helpful', 'Conditions.aspx?ID=78'],
  ['Hidden', 'Conditions.aspx?ID=79'],
  ['Hostile', 'Conditions.aspx?ID=80'],
  ['Immobilized', 'Conditions.aspx?ID=81'],
  ['Indifferent', 'Conditions.aspx?ID=82'],
  ['Invisible', 'Conditions.aspx?ID=83'],
  ['Observed', 'Conditions.aspx?ID=84'],
  ['Off-Guard', 'Conditions.aspx?ID=58'],
  ['Paralyzed', 'Conditions.aspx?ID=85'],
  ['Petrified', 'Conditions.aspx?ID=87'],
  ['Prone', 'Conditions.aspx?ID=88'],
  ['Quickened', 'Conditions.aspx?ID=89'],
  ['Restrained', 'Conditions.aspx?ID=90'],
  ['Sickened', 'Conditions.aspx?ID=91'],
  ['Slowed', 'Conditions.aspx?ID=92'],
  ['Stunned', 'Conditions.aspx?ID=93'],
  ['Stupefied', 'Conditions.aspx?ID=94'],
  ['Unconscious', 'Conditions.aspx?ID=95'],
  ['Undetected', 'Conditions.aspx?ID=96'],
  ['Unfriendly', 'Conditions.aspx?ID=97'],
  ['Unnoticed', 'Conditions.aspx?ID=98'],
  ['Wounded', 'Conditions.aspx?ID=99'],
]);
const CONDITIONS = [...conditionPaths.keys()];

function conditionUrl(name) {
  const path = name === 'Persistent Damage' ? 'Conditions.aspx?ID=86' : conditionPaths.get(name);
  return path ? 'https://2e.aonprd.com/' + path : null;
}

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
    this.titleEl.setText(t('conditionsTitle') + this.label);
    const panel = this.contentEl.createDiv({ cls: 'pf2-status-form' });
    const picker = panel.createDiv({ cls: 'pf2-status-row' });
    const select = picker.createEl('select', { attr: { 'aria-label': t('rulebookCondition') } });
    select.createEl('option', { text: t('selectCondition'), value: '' });
    for (const name of CONDITIONS) select.createEl('option', { text: name, value: name });
    const add = picker.createEl('button', { type: 'button', text: t('add') });
    add.disabled = true;
    select.onchange = () => { add.disabled = !select.value; };
    const customRow = panel.createDiv({ cls: 'pf2-status-row' });
    const custom = customRow.createEl('input', { type: 'text', placeholder: t('customCondition'), attr: { 'aria-label': t('customConditionName') } });
    const customAdd = customRow.createEl('button', { type: 'button', text: t('addCustomCondition') });
    const list = panel.createDiv({ cls: 'pf2-status-list' });
    const errorEl = panel.createDiv({ attr: { role: 'alert' } });
    const addEntry = (name) => {
      if (!name) return;
      if (name !== 'Persistent Damage' && this.entries.some((entry) => entry.name.toLowerCase() === name.toLowerCase())) {
        errorEl.setText(t('duplicateCondition'));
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
            placeholder: entry.name === 'Persistent Damage' ? t('damageExample') : '',
            attr: { 'aria-label': t('conditionValue') + entry.name },
          });
          value.required = true;
          if (numeric) { value.min = '1'; value.step = '1'; }
          value.oninput = () => { entry.value = value.value; };
        }
        const remove = row.createEl('button', { type: 'button', text: t('remove'), attr: { 'aria-label': t('removeCondition') + entry.name } });
        remove.onclick = (event) => {
          event.stopPropagation();
          this.entries = this.entries.filter((item) => item !== entry);
          render();
        };
      }
    };
    render();
    const actions = panel.createDiv({ cls: 'modal-button-container' });
    const cancel = actions.createEl('button', { type: 'button', text: t('cancel') });
    const submit = actions.createEl('button', { type: 'button', cls: 'mod-cta', text: t('save') });
    cancel.onclick = () => this.close();
    submit.onclick = async () => {
      if (submit.disabled) return;
      const entries = this.entries.map(({ name, value }) => ({ name, value: value.trim() }));
      if (entries.some(({ name, value }) => NUMERIC.has(name)
        ? !Number.isSafeInteger(Number(value)) || Number(value) < 1
        : (name === 'Stunned' || name === 'Persistent Damage') && !value)) {
        errorEl.setText(t('invalidCondition'));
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

module.exports = { CONDITIONS, conditionUrl, StatusModal, formatStatuses, editableStatuses };
