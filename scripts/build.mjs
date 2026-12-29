// Turns the YAML files into the website, JSON files and phone calendar files in dist/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appData, load, read } from './load.mjs';
import { check } from './check.mjs';

const OFF = ['public', 'weekend', 'state']; // days that go into the phone calendar
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- phone calendar (.ics) ----------
const icsText = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
export function fold(line) { // a line may hold at most 75 bytes, without cutting a letter in half
  const out = [];
  let cur = '';
  let size = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (size + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; size = 0; }
    cur += ch; size += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}
export function ics({ title, lang, code, rows, stamp }) {
  const compact = (d) => d.replaceAll('-', '');
  const after = (d) => new Date(Date.parse(`${d}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Khula Calendar//Holidays//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${icsText(title)}`];
  for (const r of rows) {
    lines.push('BEGIN:VEVENT', `UID:${code}-${r.date}-${r.id}-${lang}@khula-calendar`, `DTSTAMP:${compact(stamp)}T000000Z`,
      `DTSTART;VALUE=DATE:${compact(r.date)}`, `DTEND;VALUE=DATE:${compact(after(r.date))}`, `SUMMARY:${icsText(r.title)}`);
    if (r.about) lines.push(`DESCRIPTION:${icsText(r.about)}`);
    lines.push('TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

// ---------- website ----------
export function build(root, out) {
  const data = load(root);
  const { errors } = check(data);
  if (errors.length) throw new Error(`Fix these first (npm run check):\n${errors.join('\n')}`);
  const project = JSON.parse(fs.readFileSync(path.join(root, 'project.json'), 'utf8'));
  const text = {};
  for (const f of fs.readdirSync(path.join(root, 'site/text'))) text[f.slice(0, -5)] = read(path.join(root, 'site/text', f));
  const langs = Object.keys(text).sort((a, b) => (a === 'hi' ? -1 : b === 'hi' ? 1 : a.localeCompare(b)));

  fs.rmSync(out, { recursive: true, force: true });
  const write = (file, body) => {
    const p = path.join(out, file);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, body);
  };
  write('style.css', fs.readFileSync(path.join(root, 'site/style.css')));
  write('.nojekyll', '');

  const nameOf = (id, l) => data.names[l]?.[id] ?? data.names.en[id];
  const stateOf = (code, l) => data.states[code][l] ?? data.states[code].en;
  const projectName = (l) => project.name[l] ?? project.name.en;
  const repo = `https://github.com/${project.repo}`;
  const pageOf = (x) => `${slug(data.states[x.code].en)}-${x.year}`;

  // JSON
  write('api/v1/index.json', JSON.stringify({
    lists: data.lists.map((x) => ({ state: x.code, year: +x.year, names: data.states[x.code], url: `${x.year}/${x.code}.json` })),
  }, null, 1));
  for (const x of data.lists) {
    write(`api/v1/${x.year}/${x.code}.json`, JSON.stringify({
      state: x.code, year: +x.year, names: data.states[x.code], order: x.body.order,
      holidays: x.body.holidays.map((h) => ({ ...h, name: h.name, names: Object.fromEntries(Object.keys(data.names).filter((l) => data.names[l][h.name]).map((l) => [l, data.names[l][h.name]])) })),
    }, null, 1));
  }

  for (const l of langs) {
    const t = text[l];
    const base = l === 'hi' ? '' : `${l}/`;
    const longDate = (d) => `${+d.slice(8)} ${t.months[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;
    const layout = ({ title, desc, body, file }) => {
      const up = '../'.repeat(file.split('/').length - 1);
      const plain = file.slice(base.length);
      const others = langs.filter((o) => o !== l).map((o) => `<a href="${up}${o === 'hi' ? '' : `${o}/`}${plain}" lang="${o}" hreflang="${o}">${esc(text[o].lang_name)}</a>`).join(' ');
      write(file, `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<link rel="stylesheet" href="${up}style.css">
</head>
<body>
<div class="wrap">
<header><a class="name" href="${up}${base}index.html">${esc(projectName(l))}</a><nav>${others}</nav></header>
<main>
${body(up)}
</main>
<footer><p>${esc(t.free)}</p><p><a href="${repo}">${esc(t.code)}</a></p></footer>
</div>
</body>
</html>
`);
    };

    const have = new Set(data.lists.map((x) => x.code));
    layout({
      file: `${base}index.html`,
      title: `${projectName(l)}: ${t.tagline}`,
      desc: t.tagline,
      body: () => `<h1>${esc(t.tagline)}</h1>
<h2>${esc(t.choose)}</h2>
<ul class="states">
${data.lists.map((x) => `<li><a href="${pageOf(x)}/index.html"><b>${esc(stateOf(x.code, l))}</b><span>${x.year}, ${esc(fill(t.count, { n: new Set(x.body.holidays.filter((h) => OFF.includes(h.type)).map((h) => h.date)).size }))}</span></a></li>`).join('\n')}
</ul>
<h2>${esc(t.missing_title)}</h2>
<p>${esc(t.missing)} <a href="${repo}/blob/main/CONTRIBUTING.md">${esc(t.add_state)}</a></p>
<p class="missing">${Object.keys(data.states).filter((c) => !have.has(c)).map((c) => esc(stateOf(c, l))).join(', ')}</p>`,
    });

    for (const x of data.lists) {
      const state = stateOf(x.code, l);
      const title = fill(t.holidays_title, { state, year: x.year });
      const o = x.body.order;
      const main = x.body.holidays.filter((h) => h.type !== 'optional');
      const optional = x.body.holidays.filter((h) => h.type === 'optional');
      const row = (h) => {
        const bits = [t.days[h.day]];
        if (h.type !== 'public' && h.type !== 'optional') bits.push(t[`type_${h.type}`]);
        if (h.only_for) bits.push(fill(t.only_for, { who: h.only_for }));
        if (h.moon) bits.push(t.moon);
        return `<li class="${h.type}" data-date="${h.date}"><span class="num">${+h.date.slice(8)}</span><span class="what"><b>${esc(nameOf(h.name, l))}</b><span>${bits.map(esc).join(' · ')}</span></span></li>`;
      };
      const byMonth = (rows) => t.months.map((m, i) => {
        const r = rows.filter((h) => +h.date.slice(5, 7) === i + 1);
        return r.length ? `<h3 class="month">${esc(m)}</h3>\n<ul class="days">\n${r.map(row).join('\n')}\n</ul>` : '';
      }).filter(Boolean).join('\n');
      const file = `${x.code.toLowerCase()}-${x.year}-${l}.ics`;
      write(`ics/${file}`, ics({
        title, lang: l, code: x.code, stamp: o.date.length === 7 ? `${o.date}-01` : o.date,
        rows: x.body.holidays.filter((h) => OFF.includes(h.type)).map((h) => ({
          date: h.date, id: h.name, title: nameOf(h.name, l),
          about: [h.only_for && fill(t.only_for, { who: h.only_for }), h.moon && t.moon].filter(Boolean).join('. '),
        })),
      }));
      layout({
        file: `${base}${pageOf(x)}/index.html`,
        title, desc: fill(t.page_desc, { state, year: x.year }),
        body: (up) => `<p><a href="../index.html">${esc(t.back)}</a></p>
<h1>${esc(title)}</h1>
<p class="lead">${esc(t[`checked_${o.checked}`])}</p>
<div class="actions"><a class="button" href="${up}ics/${file}" download>${esc(t.to_calendar)}</a><a href="${up}api/v1/${x.year}/${x.code}.json">${esc(t.json)}</a></div>
<p class="small">${esc(t.to_calendar_help)}</p>
<p class="next" hidden></p>
${byMonth(main)}
${optional.length ? `<h2>${esc(t.optional_title)}</h2>\n<p class="small">${esc(t.optional_help)}</p>\n${byMonth(optional)}` : ''}
<section class="source"><h2>${esc(t.source)}</h2>
<p>${esc(fill(t.order, { number: o.number, date: o.date.length === 7 ? `${t.months[+o.date.slice(5) - 1]} ${o.date.slice(0, 4)}` : longDate(o.date), by: o.issued_by }))}</p>
<p>${o.official_url ? `<a href="${esc(o.official_url)}" rel="nofollow">${esc(t.official)}</a> · ` : ''}<a href="${esc(o.read_from)}" rel="nofollow">${esc(t.read_from)}</a></p>
<p><a href="${repo}/issues/new?template=wrong-date.yml">${esc(t.wrong)}</a></p></section>
<script>
(function () {
  // India's date, wherever the reader is
  var now = new Date(Date.now() + 198e5).toISOString().slice(0, 10), box = document.querySelector('.next'), found = null;
  document.querySelectorAll('.days li').forEach(function (li) {
    if (li.dataset.date < now) li.classList.add('past');
    else if (!found && !li.classList.contains('optional') && !li.classList.contains('bank')) found = li;
  });
  if (!found) return;
  var d = found.dataset.date, m = ${JSON.stringify(t.months).replace(/</g, '\\u003c')};
  var b = document.createElement('b');
  b.textContent = found.querySelector('b').textContent;
  box.append((d === now ? ${JSON.stringify(t.today)} : ${JSON.stringify(t.next)}) + ': ', b, ', ' + +d.slice(8) + ' ' + m[+d.slice(5, 7) - 1]);
  box.hidden = false;
})();
</script>`,
      });
    }
  }
  return { lists: data.lists.length, langs };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  try {
    const r = build(root, path.join(root, 'dist'));
    fs.writeFileSync(path.join(root, 'app/assets/data.json'), appData(load(root)));
    console.log(`Built ${r.lists} lists in ${r.langs.join(' and ')} into dist/`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
