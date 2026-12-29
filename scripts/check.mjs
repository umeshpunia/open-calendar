// Checks every data file and explains each mistake in plain words.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from './load.mjs';

export const TYPES = ['public', 'weekend', 'state', 'bank', 'optional'];
export const CHECKED = ['official', 'copy', 'news'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LIST_KEYS = ['state', 'year', 'order', 'holidays'];
const ORDER_KEYS = ['number', 'date', 'issued_by', 'official_url', 'read_from', 'checked', 'note'];
const ROW_KEYS = ['date', 'day', 'name', 'type', 'moon', 'only_for', 'note'];

const isUrl = (v) => {
  try { return typeof v === 'string' && new URL(v).protocol === 'https:' && !/\s/.test(v); } catch { return false; }
};
const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function weekday(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date ?? '');
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.toISOString().slice(0, 10) === date ? DAYS[d.getUTCDay()] : null;
}

// "languages" are the languages of the website. A word missing in one of them would show up in English there.
export function check({ states, words = {}, names, lists, languages = [] }) {
  const errors = [];
  const notes = [];
  const en = names.en ?? {};
  const used = new Set();
  const usedWords = new Set();
  const others = languages.filter((l) => l !== 'en');
  const help = 'If you do not know that language, say so in your pull request and somebody will add it';

  for (const { file, year, code, body } of lists) {
    const say = (msg) => errors.push(`${file}: ${msg}`);
    if (!isObject(body)) { say('the file is empty or not a list of "key: value" lines'); continue; }
    for (const k of Object.keys(body)) if (!LIST_KEYS.includes(k)) say(`unknown line "${k}"`);
    if (!states[code]) say(`"${code}" is not in data/states.yaml`);
    if (body.state !== code) say(`"state" must be ${code}, the same as the file name`);
    if (String(body.year) !== year) say(`"year" must be ${year}, the same as the folder`);

    const o = isObject(body.order) ? body.order : {};
    for (const k of Object.keys(o)) if (!ORDER_KEYS.includes(k)) say(`unknown line "${k}" under order`);
    for (const k of ['number', 'issued_by']) if (!isText(o[k])) say(`order needs "${k}"`);
    if (!/^\d{4}-\d{2}(-\d{2})?$/.test(o.date ?? '')) say('order needs "date" as 2026-12-16 (or 2026-12 when the day is unknown)');
    if (!isUrl(o.read_from)) say('order needs "read_from": the https link of the page or PDF where you read the list');
    if ('official_url' in o && !isUrl(o.official_url)) say('"official_url" must be an https link');
    if (!CHECKED.includes(o.checked)) say(`"checked" must be one of ${CHECKED.join(', ')}`);
    if (o.checked === 'official' && !isUrl(o.official_url)) say('"checked: official" needs "official_url"');

    if (!Array.isArray(body.holidays) || body.holidays.length === 0) { say('no holidays listed'); continue; }
    const needWord = (text, where) => {
      if (!isText(text)) return;
      usedWords.add(text);
      for (const l of others) if (!isText(words[text]?.[l])) say(`${where}"${text}" has no "${l}" text in data/words.yaml. ${help}`);
    };
    needWord(o.issued_by, 'issued by ');
    if (isText(o.number) && !/\d/.test(o.number)) needWord(o.number, 'order number ');
    for (const l of others) if (states[code] && !isText(states[code][l])) say(`${code} has no "${l}" name in data/states.yaml. ${help}`);
    const seen = new Set();
    let last = '';
    body.holidays.forEach((h, i) => {
      const where = `holiday ${i + 1} (${h?.date ?? 'no date'} ${h?.name ?? 'no name'})`;
      if (!isObject(h)) { say(`holiday ${i + 1} is not written as "key: value" lines`); return; }
      for (const k of Object.keys(h)) if (!ROW_KEYS.includes(k)) say(`${where}: unknown line "${k}"`);
      const day = weekday(h.date);
      if (!day) say(`${where}: "${h.date}" is not a real date, write it as ${year}-01-26`);
      else {
        if (!h.date.startsWith(year)) say(`${where}: the date is not in ${year}`);
        if (h.day !== day) say(`${where}: ${h.date} is a ${day}, not "${h.day}". Check the date in the order`);
        if (h.date < last) say(`${where}: dates must go from January to December`);
        last = h.date;
      }
      if (!(h.name in en)) say(`${where}: "${h.name}" is not in data/names/en.yaml, add it there first`);
      if (!TYPES.includes(h.type)) say(`${where}: "type" must be one of ${TYPES.join(', ')}`);
      if ('moon' in h && h.moon !== true) say(`${where}: write "moon: true" or leave the line out`);
      for (const k of ['only_for', 'note']) if (k in h && !isText(h[k])) say(`${where}: "${k}" is empty`);
      if ('only_for' in h) needWord(h.only_for, `${where}: `);
      const key = `${h.date} ${h.name}`;
      if (seen.has(key)) say(`${where}: listed twice`);
      seen.add(key);
      used.add(h.name);
    });
  }

  for (const [lang, table] of Object.entries(names)) {
    const file = `data/names/${lang}.yaml`;
    if (!/^[a-z]{2,3}$/.test(lang)) errors.push(`${file}: the file name must be a language code such as hi, ta or mai`);
    if (!isObject(table)) { errors.push(`${file}: the file is empty`); continue; }
    for (const [k, v] of Object.entries(table)) {
      if (!(k in en)) errors.push(`${file}: "${k}" is not in data/names/en.yaml`);
      if (!isText(v)) errors.push(`${file}: "${k}" has no name`);
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(k)) errors.push(`${file}: "${k}" may only use small letters, digits and hyphens`);
    }
    const missing = Object.keys(en).filter((k) => !(k in table));
    if (others.includes(lang)) for (const k of missing) errors.push(`${file}: "${k}" is missing, and the website is in this language. ${help}`);
    else if (missing.length) notes.push(`${file}: ${missing.length} of ${Object.keys(en).length} names still to translate`);
  }
  for (const k of Object.keys(en)) if (!used.has(k)) errors.push(`data/names/en.yaml: "${k}" is not used in any list`);
  for (const k of Object.keys(words)) if (!usedWords.has(k)) errors.push(`data/words.yaml: "${k}" is not used in any list`);
  return { errors, notes };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  let data;
  try { data = load(root); } catch (e) {
    console.error(`A file could not be read. Usually a space or a quote is wrong.\n${e.message}`);
    process.exit(1);
  }
  const { errors, notes } = check(data);
  notes.forEach((n) => console.log(`note: ${n}`));
  if (errors.length) {
    errors.forEach((e) => console.error(`ERROR ${e}`));
    console.error(`\n${errors.length} thing(s) to fix.`);
    process.exit(1);
  }
  const rows = data.lists.reduce((n, l) => n + l.body.holidays.length, 0);
  console.log(`All good: ${data.lists.length} lists, ${rows} holidays, ${Object.keys(data.names).length} languages.`);
}
