import test from 'node:test';
import assert from 'node:assert/strict';
const box = {}; globalThis.localStorage = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = v; } };
const { demo: db } = await import('../src/demo.js');

test('the showcase store runs the whole journey and never keeps a password', async () => {
  assert.match((await db.auth.signInWithPassword({ email: 'a@example.com' })).error.message, /hasn't joined/);
  const { user } = (await db.auth.signUp({ email: 'A@example.com', password: 'do-not-keep-me' })).data;
  const heard = []; db.channel('x').on('', { table: 'notifications' }, ({ new: n }) => heard.push(n.title)).subscribe();
  assert.match((await db.rpc('place_preorder', { items: { mint: 1 } })).error.message, /delivery details/);
  assert.equal((await db.from('profiles').upsert({ full_name: 'Test', id: user.id }).select().single()).data.full_name, 'Test');
  const o = (await db.rpc('place_preorder', { items: { mint: 2, berry: 1 } })).data; assert.equal(o.total_cents, 5400);
  await db.rpc('set_preorder_status', { preorder: o.id, new_status: 'shipped' });
  assert.ok((await db.rpc('cancel_preorder', { preorder: o.id })).error);
  await new Promise((r) => setTimeout(r, 5)); assert.equal(heard.length, 2);
  assert.match((await db.from('notifications').select().order().limit(50)).data[0].title, /shipped/);
  assert.equal((await db.from('preorders').select().eq('user_id', user.id).order()).data.length, 1);
  assert.ok(!JSON.stringify(box).includes('do-not-keep-me'));
  await db.rpc('delete_my_account'); const s = JSON.parse(box['fizz-demo']);
  assert.deepEqual([s.me, s.users, s.preorders, s.notes], [null, [], [], []]);
});
