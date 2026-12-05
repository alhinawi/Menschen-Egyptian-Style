#!/usr/bin/env node
// Inspect and edit the bundled unreviewed machine-translation layer.
//   node scripts/unreviewed-translations.cjs count
//   node scripts/unreviewed-translations.cjs list [filter]
//   node scripts/unreviewed-translations.cjs remove "<german text>"
// Removing a key is what you do after the reviewed Arabic exists in a curated
// dictionary; the curated entry then wins and the machine text is gone.
const fs = require('node:fs');
const path = require('node:path');
const FILE = path.join(__dirname, '..', 'src', 'meanings', 'unreviewed-machine-ar.json');
const key = text => text.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');
const read = () => JSON.parse(fs.readFileSync(FILE, 'utf8'));
const save = layer => {
  const entries = Object.keys(layer.entries).sort((a, b) => a.localeCompare(b, 'de'));
  layer.entries = Object.fromEntries(entries.map(k => [k, layer.entries[k]]));
  fs.writeFileSync(FILE, JSON.stringify(layer, null, 0) + '\n');
};
const [cmd, ...rest] = process.argv.slice(2);
const layer = read();
const total = Object.keys(layer.entries).length;
if (cmd === 'count') {
  console.log(JSON.stringify({entries: total, providers: layer.provider, generatedAt: layer.generatedAt}));
} else if (cmd === 'list') {
  const filter = (rest.join(' ') || '').toLocaleLowerCase('de');
  const rows = Object.entries(layer.entries).filter(([k]) => !filter || k.includes(filter));
  for (const [k, v] of rows) console.log(JSON.stringify([k, v]));
  console.log('matched', rows.length, 'of', total);
} else if (cmd === 'remove') {
  const text = rest.join(' ');
  if (!text) { console.error('usage: remove "<german text>"'); process.exit(2); }
  const k = key(text);
  if (!(k in layer.entries)) { console.error('no such entry:', k); process.exit(1); }
  delete layer.entries[k];
  save(layer);
  console.log('removed', JSON.stringify(k), 'remaining', Object.keys(layer.entries).length);
} else {
  console.error('usage: count | list [filter] | remove "<german text>"');
  process.exit(2);
}
