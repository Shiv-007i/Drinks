// Needs the local backend running: npm run db:start, then npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.VITE_SUPABASE_URL, key = process.env.VITE_SUPABASE_KEY, mail = 'http://127.0.0.1:54324';
assert.match(url, /127\.0\.0\.1|localhost/, 'These tests create and delete accounts. Only run them locally.');
const client = () => createClient(url, key, { auth: { persistSession: false } });
const home = { full_name: 'Test Person', phone: '+1 555 0100', address_line1: '1 Test St', city: 'Testville', postal_code: '00000', country: 'Testland' };
async function join(name) {
  const c = client(), email = `${name}-${Date.now()}@example.test`;
  const { data, error } = await c.auth.signUp({ email, password: 'only-for-tests' }); assert.ifError(error);
  return { c, email, id: data.user.id };
}
const order = (u, items) => u.c.rpc('place_preorder', { items });

test('preorders', async (t) => {
  const a = await join('ana'), b = await join('ben'), nobody = client();
  const admin = client(); assert.ifError((await admin.auth.signInWithPassword({ email: 'admin@fizzclub.test', password: 'local-admin-only' })).error);
  let o;

  await t.test('details are needed first, then the server sets the price', async () => {
    assert.match((await order(a, { citrus: 1 })).error.message, /delivery details/);
    assert.ifError((await a.c.from('profiles').upsert({ ...home, id: a.id })).error);
    assert.equal((await nobody.from('flavors').select()).data.length, 6);
    const r = await order(a, { cherry: 2, mint: 1 }); assert.ifError(r.error); o = r.data;
    assert.equal(o.total_cents, 5400); assert.equal(o.status, 'reserved');
  });
  await t.test('bad orders are refused and leave nothing behind', async () => {
    for (const items of [{}, null, [], { citrus: 0 }, { citrus: -1 }, { citrus: 25 }, { citrus: 1.5 }, { citrus: 'x' }, { cola: 1 }, { citrus: 1, cola: 1 }]) assert.ok((await order(a, items)).error, JSON.stringify(items));
    assert.equal((await a.c.from('preorders').select()).data.length, 1);
  });
  await t.test('nobody sees or changes another person\'s data', async () => {
    for (const table of ['profiles', 'preorders', 'preorder_items', 'notifications']) {
      assert.equal((await b.c.from(table).select()).data.length, 0, table);
      assert.ok((await nobody.from(table).select()).error, `logged out: ${table}`);
    }
    assert.ok((await b.c.rpc('cancel_preorder', { preorder: o.id })).error);
    assert.ok((await b.c.from('profiles').insert({ ...home, id: a.id })).error);
    await b.c.from('profiles').update({ full_name: 'Hacked' }).eq('id', a.id);
    assert.equal((await a.c.from('profiles').select().single()).data.full_name, home.full_name);
  });
  await t.test('customers cannot write orders, prices or statuses directly', async () => {
    assert.ok((await a.c.from('preorders').update({ total_cents: 1 }).eq('id', o.id)).error);
    assert.ok((await a.c.from('flavors').update({ price_cents: 1 }).eq('id', 'citrus')).error);
    assert.ok((await a.c.from('notifications').insert({ user_id: b.id, title: 'x', body: 'x' })).error);
    assert.match((await a.c.rpc('set_preorder_status', { preorder: o.id, new_status: 'shipped' })).error.message, /Admins/);
    assert.equal((await a.c.rpc('is_admin')).data, false);
    assert.ok((await nobody.rpc('place_preorder', { items: { citrus: 1 } })).error);
  });
  await t.test('the office can confirm it, and the customer is told on site and by email', async () => {
    assert.ifError((await admin.rpc('set_preorder_status', { preorder: o.id, new_status: 'confirmed' })).error);
    const { data } = await a.c.from('notifications').select(); assert.equal(data.length, 2);
    assert.ok((await a.c.rpc('cancel_preorder', { preorder: o.id })).error, 'confirmed preorders cannot be cancelled by the customer');
    await a.c.rpc('mark_notifications_read');
    assert.equal((await a.c.from('notifications').select().is('read_at', null)).data.length, 0);
    let got = 0;
    for (let i = 0; i < 20 && got < 2; i++) { await new Promise((r) => setTimeout(r, 500)); got = (await (await fetch(`${mail}/api/v1/search?query=${encodeURIComponent(`to:${a.email}`)}`)).json()).messages_count; }
    assert.equal(got, 2);
  });
  await t.test('deleting an account removes everything', async () => {
    for (const u of [a, b]) assert.ifError((await u.c.rpc('delete_my_account')).error);
    assert.equal((await admin.from('preorders').select().eq('id', o.id)).data.length, 0);
  });
});
