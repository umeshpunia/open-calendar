import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, weekday } from './check.mjs';
import { build, fold, ics } from './build.mjs';
import { appData, load } from './load.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const good = () => ({
  states: { 'IN-HR': { en: 'Haryana' } },
  names: { en: { 'republic-day': 'Republic Day', holi: 'Holi' }, hi: { holi: 'होली' } },
  lists: [{ file: 'data/2027/IN-HR.yaml', year: '2027', code: 'IN-HR', body: {
    state: 'IN-HR', year: 2027,
    order: { number: '1', date: '2026-12-16', issued_by: 'HR Department', read_from: 'https://example.org/a', checked: 'copy' },
    holidays: [
      { date: '2027-01-26', day: 'Tue', name: 'republic-day', type: 'public' },
      { date: '2027-03-23', day: 'Tue', name: 'holi', type: 'public' },
    ],
  } }],
});
const broken = (change) => { const d = good(); change(d.lists[0].body, d); return check(d).errors.join('\n'); };

test('a correct file passes, and missing translations are only a note', () => {
  const r = check(good());
  assert.deepEqual(r.errors, []);
  assert.match(r.notes.join(), /hi\.yaml: 1 of 2/);
});
test('real dates only', () => {
  assert.equal(weekday('2027-02-29'), null);
  assert.equal(weekday('2028-02-29'), 'Tue');
  assert.equal(weekday('26-01-2027'), null);
  assert.match(broken((b) => { b.holidays[0].date = '2027-02-30'; }), /not a real date/);
});
test('mistakes are named', () => {
  assert.match(broken((b) => { b.holidays[0].day = 'Mon'; }), /is a Tue, not "Mon"/);
  assert.match(broken((b) => { b.holidays.reverse(); }), /January to December/);
  assert.match(broken((b) => { b.holidays.push({ ...b.holidays[1] }); }), /listed twice/);
  assert.match(broken((b) => { b.holidays[0].name = 'nope'; }), /not in data\/names\/en\.yaml/);
  assert.match(broken((b) => { b.holidays[0].type = 'x'; }), /"type" must be/);
  assert.match(broken((b) => { delete b.order.read_from; }), /read_from/);
  assert.match(broken((b) => { b.order.read_from = 'http://example.org'; }), /read_from/);
  assert.match(broken((b) => { b.order.checked = 'official'; }), /needs "official_url"/);
  assert.match(broken((b) => { b.state = 'IN-UP'; }), /same as the file name/);
  assert.match(broken((b, d) => { d.names.hi.x = 'y'; }), /"x" is not in/);
  assert.match(broken((b, d) => { d.names.en.extra = 'Extra'; }), /not used/);
  assert.match(broken((b, d) => { d.lists[0].body = null; }), /empty/);
});
test('calendar lines stay under 75 bytes and keep every letter', () => {
  const line = `SUMMARY:${'भगत सिंह, राजगुरु और सुखदेव शहीदी दिवस '.repeat(4)}`;
  const f = fold(line);
  for (const l of f.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75);
  assert.equal(f.replaceAll('\r\n ', ''), line);
});
test('an all-day event ends on the next day', () => {
  const s = ics({ title: 'A, b', lang: 'en', code: 'IN', stamp: '2026-12-01', rows: [{ date: '2027-12-31', id: 'x', title: 'X; y' }] });
  assert.match(s, /DTSTART;VALUE=DATE:20271231\r\nDTEND;VALUE=DATE:20280101/);
  assert.match(s, /SUMMARY:X\\; y/);
});
test('the real data builds, and every link inside the site works', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'khula-'));
  build(root, out);
  const pages = fs.readdirSync(out, { recursive: true }).filter((f) => f.endsWith('.html'));
  assert.equal(pages.length, 2 * (1 + load(root).lists.length));
  for (const p of pages) {
    const html = fs.readFileSync(path.join(out, p), 'utf8');
    assert.ok(!/undefined|\{\w+\}<|\[object/.test(html.replace(/<script>[\s\S]*?<\/script>/g, '')), p);
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      if (!href.startsWith('https:')) assert.ok(fs.existsSync(path.join(out, path.dirname(p), href)), `${p} -> ${href}`);
    }
  }
  fs.rmSync(out, { recursive: true });
});
test('the app has the newest data', () => {
  assert.equal(fs.readFileSync(path.join(root, 'app/assets/data.json'), 'utf8'), appData(load(root)), 'run "npm run build" and commit app/assets/data.json');
});
