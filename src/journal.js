const { t } = require('./i18n');
const { combatContext } = require('./tracker');

const types = ['event', 'decision', 'npc', 'discovery', 'loot', 'combat', 'idea', 'consequence', 'task'];

// Keep offsets in the original text so a save only inserts new characters.
function section(text) {
  let start, end, fence;
  let properties = /^---\r?\n/.test(text);
  const history = [];
  let continuing = false;
  for (const match of text.matchAll(/[^\n]*\n|[^\n]+$/g)) {
    const line = match[0].replace(/\r?\n$/, '');
    if (properties) {
      if (match.index && /^(---|\.\.\.)\s*$/.test(line)) properties = false;
      continue;
    }
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence || marker) {
      if (!fence) fence = marker[1];
      else if (marker && marker[1].startsWith(fence) && !marker[2].trim()) fence = null;
      continuing = false;
      continue;
    }
    if (/^ {0,3}#{1,2}(?:\s|$)/.test(line)) {
      if (/^ {0,3}##[ \t]+(?:Notatki|Notes)(?:[ \t]+#+)?\s*$/i.test(line)) {
        if (start !== undefined) throw new Error(t('ambiguousNotes'));
        start = match.index + match[0].length;
      } else if (start !== undefined) end ??= match.index;
      continue;
    }
    if (start === undefined || end !== undefined) continue;
    const entry = /^- `(\d\d:\d\d)` \*\*(.+?)\*\*(?: ⚔️ `(.+?)`)? — (.*)$/.exec(line);
    if (entry) {
      history.unshift({ time: entry[1], type: entry[2], context: entry[3], body: entry[4] });
      if (history.length > 5) history.pop();
      continuing = true;
    } else if (continuing && line.startsWith('  ')) history[0].body += '\n' + line.slice(2);
    else continuing = false;
  }
  if (end === undefined && (fence || properties)) throw new Error(t('openFence'));
  let at = end ?? text.length;
  if (start !== undefined && history.length) {
    const trailing = /(?:\r?\n)+$/.exec(text.slice(start, at));
    if (trailing) at -= trailing[0].length - (trailing[0].startsWith('\r') ? 2 : 1);
  }
  return { missing: start === undefined, at, history };
}

function insertEvent(text, type, body, date) {
  const { missing, at } = section(text);
  const context = combatContext(text);
  const time = [date.getHours(), date.getMinutes()].map(n => String(n).padStart(2, '0')).join(':');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const before = text.slice(0, at);
  let value = before && !before.endsWith('\n') ? eol : '';
  if (missing) {
    if (before && !before.endsWith(eol + eol)) value += eol;
    value += '## ' + t('notesHeading') + eol + eol;
  }
  value += '- `' + time + '` **' + t(type) + '**';
  if (context) value += ' ⚔️ `' + context + '`';
  value += ' — ' + body.trim().replace(/\r?\n/g, eol + '  ') + eol;
  if (at < text.length && !text.startsWith(eol, at)) value += eol;
  return { from: at, to: at, body: value };
}

module.exports = { types, section, insertEvent };
