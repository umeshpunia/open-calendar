// Turns the YAML files into the website, JSON files and phone calendar files in dist/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appData, load, read } from './load.mjs';
import { check } from './check.mjs';
import { moonOn, moonPath } from '../site/moon.mjs';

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
const icon = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-11 -11 22 22"><circle r="11" fill="#1d3167"/><path fill="#fff6dc" d="M0-8A8 8 0 0 1 0 8A3 8 0 0 0 0-8Z"/></svg>')}`;
// Thirty small moons, drawn once in each page and then reused.
const moons = `<svg width="0" height="0" class="sprite" aria-hidden="true"><defs>${Array.from({ length: 30 }, (_, i) => `<g id="m${i}"><circle r="10" class="dark"/><path d="${moonPath(i)}" class="lit"/></g>`).join('')}</defs></svg>`;
const moon = (date) => `<svg viewBox="-10 -10 20 20" aria-hidden="true"><use href="#m${moonOn(date)}"/></svg>`;
const roofs = `<svg class="roofs" viewBox="0 0 1200 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<g class="far"><path d="M0 190V96h70V70h60v26h50V58h96v38h244V74h120v22h60V50h70v46h276V66h94v30h60v94Z"/><circle cx="372" cy="66" r="34"/><circle cx="402" cy="80" r="26"/><circle cx="344" cy="84" r="24"/><path d="M612 40h52v24h-52zM618 60h6v20h-6zM652 60h6v20h-6zM905 60h9v50h-9z"/><circle cx="909" cy="50" r="40"/><circle cx="942" cy="68" r="28"/><circle cx="876" cy="70" r="27"/></g>
<path class="near" d="M0 190v-54h120v-22h90v22h150v-16h100v16h170v-30h110v30h130v-14h90v14h110v-24h80v24h150v55Z"/>
<path class="lamp" d="M150 134h16v20h-16zM182 134h16v20h-16zM670 122h16v22h-16zM706 122h16v22h-16zM1010 128h16v20h-16z"/></svg>`;
const inline = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const moonCode = (root) => fs.readFileSync(path.join(root, 'site/moon.mjs'), 'utf8').replace(/^\/\/.*\n/gm, '').replaceAll('export ', '');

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
  for (const f of fs.readdirSync(path.join(root, 'site/fonts'))) write(`fonts/${f}`, fs.readFileSync(path.join(root, 'site/fonts', f)));
  write('.nojekyll', '');

  const nameOf = (id, l) => data.names[l]?.[id] ?? data.names.en[id];
  const wordOf = (s, l) => data.words[s]?.[l] ?? s;
  const stateOf = (code, l) => data.states[code][l] ?? data.states[code].en;
  const projectName = (l) => project.name[l] ?? project.name.en;
  const repo = `https://github.com/${project.repo}`;
  const pageOf = (x) => `${slug(data.states[x.code].en)}-${x.year}`;
  const daysOff = (x) => new Set(x.body.holidays.filter((h) => OFF.includes(h.type)).map((h) => h.date)).size;
  const byDate = (rows) => [...rows.reduce((m, h) => m.set(h.date, [...(m.get(h.date) ?? []), h]), new Map())];

  // JSON
  write('api/v1/index.json', JSON.stringify({
    lists: data.lists.map((x) => ({ state: x.code, year: +x.year, names: data.states[x.code], url: `${x.year}/${x.code}.json` })),
  }, null, 1));
  for (const x of data.lists) {
    write(`api/v1/${x.year}/${x.code}.json`, JSON.stringify({
      state: x.code, year: +x.year, names: data.states[x.code], order: x.body.order,
      holidays: x.body.holidays.map((h) => ({ ...h, ...(h.only_for && { only_for_names: { en: h.only_for, ...data.words[h.only_for] } }), names: Object.fromEntries(Object.keys(data.names).filter((l) => data.names[l][h.name]).map((l) => [l, data.names[l][h.name]])) })),
    }, null, 1));
  }

  for (const l of langs) {
    const t = text[l];
    const base = l === 'hi' ? '' : `${l}/`;
    const dayMonth = (d) => `${+d.slice(8)} ${t.months[+d.slice(5, 7) - 1]}`;
    const longDate = (d) => `${dayMonth(d)} ${d.slice(0, 4)}`;
    const notesOf = (h) => [
      h.type !== 'public' && h.type !== 'optional' && !(h.type === 'bank' && h.only_for) && t[`type_${h.type}`],
      h.only_for && fill(t.only_for, { who: wordOf(h.only_for, l) }),
      h.moon && t.moon,
    ].filter(Boolean);
    // Shared by both pages: how long until a date, counted in India's days wherever the reader is.
    const clock = `var now = new Date(Date.now() + 198e5).toISOString().slice(0, 10);
  function left(d) { var n = Math.round((Date.parse(d) - Date.parse(now)) / 864e5); return n === 0 ? ${inline(t.today)} : n === 1 ? ${inline(t.tomorrow)} : ${inline(t.days_left)}.replace('{n}', n); }`;

    const layout = ({ title, desc, sky, ground, script, file }) => {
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
<meta name="theme-color" content="#8fc3ea" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0d1f4d" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${icon}">
<link rel="stylesheet" href="${up}style.css">
</head>
<body>
${moons}
<div class="sky">
<header class="wrap"><a class="name" href="${up}${base}index.html">${esc(projectName(l))}</a><nav>${others}</nav></header>
<main>
${sky(up)}
</main>
${roofs}
</div>
<div class="ground"><div class="wrap">
${ground(up)}
<footer><p>${esc(t.free)}</p><p><a href="${repo}">${esc(t.code)}</a></p></footer>
</div></div>
<script>
(function () {
  ${clock}
  ${script}
})();
</script>
</body>
</html>
`);
    };

    // ----- front page -----
    const have = [...new Set(data.lists.map((x) => x.code))];
    const ids = [...new Set(data.lists.flatMap((x) => x.body.holidays.map((h) => h.name)))];
    const notes = [];
    const note = (s) => { if (!notes.includes(s)) notes.push(s); return notes.indexOf(s); };
    const states = have.map((code) => ({
      code, name: stateOf(code, l),
      lists: data.lists.filter((x) => x.code === code).map((x) => ({
        page: `${pageOf(x)}/index.html`, year: x.year,
        all: fill(t.whole_year, { n: daysOff(x), year: x.year }),
        warn: x.body.order.checked === 'official' ? '' : t[`checked_${x.body.order.checked}`],
        // [date, [names], [notes]]
        days: byDate(x.body.holidays.filter((h) => OFF.includes(h.type))).map(([d, hs]) => [d, hs.map((h) => ids.indexOf(h.name)), [...new Set(hs.flatMap(notesOf).map(note))]]),
      })),
    }));
    layout({
      file: `${base}index.html`,
      title: `${projectName(l)}: ${t.tagline}`,
      desc: t.tagline,
      sky: () => `<div class="wrap front">
<h1>${esc(t.tagline)}</h1>
<div class="pick"><p id="choose">${esc(t.choose)}</p>
<ul class="tabs" aria-labelledby="choose">${states.map((s) => `<li><a href="${s.lists.at(-1).page}">${esc(s.name)}</a></li>`).join('')}</ul></div>
<div class="next" hidden>
<div aria-live="polite">
<p class="where"></p>
<p class="date"></p>
<h2></h2>
<p class="when"></p>
<p class="may"></p>
<p class="warn"></p>
</div>
<p><a class="all" href="${states[0].lists.at(-1).page}"></a></p>
</div>
<figure hidden><svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="10" class="dark"/><path class="lit"/><g class="marks"><circle cx="3" cy="-4" r="1.9"/><circle cx="6" cy="1.5" r="1.1"/><circle cx="2.2" cy="4.2" r="1.5"/><circle cx="-3.5" cy="-2" r="1.6"/><circle cx="-5" cy="4" r="1.2"/><circle cx="5.6" cy="5.4" r=".7"/><circle cx="-.6" cy="7.3" r=".8"/></g></svg><figcaption>${esc(t.moon_drawn_one)}</figcaption></figure>
</div>`,
      ground: () => `<h2>${esc(t.missing_title)}</h2>
<p>${esc(t.missing)} <a href="${repo}/blob/main/CONTRIBUTING.md">${esc(t.add_state)}</a></p>
<p class="missing">${Object.keys(data.states).filter((c) => !have.includes(c)).map((c) => esc(stateOf(c, l))).join(', ')}</p>`,
      script: `${moonCode(root).trim().replaceAll('\n', '\n  ')}
  var states = ${inline(states)};
  var names = ${inline(ids.map((id) => nameOf(id, l)))}, notes = ${inline(notes)};
  var months = ${inline(t.months)}, week = ${inline(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => t.days[d]))};
  var $ = function (s) { return document.querySelector(s); }, box = $('.next'), pick = $('.pick'), tabs = $('.tabs');
  var saved = null;
  try { saved = localStorage.getItem('state'); } catch (e) { /* storage is off */ }

  var select = document.createElement('select');
  select.setAttribute('aria-labelledby', 'choose');
  var buttons = states.map(function (s, i) {
    select.add(new Option(s.name, i));
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = s.name;
    b.onclick = function () { show(i, true); };
    var a = tabs.children[i].firstChild;
    a.replaceWith(b);
    return b;
  });
  select.onchange = function () { show(+select.value, true); };
  pick.append(select);
  pick.classList.add('ready');

  function put(sel, words) { var e = $(sel); e.textContent = words; e.hidden = !words; }
  function show(i, keep) {
    var s = states[i], list = s.lists[s.lists.length - 1], day = null;
    s.lists.some(function (x) { day = x.days.find(function (d) { return d[0] >= now; }); if (day) list = x; return day; });
    buttons.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i); });
    select.value = i;
    put('.where', (day ? ${inline(t.next_in)} : ${inline(t.year_over)}).replace('{state}', s.name).replace('{year}', list.year));
    var date = day && day[0];
    put('.date', day ? +date.slice(8) + ' ' + months[date.slice(5, 7) - 1] : '');
    var h = $('.next h2');
    h.replaceChildren();
    (day ? day[1] : []).forEach(function (n) { var e = document.createElement('span'); e.textContent = names[n]; h.append(e, ' '); });
    h.hidden = !day;
    h.className = day && day[1].length > 1 ? 'many' : '';
    put('.when', day ? week[new Date(date).getUTCDay()] + ', ' + left(date) : '');
    put('.may', day ? day[2].map(function (n) { return notes[n]; }).join('. ') : '');
    put('.warn', list.warn);
    $('.all').href = list.page;
    $('.all').textContent = list.all;
    box.hidden = false;
    $('figure').hidden = !day;
    if (day) $('figure .lit').setAttribute('d', moonPath(moonOn(date)));
    if (keep) try { localStorage.setItem('state', s.code); } catch (e) { /* storage is off */ }
  }
  show(Math.max(0, states.findIndex(function (s) { return s.code === saved; })));`,
    });

    // ----- a page for each state and year -----
    for (const x of data.lists) {
      const state = stateOf(x.code, l);
      const title = fill(t.holidays_title, { state, year: x.year });
      const o = x.body.order;
      const main = byDate(x.body.holidays.filter((h) => h.type !== 'optional'));
      const optional = x.body.holidays.filter((h) => h.type === 'optional');
      const closed = new Map(byDate(x.body.holidays.filter((h) => OFF.includes(h.type))));
      const inMonth = (i) => ([d]) => +d.slice(5, 7) === i + 1;
      const year = t.months.map((m, i) => {
        const days = new Date(Date.UTC(+x.year, i + 1, 0)).getUTCDate();
        const cells = Array.from({ length: days }, (_, k) => {
          const d = `${x.year}-${String(i + 1).padStart(2, '0')}-${String(k + 1).padStart(2, '0')}`;
          const hs = closed.get(d);
          return hs ? `<a href="#d${d.slice(5)}">${moon(d)}<b>${k + 1}</b><span class="read"> ${esc(m)}: ${hs.map((h) => esc(nameOf(h.name, l))).join(', ')}</span></a>` : `<i>${moon(d)}</i>`;
        }).join('');
        return `<li><span class="m">${esc(m)}</span><div class="d">${cells}</div></li>`;
      }).join('\n');
      // A note that holds for every festival of the day is written once, below them.
      const dayRows = (hs) => {
        const small = (ns) => ns.map((n) => `<p class="small">${esc(n)}</p>`).join('');
        const shared = hs.length > 1 ? notesOf(hs[0]).filter((n) => hs.every((h) => notesOf(h).includes(n))) : [];
        return hs.map((h) => `<p class="what">${esc(nameOf(h.name, l))}</p>${small(notesOf(h).filter((n) => !shared.includes(n)))}`).join('') + small(shared);
      };
      const row = ([d, hs]) => `<li id="d${d.slice(5)}" data-date="${d}"${hs.some((h) => OFF.includes(h.type)) ? ' class="off"' : ''}>${moon(d)}<div><p class="day">${esc(dayMonth(d))}, ${esc(t.days[hs[0].day])}</p>${dayRows(hs)}</div></li>`;
      const list = t.months.map((m, i) => {
        const r = main.filter(inMonth(i));
        return r.length ? `<h2>${esc(m)}</h2>\n<ul class="days">\n${r.map(row).join('\n')}\n</ul>` : '';
      }).filter(Boolean).join('\n');
      const file = `${x.code.toLowerCase()}-${x.year}-${l}.ics`;
      write(`ics/${file}`, ics({
        title, lang: l, code: x.code, stamp: o.date.length === 7 ? `${o.date}-01` : o.date,
        rows: x.body.holidays.filter((h) => OFF.includes(h.type)).map((h) => ({
          date: h.date, id: h.name, title: nameOf(h.name, l),
          about: [h.only_for && fill(t.only_for, { who: wordOf(h.only_for, l) }), h.moon && t.moon].filter(Boolean).join('. '),
        })),
      }));
      layout({
        file: `${base}${pageOf(x)}/index.html`,
        title, desc: fill(t.page_desc, { state, year: x.year }),
        sky: (up) => `<div class="wrap">
