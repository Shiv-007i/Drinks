import { db, ask, money, when, h } from './api.js';
import { FLAVORS, IDS } from './flavors.js';
import { posterArt, flatCan, paymentSign, rays, fillBox, wakePosters } from './shop.js';
import { fitType } from './film.js';

const $ = (s) => document.querySelector(s);
const dialog = $('#club'), body = $('#club-body');
let closed = false, user = null, profile = null, notes = [], prices = {}, channel = null;

/* ---- Picking cans ---- */
const cart = Object.fromEntries(IDS.map((id) => [id, 0]));
try { const saved = JSON.parse(localStorage.getItem('fizz-cart')); for (const id of IDS) cart[id] = Math.min(24, Math.max(0, Math.trunc(saved?.[id]) || 0)); } catch { /* start empty */ }
const has = (items) => IDS.filter((id) => items[id]), count = (items = cart) => has(items).reduce((n, id) => n + items[id], 0);
const total = (items = cart) => has(items).reduce((n, id) => n + items[id] * (prices[id] || 0), 0);
const packs = (n) => `${n} six-pack${n === 1 ? '' : 's'}`;

// A quantity picker. get/set decide what it controls: a scene's choice, or the cart itself.
function stepper(id, get, set) {
  const out = h('output', {}, String(get())), b = (n, sign, word) => h('button', { type: 'button', 'data-key': `${id}${n}`, 'aria-label': `${word} ${FLAVORS[id].name}`, onclick: () => { set(get() + n); out.textContent = get(); } }, sign);
  const el = h('div', { class: 'stepper', role: 'group', 'aria-label': `${FLAVORS[id].name} six-packs` }, b(-1, '−', 'One fewer'), out, b(1, '+', 'One more')); el.sync = () => { out.textContent = get(); }; return el;
}

// The same buy controls at every can in the film, and under each can in the line-up
document.querySelectorAll('[data-buy]').forEach((el) => {
  const id = el.dataset.buy, F = FLAVORS[id], shelf = 'shelf' in el.dataset, light = id === 'cherry' || id === 'berry'; let qty = 1;
  if (shelf) for (const [k, v] of [['--ink', F.text], ['--btn', F.text], ['--btn-ink', light ? F.room : '#fff']]) el.style.setProperty(k, v);
  const pick = stepper(id, () => qty, (n) => { qty = Math.min(24, Math.max(1, n)); });
  el.append(...[shelf && h('strong', {}, F.name), h('span', { class: 'price' }, h('span', { 'data-price': id }, 'Six-pack')), pick,
    h('button', { type: 'button', class: 'pill', onclick: () => { add(id, qty); qty = 1; pick.sync(); } }, 'Add to cart'),
    !shelf && h('button', { type: 'button', class: 'pill now', onclick: () => checkout({ [id]: qty }) }, 'Buy now')].filter(Boolean));
});

// The poster wall. A poster's button turns into a stepper once that flavour is in the cart.
const posters = {};
$('#picks').append(...IDS.map((id) => {
  const F = FLAVORS[id], light = id === 'cherry' || id === 'berry', pick = stepper(id, () => cart[id], (n) => setCart(id, n));
  const first = h('button', { type: 'button', class: 'pill', 'aria-label': `Add ${F.name} to cart`, onclick: () => { add(id, 1); pick.lastChild.focus({ preventScroll: true }); } }, 'Add to cart');
  posters[id] = () => { const was = pick.contains(document.activeElement); pick.sync(); first.hidden = cart[id] > 0; pick.hidden = !cart[id]; if (was && pick.hidden) first.focus({ preventScroll: true }); };
  return h('li', { class: `poster ${id}`, style: `--room:${F.room};--type:${F.type};--ink:${F.text};--btn:${F.text};--btn-ink:${light ? F.room : '#fff'}` }, posterArt(id),
    h('h3', { 'aria-label': F.name }, F.name.split(' ').map((w) => h('span', { 'data-fill': true, 'aria-hidden': 'true' }, w.toUpperCase()))),
    h('div', { class: 'sticker' }, flatCan(id)),
    h('div', { class: 'poster-buy' }, h('p', { class: 'taste' }, F.taste), h('p', { 'data-price': id }, 'Six-pack'), first, pick));
}));
$('.mix-cans').append(...IDS.map(flatCan)); fitType(); wakePosters();
$('#mix-add').addEventListener('click', () => { const fit = IDS.filter((id) => cart[id] < 24); for (const id of fit) cart[id]++; drawCart(); bump(); toast(fit.length ? 'Added one of each' : 'Your cart is full'); });

