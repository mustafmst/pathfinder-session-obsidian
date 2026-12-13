const { getLanguage, moment } = require('obsidian');
const messages = require('./messages');

// Older Obsidian versions expose the active locale through Moment.
const locale = getLanguage?.() || moment?.locale() || 'en';
const language = locale.toLowerCase().split(/[-_]/)[0];
const dictionary = messages[language] ?? messages.eng;

function t(key, values = {}) {
  const template = dictionary[key] ?? messages.eng[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (placeholder, name) => values[name] ?? placeholder);
}

module.exports = { t };