<p><a class="back" href="../index.html">${esc(t.back)}</a></p>
<h1 class="big">${esc(title)}</h1>
<p class="${o.checked === 'official' ? 'fine' : 'warn'}">${esc(t[`checked_${o.checked}`])}</p>
<p class="soon" hidden></p>
<p><a class="button" href="${up}ics/${file}" download>${esc(t.to_calendar)}</a></p>
<p class="small">${esc(t.to_calendar_help)}</p>
<h2 class="yearhead">${esc(fill(t.year_view, { year: x.year }))}</h2>
<ol class="year">
${year}
</ol>
<p class="small">${esc(t.ring)} ${esc(t.moon_drawn)}</p>
${list}
</div>`,
        ground: (up) => `${optional.length ? `<h2>${esc(t.optional_title)}</h2>
<p>${esc(t.optional_help)}</p>
<ul class="optional">
${optional.map((h) => `<li><b>${esc(dayMonth(h.date))}</b><span>${esc(nameOf(h.name, l))}${notesOf(h).map((n) => `<span class="small">${esc(n)}</span>`).join('')}</span></li>`).join('\n')}
</ul>` : ''}
<section class="source"><h2>${esc(t.source)}</h2>
<p>${esc(fill(t.order, { number: wordOf(o.number, l), date: o.date.length === 7 ? `${t.months[+o.date.slice(5) - 1]} ${o.date.slice(0, 4)}` : longDate(o.date), by: wordOf(o.issued_by, l) }))}</p>
<ul>
${o.official_url ? `<li><a href="${esc(o.official_url)}" rel="nofollow">${esc(t.official)}</a></li>` : ''}
<li><a href="${esc(o.read_from)}" rel="nofollow">${esc(t.read_from)}</a></li>
<li><a href="${up}api/v1/${x.year}/${x.code}.json">${esc(t.json)}</a></li>
<li><a href="${repo}/issues/new?template=wrong-date.yml">${esc(t.wrong)}</a></li>
</ul></section>`,
        script: `var found = null;
  document.querySelectorAll('.days li').forEach(function (li) {
    if (li.dataset.date < now) li.classList.add('past');
    else if (!found && li.classList.contains('off')) found = li;
  });
  if (!found) return;
  var box = document.querySelector('.soon'), b = document.createElement('b');
  b.textContent = [].map.call(found.querySelectorAll('.what'), function (e) { return e.textContent; }).join(', ');
  box.append(${inline(t.next)} + ': ', b, ', ' + found.querySelector('.day').textContent + ', ' + left(found.dataset.date));
  box.hidden = false;`,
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
