import { db, ask, money, when, h } from './api.js';
import { FLAVORS, IDS } from './flavors.js';

const $ = (s) => document.querySelector(s);
const dialog = $('#club'), body = $('#club-body');
let user = null, profile = null, notes = [], prices = {}, channel = null;

/* ---- Picking cans ---- */
const cart = Object.fromEntries(IDS.map((id) => [id, 0]));
try { const saved = JSON.parse(localStorage.getItem('fizz-cart')); for (const id of IDS) cart[id] = Math.min(24, Math.max(0, Math.trunc(saved?.[id]) || 0)); } catch { /* start empty */ }
const count = () => IDS.reduce((n, id) => n + cart[id], 0);
const total = () => IDS.reduce((n, id) => n + cart[id] * (prices[id] || 0), 0);
const packs = (n) => `${n} six-pack${n === 1 ? '' : 's'}`;

const outputs = {}, minus = {};
$('#picks').append(...['citrus', 'mango', 'berry'].map((id) => h('li', {},
  h('img', { src: `/cans/${id}.webp`, alt: '', loading: 'lazy' }),
  h('div', {}, h('h3', {}, FLAVORS[id].name), h('p', {}, FLAVORS[id].taste), h('p', { 'data-price': id }, 'Six-pack')),
  h('div', { class: 'stepper' },
    minus[id] = h('button', { type: 'button', 'aria-label': `One fewer ${FLAVORS[id].name}`, onclick: () => add(id, -1) }, '−'),
    outputs[id] = h('output', { 'aria-label': `${FLAVORS[id].name} six-packs` }, '0'),
    h('button', { type: 'button', 'aria-label': `One more ${FLAVORS[id].name}`, onclick: () => add(id, 1) }, '+')))));

function add(id, n) { cart[id] = Math.min(24, Math.max(0, cart[id] + n)); drawCart(); }
function drawCart() {
  try { localStorage.setItem('fizz-cart', JSON.stringify(cart)); } catch { /* private window */ }
  for (const id of IDS) outputs[id].textContent = cart[id];
  const n = count(), badge = $('#cart-count'); badge.hidden = !n; badge.textContent = n;
  $('#ticket-line').textContent = n ? `Admit one, plus ${n * 6} cans.` : 'Admit one. Pick some cans.';
  $('#ticket-items').replaceChildren(...IDS.filter((id) => cart[id]).map((id) => h('li', {}, h('span', {}, `${cart[id]} × ${FLAVORS[id].name}`), h('span', {}, money(cart[id] * (prices[id] || 0))))));
  $('#ticket-total').textContent = money(total());
}
document.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.add; add(id, 1); toast(`${packs(cart[id])} of ${FLAVORS[id].name} on your pass`); }));
$('#order-form').addEventListener('submit', (e) => e.preventDefault());

$('#password').addEventListener('input', (e) => {
  const v = e.target.value.trim().toLowerCase(), right = v === 'stay cold';
  $('#stamp').hidden = !right;
  $('#password-says').textContent = right ? "That's the one. Your pass is stamped." : v.length >= 9 ? 'Not tonight. Turn a can around and look for the stamp.' : '';
});

/* ---- Messages ---- */
let timer;
function toast(text) { const t = $('#toast'); (dialog.open ? dialog : document.body).append(t); t.textContent = text; t.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 3600); }

