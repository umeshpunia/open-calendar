// Reads the YAML files. Used by the checker and by the build.
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

// JSON_SCHEMA keeps dates as plain text, so "2027-02-30" is not silently changed.
export function read(file) {
  try {
    return yaml.load(fs.readFileSync(file, 'utf8'), { schema: yaml.JSON_SCHEMA });
  } catch (e) {
    throw new Error(`${path.relative(process.cwd(), file)}\n${e.message}`);
  }
}

export function load(root) {
  const data = path.join(root, 'data');
  const names = {};
  for (const f of fs.readdirSync(path.join(data, 'names')).sort()) {
    if (f.endsWith('.yaml')) names[f.slice(0, -5)] = read(path.join(data, 'names', f)) ?? {};
  }
  const lists = [];
  for (const year of fs.readdirSync(data).filter((d) => /^\d{4}$/.test(d)).sort()) {
    const codes = fs.readdirSync(path.join(data, year)).filter((f) => f.endsWith('.yaml')).map((f) => f.slice(0, -5)).sort();
    for (const code of codes) {
      const file = `data/${year}/${code}.yaml`;
      lists.push({ file, year, code, body: read(path.join(root, file)) });
    }
  }
  const languages = fs.readdirSync(path.join(root, 'site/text')).filter((f) => f.endsWith('.yaml')).map((f) => f.slice(0, -5)).sort();
  return { states: read(path.join(data, 'states.yaml')), words: read(path.join(data, 'words.yaml')) ?? {}, names, lists, languages };
}

// Everything the app needs, in one file, so that it works without internet.
export function appData({ states, words, names, lists }) {
  return JSON.stringify({
    names,
    words,
    lists: lists.map(({ code, year, body }) => ({ code, year: +year, state: states[code], order: body.order, holidays: body.holidays })),
  }, null, 1) + '\n';
}