function setCart(id, n) { cart[id] = Math.min(24, Math.max(0, n)); drawCart(); }
function bump() { const badge = $('#cart-count'); badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump'); }
function add(id, n) {
  const room = 24 - cart[id], took = Math.min(n, room); setCart(id, cart[id] + took);
  bump();
  toast(took ? `Added ${packs(took)} of ${FLAVORS[id].name}${took < n ? '. 24 is the most per flavor' : ''}` : `You already have 24 of ${FLAVORS[id].name}, the most we allow`);
}
function drawCart() {
  try { localStorage.setItem('fizz-cart', JSON.stringify(cart)); } catch { /* private window */ }
  for (const id of IDS) posters[id](); fillBox(cart);
  const n = count(), badge = $('#cart-count'); badge.hidden = !n; badge.textContent = n;
  $('#ticket-line').textContent = n ? `Admit one, plus ${n * 6} cans.` : 'Admit one. Pick some cans.';
  $('#ticket-items').replaceChildren(...has(cart).map((id) => h('li', {}, h('span', {}, `${cart[id]} × ${FLAVORS[id].name}`), h('span', {}, money(cart[id] * (prices[id] || 0))))));
  $('#ticket-total').textContent = money(total());
  if (dialog.open && body.dataset.room === 'cart') cartRoom(true);
}
function cartRoom(redraw) {
  till = null;
  const key = redraw && document.activeElement?.dataset.key, ids = has(cart);
  open('Your cart', ...(ids.length ? [
    h('ul', { class: 'rows lines' }, ids.map((id) => h('li', {}, flatCan(id),
      h('div', {}, h('strong', {}, FLAVORS[id].name), h('p', {}, `${money(prices[id] || 0)} for six`)), h('strong', {}, money(cart[id] * (prices[id] || 0))),
      stepper(id, () => cart[id], (n) => setCart(id, n)), h('button', { type: 'button', class: 'link', 'aria-label': `Remove ${FLAVORS[id].name}`, onclick: () => setCart(id, 0) }, 'Remove')))),
    h('p', { class: 'sum' }, h('span', {}, `Subtotal, ${packs(count())}`), h('span', {}, money(total()))),
    h('p', {}, h('strong', {}, 'Payments are coming soon.'), " You won't be charged today."),
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'pill big', disabled: closed, onclick: () => checkout() }, 'Proceed to checkout'), h('button', { type: 'button', class: 'link', onclick: () => dialog.close() }, 'Keep browsing'))]
    : [h('p', {}, 'Nothing in here yet. Every can in the film has an Add to cart button.'), h('div', { class: 'actions' }, h('button', { type: 'button', class: 'pill', onclick: () => dialog.close() }, 'Keep browsing'))]));
  body.dataset.room = 'cart'; if (key) (body.querySelector(`[data-key="${key}"]`) || $('#club-title')).focus();
}
$('#open-cart').addEventListener('click', () => cartRoom());

$('#password').addEventListener('input', (e) => {
  const v = e.target.value.trim().toLowerCase(), right = v === 'stay cold';
  $('#stamp').hidden = !right;
  $('#password-says').textContent = right ? "That's the one. Your pass is stamped." : v.length >= 9 ? 'Not tonight. Drag a can around in the line-up and look for the stamp.' : '';
});

/* ---- Messages ---- */
let timer;
function toast(text) { const t = $('#toast'); (dialog.open ? dialog : document.body).append(t); t.textContent = text; t.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 3600); }