/* ---- The side door: one dialog, several rooms ---- */
function open(title, ...content) {
  body.replaceChildren(h('h2', { id: 'club-title', tabindex: '-1' }, title), ...content);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0; (body.querySelector('input') || $('#club-title')).focus();
}
$('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) dialog.close(); });

const field = (label, props) => h('label', {}, label, h('input', { required: true, ...props }));
function form(button, fields, act) {
  const err = h('p', { class: 'error', role: 'alert' }), btn = h('button', { class: 'pill big' }, button);
  return h('form', { onsubmit: async (e) => {
    e.preventDefault(); err.textContent = ''; btn.disabled = true;
    try { await act(Object.fromEntries(new FormData(e.target))); } catch (x) { err.textContent = x.message; } finally { btn.disabled = false; }
  } }, ...fields, err, btn);
}

function login(then = account, joining = false) {
  const swap = h('button', { type: 'button', class: 'link', onclick: () => login(then, !joining) }, joining ? 'I already have an account' : "I'm new here");
  open(joining ? 'Join the club' : 'Welcome back',
    h('p', {}, joining ? 'Your account keeps your details and preorders in one place.' : 'Log in to see your preorders.'),
    form(joining ? 'Create account' : 'Log in', [
      field('Email', { type: 'email', name: 'email', autocomplete: 'email', maxlength: 200 }),
      field(joining ? 'Password, at least 8 characters' : 'Password', { type: 'password', name: 'password', minlength: 8, maxlength: 72, autocomplete: joining ? 'new-password' : 'current-password' }),
    ], async (v) => {
      const r = await ask(joining ? db.auth.signUp(v) : db.auth.signInWithPassword(v));
      if (!r.session) return open('Check your email', h('p', {}, `We sent a link to ${v.email}. Open it to finish joining.`));
      await setUser(r.user); then();
    }), swap);
}

function details(then = account) {
  const p = profile || {}, f = (label, name, autocomplete, extra = {}) => field(label, { name, autocomplete, value: p[name] || '', maxlength: 100, ...extra });
  open('Where to?', h('p', {}, 'We only use this for your preorders. You can change or delete it any time.'),
    form(then === account ? 'Save details' : 'Save and continue', [
      f('Full name', 'full_name', 'name'),
      f('Phone', 'phone', 'tel', { type: 'tel', maxlength: 24 }),
      f('Address', 'address_line1', 'address-line1', { maxlength: 200 }),
      f('Apartment, floor (optional)', 'address_line2', 'address-line2', { required: false }),
      h('div', { class: 'two' }, f('City', 'city', 'address-level2'), f('State or region (optional)', 'region', 'address-level1', { required: false })),
      h('div', { class: 'two' }, f('Postal code', 'postal_code', 'postal-code', { maxlength: 20 }), f('Country', 'country', 'country-name', { maxlength: 80 })),
    ], async (v) => { profile = await ask(db.from('profiles').upsert({ ...v, id: user.id }).select().single()); toast('Details saved'); then(); }));
}

const address = (p) => [p.full_name, p.address_line1, p.address_line2, [p.city, p.region, p.postal_code].filter(Boolean).join(', '), p.country, p.phone].filter(Boolean).map((l) => h('div', {}, l));

function checkout() {
  if (!count()) { toast('Pick at least one six-pack first'); $('.stepper button:last-child').focus(); return; }
  if (!user) return login(checkout, true);
  if (!profile) return details(checkout);
  open('Look right?',
    h('ul', { class: 'rows' }, IDS.filter((id) => cart[id]).map((id) => h('li', {}, `${packs(cart[id])} of ${FLAVORS[id].name}: ${money(cart[id] * prices[id])}`))),
    h('h3', {}, 'Going to'), h('address', {}, address(profile)), h('button', { type: 'button', class: 'link', onclick: () => details(checkout) }, 'Change details'),
    h('h3', {}, 'Payment'), h('p', {}, h('strong', {}, 'Coming soon.'), ` Your total will be ${money(total())}. You won't be charged today.`),
    form('Place preorder', [], async () => {
      const o = await ask(db.rpc('place_preorder', { items: Object.fromEntries(IDS.filter((id) => cart[id]).map((id) => [id, cart[id]])) }));
      for (const id of IDS) cart[id] = 0; drawCart();
      open("You're in.", h('p', {}, h('strong', {}, `Preorder FC-${o.number}`), ` is saved. We'll put updates in your inbox and email ${o.email}.`),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'pill', onclick: account }, 'See my preorders'), h('button', { type: 'button', class: 'link', onclick: () => dialog.close() }, 'Back to the club')));
    }));
}

