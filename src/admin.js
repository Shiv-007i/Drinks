import { db, ask, money, when, h } from './api.js';
import { FLAVORS } from './flavors.js';

const desk = document.querySelector('#desk'), out = document.querySelector('#out');
const STATUS = ['reserved', 'confirmed', 'shipped', 'cancelled'];
const says = (text, bad) => h('p', { role: 'status', class: bad ? 'error' : '' }, text);
let live = null;

function login(problem = '') {
  out.hidden = true;
  const err = says(problem, true);
  desk.replaceChildren(h('form', { onsubmit: async (e) => {
    e.preventDefault(); err.textContent = '';
    try { await ask(db.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)))); start(); } catch (x) { err.textContent = x.message; }
  } }, h('label', {}, 'Email', h('input', { type: 'email', name: 'email', autocomplete: 'username', required: true })),
  h('label', {}, 'Password', h('input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true })), err, h('button', { class: 'pill' }, 'Log in')));
}

async function draw(note = '') {
  const list = await ask(db.from('preorders').select('*, preorder_items(flavor_id, packs)').order('created_at', { ascending: false }).limit(500));
  const open = list.filter((o) => o.status !== 'cancelled'), sum = (f) => open.reduce((n, o) => n + f(o), 0);
  const change = (o) => async (e) => {
    e.target.disabled = true;
    try { await ask(db.rpc('set_preorder_status', { preorder: o.id, new_status: e.target.value })); await draw(`FC-${o.number} is now ${e.target.value}. The customer has been told.`); }
    catch (x) { await draw(x.message); }
  };
  desk.replaceChildren(
    h('p', { class: 'sums' }, h('span', {}, h('b', {}, String(open.length)), open.length === 1 ? 'preorder' : 'preorders'), h('span', {}, h('b', {}, String(sum((o) => o.preorder_items.reduce((n, i) => n + i.packs, 0)))), 'six-packs'), h('span', {}, h('b', {}, money(sum((o) => o.total_cents))), 'to collect when payments open')),
    says(note),
    list.length ? h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Preorders' }, h('table', {},
      h('thead', {}, h('tr', {}, ['Preorder', 'Cans', 'Customer', 'Ship to', 'Status'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, list.map((o) => { const a = o.ship_to; return h('tr', {},
        h('td', {}, h('strong', {}, `FC-${o.number}`), h('div', {}, when(o.created_at)), h('div', {}, money(o.total_cents))),
        h('td', {}, o.preorder_items.map((i) => h('div', {}, `${i.packs} × ${FLAVORS[i.flavor_id]?.name || i.flavor_id}`))),
        h('td', {}, h('div', {}, a.full_name), h('div', {}, o.email), h('div', {}, a.phone)),
        h('td', {}, [a.address_line1, a.address_line2, [a.city, a.region, a.postal_code].filter(Boolean).join(', '), a.country].filter(Boolean).map((l) => h('div', {}, l))),
        h('td', {}, h('select', { 'aria-label': `Status of FC-${o.number}`, onchange: change(o) }, STATUS.map((s) => h('option', { value: s, selected: s === o.status }, s[0].toUpperCase() + s.slice(1))))));
      })))) : h('p', {}, 'No preorders yet. They show up here as they come in.'));
}

async function start() {
  const { data } = await db.auth.getSession();
  if (!SHOWCASE && !data.session) return login();
  try {
    if (!(await ask(db.rpc('is_admin')))) { await db.auth.signOut(); return login("That account doesn't have back office access."); }
    out.hidden = SHOWCASE; await draw(SHOWCASE ? 'This is a demo, so you only see preorders made in this browser. Change a status and look in your inbox.' : '');
    live ??= db.channel('office').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'preorders' }, () => draw('A new preorder came in.')).subscribe();
  } catch (e) { desk.replaceChildren(says(e.message, true)); }
}
out.addEventListener('click', async () => { if (live) { db.removeChannel(live); live = null; } await db.auth.signOut(); login(); });
start();