/* ---- The side door: one dialog, several rooms ---- */
// While someone is checking out, the drawer becomes a full-page counter: steps on top, their cans alongside.
let till = null;
const STEPS = ['Join', 'Delivery', 'Payment', 'Done'];
function counter(step) {
  const { items, sum } = till, ids = has(items), F = FLAVORS[ids[0]], done = step === 3;
  return h('aside', { class: `counter${done ? ' party' : ''}`, style: `--room:${F.room};--type:${F.type}`, 'aria-label': 'Your order' }, done ? rays() : posterArt(ids[0]),
    h('div', { class: 'counter-cans', 'aria-hidden': 'true' }, ids.slice(0, 6).map(flatCan)),
    h('div', { class: 'receipt' }, h('ul', {}, ids.map((id) => h('li', {}, h('span', {}, `${items[id]} × ${FLAVORS[id].name}`), h('span', {}, money(items[id] * prices[id]))))), h('p', {}, h('span', {}, 'Total'), h('b', {}, money(sum))), h('p', { class: 'free' }, done ? 'Nothing charged' : 'Nothing to pay today')));
}
function open(title, ...content) {
  body.dataset.room = ''; dialog.classList.toggle('till', !!till);
  const head = h('h2', { id: 'club-title', tabindex: '-1' }, title);
  if (!till) body.replaceChildren(head, ...content);
  else body.replaceChildren(h('div', { class: 'desk' }, h('ol', { class: 'steps' }, STEPS.map((t, i) => h('li', { class: i < till.step ? 'past' : '', 'aria-current': i === till.step && 'step' }, t))), head, ...content), counter(till.step));
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0; (body.querySelector('input') || $('#club-title')).focus();
}
$('.close').addEventListener('click', () => dialog.close()); dialog.addEventListener('close', () => { till = null; });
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
    h('p', {}, SHOWCASE ? "This is a demo, so there's no password. Everything stays in this browser and nothing is sent to us." : joining ? 'Your account keeps your details and preorders in one place.' : till ? 'Log in and your order carries on.' : 'Log in to see your preorders.'),
    form(joining ? 'Create account' : 'Log in', [
      field('Email', { type: 'email', name: 'email', autocomplete: 'email', maxlength: 200, value: SHOWCASE && 'guest@example.com' }),
      SHOWCASE ? '' : field(joining ? 'Password, at least 8 characters' : 'Password', { type: 'password', name: 'password', minlength: 8, maxlength: 72, autocomplete: joining ? 'new-password' : 'current-password' }),
    ], async (v) => {
      const r = await ask(joining ? db.auth.signUp(v) : db.auth.signInWithPassword(v));
      if (!r.session) return open('Check your email', h('p', {}, `We sent a link to ${v.email}. Open it to finish joining.`));
      await setUser(r.user); then();
    }), swap, SHOWCASE || joining ? '' : h('button', { type: 'button', class: 'link', onclick: forgot }, 'Forgot your password?'));
}

function forgot() {
  open('Forgot it?', h('p', {}, "Tell us your email and we'll send you a link to choose a new password."),
    form('Send the link', [field('Email', { type: 'email', name: 'email', autocomplete: 'email', maxlength: 200 })], async ({ email }) => {
      await ask(db.auth.resetPasswordForEmail(email));
      open('Check your email', h('p', {}, `If ${email} has an account, a link is on its way.`));   // never says whether the account exists
    }), h('button', { type: 'button', class: 'link', onclick: () => login() }, 'Back to log in'));
}
function newPassword() {
  open('Pick a new password', form('Save password', [field('New password, at least 8 characters', { type: 'password', name: 'password', minlength: 8, maxlength: 72, autocomplete: 'new-password' })],
    async (v) => { await ask(db.auth.updateUser(v)); toast('Password changed'); account(); }));
}

const GUEST = { full_name: 'Citrus Fan', phone: '+1 555 0100', address_line1: '2 Cold Street', city: 'Fridgeport', postal_code: '00002', country: 'Fizzland' };
function details(then = account) {
  const p = profile || {}, f = (label, name, autocomplete, extra = {}) => field(label, { name, autocomplete, value: p[name] || '', maxlength: 100, ...extra });
  open('Where to?', h('p', {}, SHOWCASE ? "Made-up details are fine. They stay in this browser and are never sent to us." : 'We only use this for your preorders. You can change or delete it any time.'),
    SHOWCASE && !profile ? h('button', { type: 'button', class: 'link', onclick: () => { for (const [k, v] of Object.entries(GUEST)) body.querySelector(`[name=${k}]`).value = v; } }, 'Fill in made-up details') : '',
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

// items: just these cans (Buy now), or nothing for the whole cart
function checkout(items) {
  const mine = items || cart, again = () => checkout(items);
  if (closed) return toast('The shop is closed right now. Try again in a minute.');
  if (!count(mine)) { toast('Pick at least one six-pack first'); $('#picks button').focus(); return; }
  till = { items: { ...mine }, sum: total(mine), step: !user ? 0 : !profile ? 1 : 2 };
  if (!user) return login(again, true);
  if (!profile) return details(again);
  open('Payment', paymentSign(),
    h('p', { class: 'lead' }, h('strong', {}, "You won't be charged today."), " Place your preorder and we'll save your cans. We'll tell you the moment you can pay."),
    form('Place preorder', [], async () => {
      const o = await ask(db.rpc('place_preorder', { items: Object.fromEntries(has(mine).map((id) => [id, mine[id]])) }));
      if (!items) { for (const id of IDS) cart[id] = 0; drawCart(); }
      till.step = 3; open("You're in.", h('div', { class: 'pass', 'aria-hidden': 'true' }, h('span', {}, 'Admit one'), h('b', {}, `FC-${o.number}`), h('i', {}, 'Saved')), h('p', { class: 'lead' }, h('strong', {}, `Preorder FC-${o.number}`), SHOWCASE ? " is saved in this browser. It's a demo, so nothing will ship." : ` is saved. We'll put updates in your inbox and email ${o.email}.`),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'pill', onclick: account }, 'See my preorders'), h('button', { type: 'button', class: 'link', onclick: () => dialog.close() }, 'Back to the club')));
    }),
    h('h3', {}, 'Delivering to'), h('address', {}, address(profile)), h('button', { type: 'button', class: 'link', onclick: () => { till.step = 1; details(again); } }, 'Change details'));
}