async function account() {
  if (!user) return login();
  open('Your club', h('p', { role: 'status' }, 'Finding your preorders…'));
  let list;
  try { list = await ask(db.from('preorders').select('*, preorder_items(flavor_id, packs)').eq('user_id', user.id).order('created_at', { ascending: false })); }
  catch (e) { return open('Your club', h('p', { class: 'error' }, e.message)); }
  const cancel = (o) => async (e) => {
    if (e.target.dataset.sure === undefined) { e.target.dataset.sure = ''; e.target.textContent = `Really cancel FC-${o.number}?`; return; }
    try { await ask(db.rpc('cancel_preorder', { preorder: o.id })); toast(`FC-${o.number} cancelled`); account(); } catch (x) { toast(x.message); }
  };
  open('Your club', h('p', {}, user.email),
    h('h3', {}, 'Preorders'),
    list.length ? h('ul', { class: 'rows' }, list.map((o) => h('li', {},
      h('strong', {}, `FC-${o.number} `), h('span', { class: 'status' }, o.status[0].toUpperCase() + o.status.slice(1)),
      h('p', {}, o.preorder_items.map((i) => `${i.packs} × ${FLAVORS[i.flavor_id]?.name || i.flavor_id}`).join(', '), `. ${money(o.total_cents)}`),
      h('time', { datetime: o.created_at }, when(o.created_at)),
      o.status === 'reserved' && h('div', {}, h('button', { type: 'button', class: 'link', onclick: cancel(o) }, 'Cancel preorder')))))
      : h('p', {}, 'No preorders yet. Pick your cans at last call.'),
    h('h3', {}, 'Delivery details'), profile ? h('address', {}, address(profile)) : h('p', {}, 'Nothing saved yet.'),
    h('button', { type: 'button', class: 'link', onclick: () => details() }, profile ? 'Edit details' : 'Add details'),
    h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'pill', onclick: async () => { await db.auth.signOut(); await setUser(null); dialog.close(); toast('Logged out'); } }, 'Log out'),
      h('button', { type: 'button', class: 'link', onclick: remove }, 'Delete my account')));
}

function remove() {
  open('Leave the club?', h('p', {}, 'This deletes your account, details, preorders and inbox. It cannot be undone.'),
    form('Delete everything', [], async () => { await ask(db.rpc('delete_my_account')); await db.auth.signOut({ scope: 'local' }); await setUser(null); dialog.close(); toast('Your account is deleted'); }),
    h('button', { type: 'button', class: 'link', onclick: account }, 'Keep my account'));
}

/* ---- Notifications ---- */
async function loadNotes() {
  notes = await ask(db.from('notifications').select().order('created_at', { ascending: false }).limit(50));
  const n = notes.filter((x) => !x.read_at).length, b = $('#unread'); b.hidden = !n; b.textContent = n; b.setAttribute('aria-label', `${n} unread`);
}
async function inbox() {
  open('Inbox', notes.length ? h('ul', { class: 'rows' }, notes.map((n) => h('li', { class: n.read_at ? '' : 'new' }, h('strong', {}, n.title), h('p', {}, n.body), h('time', { datetime: n.created_at }, when(n.created_at)))))
    : h('p', {}, 'Nothing yet. News about your preorders lands here.'));
  if (notes.some((n) => !n.read_at)) try { await ask(db.rpc('mark_notifications_read')); await loadNotes(); } catch (e) { console.warn(e); }
}

async function setUser(u) {
  user = u; profile = null; notes = [];
  if (channel) { db.removeChannel(channel); channel = null; }
  $('#open-account').textContent = u ? 'My club' : 'Log in'; $('#open-inbox').hidden = !u;
  if (!u) return;
  channel = db.channel(`inbox-${u.id}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${u.id}` },
    ({ new: n }) => { toast(n.title); loadNotes().catch(console.warn); }).subscribe();
  [profile] = await Promise.all([ask(db.from('profiles').select().maybeSingle()), loadNotes()]);
}

$('#checkout').addEventListener('click', checkout);
$('#open-account').addEventListener('click', () => account());
$('#open-inbox').addEventListener('click', inbox);
$('#open-privacy').addEventListener('click', () => open('Privacy',
  h('p', {}, 'We keep your email, name, phone number and delivery address so we can handle your preorders and tell you about them. Nothing else.'),
  h('p', {}, 'Only you and the people running the club can see them. We never sell them, and there are no ads or trackers here.'),
  h('p', {}, 'Your cans are remembered in this browser until you preorder. Delete your account from My club and everything goes with it.')));

drawCart();
try {
  for (const f of await ask(db.from('flavors').select())) { prices[f.id] = f.price_cents; $(`[data-price=${f.id}]`).textContent = `${money(f.price_cents)} for six`; }
  drawCart();
  const { data } = await db.auth.getSession(); if (data.session) await setUser(data.session.user);
} catch (e) { console.warn(e); $('#checkout').disabled = true; $('#ticket-line').textContent = "Preorders are closed right now. Try again in a minute."; }
