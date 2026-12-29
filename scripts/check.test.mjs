import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, weekday } from './check.mjs';
import { build, esc, fold, ics } from './build.mjs';
import { appData, load } from './load.mjs';
import { moonAngle, moonOn } from '../site/moon.mjs';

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
test('a text missing in a language of the website is an error', () => {
  const site = (change) => broken((b, d) => {
    d.languages = ['en', 'hi'];
    d.states['IN-HR'].hi = 'हरियाणा';
    d.names.hi['republic-day'] = 'गणतंत्र दिवस';
    d.words = { 'HR Department': { hi: 'मानव संसाधन विभाग' } };
    change(b, d);
  });
  assert.equal(site(() => {}), '');
  assert.match(site((b) => { b.holidays[0].only_for = 'Banks'; }), /"Banks" has no "hi" text in data\/words\.yaml/);
  assert.match(site((b) => { b.order.number = 'not found yet'; }), /order number "not found yet" has no "hi"/);
  assert.match(site((b, d) => { d.words = {}; }), /issued by "HR Department" has no "hi"/);
  assert.match(site((b, d) => { delete d.names.hi.holi; }), /hi\.yaml: "holi" is missing/);
  assert.match(site((b, d) => { delete d.states['IN-HR'].hi; }), /IN-HR has no "hi" name/);
  assert.match(site((b, d) => { d.words.Extra = { hi: 'x' }; }), /"Extra" is not used/);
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
      if (href.startsWith('data:')) continue;
      if (href.startsWith('#')) { assert.ok(html.includes(` id="${href.slice(1)}"`), `${p} -> ${href}`); continue; }
      if (!href.startsWith('https:')) assert.ok(fs.existsSync(path.join(out, path.dirname(p), href)), `${p} -> ${href}`);
    }
  }
  // No English is left in the Hindi pages, apart from order numbers and a few names.
  for (const p of pages.filter((f) => !f.startsWith('en'))) {
    let words = fs.readFileSync(path.join(out, p), 'utf8').replace(/<(script|style|head)[^]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');
    for (const x of load(root).lists) words = words.replaceAll(esc(x.body.order.number), '');
    assert.equal(words.replace(/GitHub|JSON|English/g, '').match(/[A-Za-z]{2,}/)?.[0], undefined, p);
    // A note never stands twice on the same day.
    for (const [day] of fs.readFileSync(path.join(out, p), 'utf8').matchAll(/<li id="d[^]*?<\/li>/g)) {
      const small = [...day.matchAll(/class="small">([^<]+)</g)].map((m) => m[1]);
      assert.equal(new Set(small).size, small.length, `${p}: ${small}`);
    }
  }
  // Nothing may load from another site: no fonts, scripts, pictures or counters.
  for (const p of [...pages, 'style.css']) {
    const s = fs.readFileSync(path.join(out, p), 'utf8');
    assert.ok(!/<(script|img|iframe)[^>]*\ssrc=|@import|url\(["']?(https?:|\/\/)|<link[^>]+stylesheet[^>]+href="https?:/.test(s), p);
  }
  // A list that was not read in the order says so on its own page and beside the date on the front page.
  const front = fs.readFileSync(path.join(out, 'en/index.html'), 'utf8');
  const states = JSON.parse(front.match(/var states = (.+);\n/)[1]);
  for (const x of load(root).lists) {
    const list = states.find((s) => s.code === x.code).lists.find((y) => y.year === x.year);
    assert.equal(Boolean(list.warn), x.body.order.checked !== 'official', x.code);
    const page = fs.readFileSync(path.join(out, 'en', list.page), 'utf8');
    assert.equal(page.includes('class="warn"'), Boolean(list.warn), x.code);
    // Every ring in the year view has a number and a name in words.
    const rings = [...page.matchAll(/<a href="#d(\d\d-\d\d)">.*?<b>(\d+)<\/b><span class="read"> [^<]+<\/span><\/a>/g)];
    assert.deepEqual(rings.map((r) => `${x.year}-${r[1]}`), list.days.map((d) => d[0]), x.code);
  }
  fs.rmSync(out, { recursive: true });
});
test('the drawn moon matches the 2027 new and full moons', () => {
  // US Naval Observatory, Universal Time: https://aa.usno.navy.mil/calculated/moon/phases?year=2027
  const news = ['01-07T20:24', '02-06T15:56', '03-08T09:29', '04-06T23:51', '05-06T10:58', '06-04T19:40', '07-04T03:02', '08-02T10:05', '08-31T17:41', '09-30T02:36', '10-29T13:36', '11-28T03:24', '12-27T20:12'];
  const fulls = ['01-22T12:17', '02-20T23:23', '03-22T10:44', '04-20T22:27', '05-20T10:59', '06-19T00:44', '07-18T15:45', '08-17T07:29', '09-15T23:03', '10-15T13:47', '11-14T03:26', '12-13T16:09'];
  const off = (t, want) => Math.abs(((moonAngle(Date.parse(`2027-${t}Z`)) - want + 540) % 360) - 180);
  for (const t of news) assert.ok(off(t, 0) < 0.5, `new ${t}: ${off(t, 0)}`);
  for (const t of fulls) assert.ok(off(t, 180) < 0.5, `full ${t}: ${off(t, 180)}`);
  assert.equal(moonOn('2027-10-29'), 0);
  assert.equal(moonOn('2027-03-22'), 15);
});
test('the app has the newest data', () => {
  assert.equal(fs.readFileSync(path.join(root, 'app/assets/data.json'), 'utf8'), appData(load(root)), 'run "npm run build" and commit app/assets/data.json');
});
