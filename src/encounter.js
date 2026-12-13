const LANGUAGE = 'pf2-encounter';

function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (n) => n.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

function createEncounter() {
  return { version: 1, id: newId(), enemies: [] };
}

function createEnemy(stats) {
  const initiative = stats.perception == null ? null : 1 + Math.floor(Math.random() * 20) + stats.perception;
  return { ...stats, id: newId(), hp: stats.maxHp, initiative, statuses: [], persistentDamage: [], token: '' };
}

function validEnemy(enemy) {
  if (!enemy || typeof enemy !== 'object') return false;
  let url;
  try { url = new URL(enemy.url); } catch { return false; }
  return url.protocol === 'https:' && url.hostname === '2e.aonprd.com'
    && typeof enemy.id === 'string' && enemy.id.length > 0
    && typeof enemy.name === 'string' && enemy.name.trim().length > 0
    && Number.isSafeInteger(enemy.ac) && Number.isSafeInteger(enemy.maxHp) && enemy.maxHp >= 0
    && Number.isSafeInteger(enemy.hp) && enemy.hp >= 0 && enemy.hp <= enemy.maxHp
    && (enemy.initiative === null || Number.isSafeInteger(enemy.initiative))
    && (enemy.perception === null || Number.isSafeInteger(enemy.perception))
    && (typeof enemy.statuses === 'string' || (Array.isArray(enemy.statuses)
      && enemy.statuses.every((entry) => typeof entry?.name === 'string'
        && entry.name.trim() && typeof entry.value === 'string')))
    && (enemy.token === undefined || typeof enemy.token === 'string')
    && (enemy.persistentDamage === undefined || (Array.isArray(enemy.persistentDamage)
      && enemy.persistentDamage.every((entry) => typeof entry?.type === 'string'
        && entry.type.trim() && typeof entry.value === 'string' && entry.value.trim())));
}

function readEncounter(source) {
  let data;
  try { data = JSON.parse(source); } catch { throw new Error('Dane potyczki nie są poprawnym JSON-em. Sprawdź blok w trybie źródłowym.'); }
  if (data?.version !== 1 || typeof data.id !== 'string' || !data.id || !Array.isArray(data.enemies)
      || !data.enemies.every(validEnemy) || new Set(data.enemies.map((e) => e.id)).size !== data.enemies.length) {
    throw new Error('Nieprawidłowy format danych potyczki. Sprawdź blok w trybie źródłowym.');
  }
  for (const enemy of data.enemies) {
    enemy.token ??= '';
    enemy.persistentDamage ??= [];
    if (typeof enemy.statuses === 'string') {
      const match = /^Persistent Damage\s+(\S+)\s+([^,;]+)$/i.exec(enemy.statuses.trim());
      if (match && /^(?:\d+|\d+d\d+(?:[+-]\d+)?)$/i.test(match[1])) {
        enemy.persistentDamage.push({ type: match[2].trim(), value: match[1] });
        enemy.statuses = [];
      }
    } else {
      enemy.statuses = enemy.statuses.filter((entry) => {
        if (entry.name !== 'Persistent Damage') return true;
        const match = /^(\S+)\s+(.+)$/.exec(entry.value.trim());
        if (!match) return true;
        enemy.persistentDamage.push({ type: match[2], value: match[1] });
        return false;
      });
    }
  }
  return data;
}

// Walk Markdown fences, including other languages, so an example nested inside a
// longer fence never becomes a writable encounter. Offsets refer to note text.
function locateEncounter(text, id) {
  let open = null;
  let match = null;
  const lines = /[^\n]*\n|[^\n]+$/g;
  for (const line of text.matchAll(lines)) {
    const raw = line[0];
    const value = raw.replace(/\r?\n$/, '');
    const fence = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(value);
    if (!fence) continue;
    const [, indent, marker, info] = fence;
    if (!open) {
      if (marker[0] === '`' && info.includes('`')) continue;
      open = { indent, marker, tracked: info.trim() === LANGUAGE, from: line.index + raw.length, eol: raw.endsWith('\r\n') ? '\r\n' : '\n' };
    } else if (marker[0] === open.marker[0] && marker.length >= open.marker.length && !info.trim()) {
      if (open.tracked) {
        const source = text.slice(open.from, line.index);
        let candidate;
        try { candidate = JSON.parse(source); } catch { /* An unrelated block can be unfinished. */ }
        if (candidate?.id === id) {
          if (match) throw new Error('Dwie tabele mają ten sam identyfikator. Wstaw nową tabelę poleceniem wtyczki.');
          match = { ...open, to: line.index, data: readEncounter(source) };
        }
      }
      open = null;
    }
  }
  if (!match) throw new Error('Nie znaleziono tej potyczki w notatce. Otwórz ponownie jej podgląd.');
  return match;
}

function serialize(data, indent = '', eol = '\n') {
  return JSON.stringify(data, null, 2).split('\n').map((line) => indent + line).join(eol) + eol;
}

module.exports = { LANGUAGE, createEncounter, createEnemy, readEncounter, locateEncounter, serialize };
