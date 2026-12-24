// The showcase's backend: answers the same calls as Supabase, but everything stays in this browser.
// It never asks for or keeps a password.
import { IDS } from './flavors.js';

const KEY = 'fizz-demo', PRICE = 1800, fresh = () => ({ me: null, users: [], preorders: [], notes: [], next: 101 });
let memory = fresh();                                     // used when the browser blocks storage
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || memory; } catch { return memory; } };
const listeners = new Map();                              // channel -> [{ table, fn }]
function announce(was, now) {
  for (const [table, list] of [['notifications', 'notes'], ['preorders', 'preorders']]) for (const row of now[list]) {
    if (was[list].some((x) => x.id === row.id) || (table === 'notifications' && row.user_id !== now.me)) continue;
    for (const subs of listeners.values()) for (const s of subs) if (s.table === table) setTimeout(s.fn, 0, { new: row });
  }
}
function change(edit) {
  const was = read(), now = structuredClone(was), out = edit(now); memory = now;
  try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* memory only */ }
  announce(was, now); return out;
}
// The shop and the back office can be open side by side
globalThis.addEventListener?.('storage', (e) => { if (e.key === KEY && e.newValue) announce(e.oldValue ? JSON.parse(e.oldValue) : fresh(), JSON.parse(e.newValue)); });

const ok = async (fn) => { try { return { data: fn() ?? null, error: null }; } catch (error) { return { data: null, error }; } };
const mine = (s) => s.users.find((u) => u.id === s.me), session = (u) => ({ user: u || null, session: u ? { user: u } : null });
const tell = (s, user_id, title, body) => s.notes.push({ id: crypto.randomUUID(), user_id, title, body, read_at: null, created_at: new Date().toISOString() });
const enter = (make) => ({ email }) => ok(() => change((s) => {
  let u = s.users.find((x) => x.email === email.toLowerCase());
  if (!u && !make) throw new Error("That email hasn't joined in this browser yet. Choose \"I'm new here\".");
  if (!u) s.users.push(u = { id: crypto.randomUUID(), email: email.toLowerCase(), profile: null });
  s.me = u.id; return session(u);
}));

const actions = {
  place_preorder: ({ items }) => change((s) => {
    const u = mine(s); if (!u?.profile) throw new Error('Add your delivery details first.');
    const lines = Object.entries(items).map(([flavor_id, packs]) => ({ flavor_id, packs })); if (!lines.length) throw new Error('Pick at least one pack.');
    const o = { id: crypto.randomUUID(), number: s.next++, user_id: u.id, status: 'reserved', total_cents: lines.reduce((n, l) => n + l.packs * PRICE, 0), email: u.email, ship_to: u.profile, created_at: new Date().toISOString(), preorder_items: lines };
    s.preorders.push(o); tell(s, u.id, `You're on the list. Preorder FC-${o.number}`, "We saved your cans. Payments are coming soon, so you haven't been charged. We'll tell you when that changes."); return o;
  }),
  cancel_preorder: ({ preorder }) => change((s) => {
    const o = s.preorders.find((x) => x.id === preorder); if (o?.status !== 'reserved') throw new Error('Only reserved preorders can be cancelled.');
    o.status = 'cancelled'; tell(s, o.user_id, `Preorder FC-${o.number} is cancelled`, 'Nothing was charged. The door stays open.');
  }),
  set_preorder_status: ({ preorder, new_status }) => change((s) => {
    const o = s.preorders.find((x) => x.id === preorder); if (!o || o.status === new_status) return; o.status = new_status;
    tell(s, o.user_id, `Preorder FC-${o.number} is ${new_status}`, { confirmed: 'Your cans are locked in. Next stop: the fridge van.', shipped: 'Your cans are on the way. Clear a shelf in the fridge.', cancelled: "We had to cancel this one. You weren't charged." }[new_status] || 'Your preorder is back on the list.');
  }),
  mark_notifications_read: () => change((s) => { for (const n of s.notes) if (n.user_id === s.me) n.read_at ||= new Date().toISOString(); }),
  delete_my_account: () => change((s) => { const id = s.me; s.me = null; s.users = s.users.filter((u) => u.id !== id); for (const k of ['preorders', 'notes']) s[k] = s[k].filter((x) => x.user_id !== id); }),
  is_admin: () => true,                                   // the only orders here are the visitor's own
};

// Just the query shapes the site uses. Lists come back newest first.
function from(table) {
  let one = false, run = () => { const s = read(); return { flavors: () => IDS.map((id) => ({ id, price_cents: PRICE })), profiles: () => [mine(s)?.profile].filter(Boolean), preorders: () => s.preorders.toReversed(), notifications: () => s.notes.filter((n) => n.user_id === s.me).toReversed() }[table](); };
  const q = {
    select: () => q, order: () => q, limit: () => q, single: () => { one = true; return q; }, maybeSingle: () => { one = true; return q; },
    eq: (k, v) => { const all = run; run = () => all().filter((r) => r[k] === v); return q; },
    upsert: (row) => { run = () => change((s) => [mine(s).profile = row]); return q; },
    then: (yes, no) => ok(() => { const rows = run(); return one ? rows[0] : rows; }).then(yes, no),
  };
  return q;
}
export const demo = {
  from, rpc: (name, args) => ok(() => actions[name](args)),
  auth: { signUp: enter(true), signInWithPassword: enter(false), signOut: () => ok(() => change((s) => { s.me = null; })), getSession: () => ok(() => session(mine(read()))), onAuthStateChange() {} },
  channel: () => { const subs = [], c = { on: (_, { table }, fn) => { subs.push({ table, fn }); return c; }, subscribe: () => { listeners.set(c, subs); return c; } }; return c; },
  removeChannel: (c) => listeners.delete(c),
};