async function account() {
  till = null;
  if (!user) return login();
  open('Your club', h('p', { role: 'status' }, 'Finding your preorders…'));
  let list;
  try { list = await ask(db.from('preorders').select('*, preorder_items(flavor_id, packs)').eq('user_id', user.id).order('created_at', { ascending: false })); }
  catch (e) { return open('Your club', h('p', { class: 'error' }, e.message)); }
  const cancel = (o) => async (e) => {
    if (e.target.dataset.sure === undefined) { e.target.dataset.sure = ''; e.target.textContent = `Really cancel FC-${o.number}?`; return; }
    try { await ask(db.rpc('cancel_preorder', { preorder: o.id })); toast(`FC-${o.number} cancelled`); account(); } catch (x) { toast(x.message); }
  };
  open('Your club', h('p', {}, user.email), h('button', { type: 'button', class: 'link', onclick: inbox }, `Inbox${notes.some((n) => !n.read_at) ? ', new messages' : ''}`),
    h('h3', {}, 'Preorders'),
    list.length ? h('ul', { class: 'rows' }, list.map((o) => h('li', {},
      h('strong', {}, `FC-${o.number} `), h('span', { class: 'status' }, o.status[0].toUpperCase() + o.status.slice(1)),
      h('p', {}, o.preorder_items.map((i) => `${i.packs} × ${FLAVORS[i.flavor_id]?.name || i.flavor_id}`).join(', '), `. ${money(o.total_cents)}`),
      h('time', { datetime: o.created_at }, when(o.created_at)),
      o.status === 'reserved' && h('div', {}, h('button', { type: 'button', class: 'link', onclick: cancel(o) }, 'Cancel preorder')))))
      : h('p', {}, 'No preorders yet. Pick your cans at last call.'),
    SHOWCASE && list.length ? h('p', {}, h('a', { href: '/admin.html', target: '_blank' }, 'Open the back office'), ' to confirm or ship these yourself, then watch your inbox.') : '',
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
  const n = notes.filter((x) => !x.read_at).length, b = $('#unread'); b.hidden = !n; b.textContent = n; b.setAttribute('aria-label', `${n} unread`); $('#open-account').classList.toggle('news', n > 0);
}
async function inbox() {
  till = null;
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

$('#checkout').addEventListener('click', () => checkout());
$('#open-account').addEventListener('click', () => account());
$('#open-inbox').addEventListener('click', inbox);
$('#open-privacy').addEventListener('click', () => { till = null; if (SHOWCASE) return open('Privacy', h('p', {}, 'This is a demo. Your cart, details and preorders are kept in this browser only. Nothing is sent to us, so nobody else can see them.'), h('p', {}, 'Delete your account from My club and it all goes.')); open('Privacy',
  h('p', {}, 'We keep your email, name, phone number and delivery address so we can handle your preorders and tell you about them. Nothing else.'),
  h('p', {}, 'Only you and the people running the club can see them. We never sell them, and there are no ads or trackers here.'),
  h('p', {}, 'Your cans are remembered in this browser until you preorder. Delete your account from My club and everything goes with it.')); });

drawCart();
db.auth.onAuthStateChange((event) => { if (event === 'PASSWORD_RECOVERY') setTimeout(newPassword); });
if (location.hash.includes('error_code=')) toast('That link has expired or was already used. Ask for a new one.');
try {
  for (const f of await ask(db.from('flavors').select())) { prices[f.id] = f.price_cents; document.querySelectorAll(`[data-price=${f.id}]`).forEach((el) => { el.textContent = `${money(f.price_cents)} for six`; }); }
  $('#mix-price').textContent = money(IDS.reduce((n, id) => n + (prices[id] || 0), 0)); drawCart();
  const { data } = await db.auth.getSession(); if (data.session) await setUser(data.session.user);
} catch (e) { console.warn(e); closed = true; $('#checkout').disabled = true; $('#ticket-line').textContent = "The shop is closed right now. Try again in a minute."; }
