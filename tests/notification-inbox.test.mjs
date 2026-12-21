import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { createPostgresNotificationInbox } from '../src/repositories/postgres-notification-inbox.js';

test('memory inbox is recipient-scoped, paginated, and supports read markers', async () => {
  const repository = createMemoryRepository({ notificationInbox: [
    { id: '1', userId: 'u1', eventType: 'EXCHANGE_UPDATED', payload: { exchangeId: 'e1' }, createdAt: '2026-01-02T00:00:00.000Z', readAt: null },
    { id: '2', userId: 'u1', eventType: 'MESSAGE_RECEIVED', payload: { exchangeId: 'e2' }, createdAt: '2026-01-03T00:00:00.000Z', readAt: null },
    { id: '3', userId: 'u2', eventType: 'EXCHANGE_UPDATED', payload: { exchangeId: 'e3' }, createdAt: '2026-01-04T00:00:00.000Z', readAt: null }
  ] });
  assert.equal(await repository.countUnreadNotifications('u1'), 2);
  assert.deepEqual((await repository.listNotifications('u1', { unreadOnly: true })).map(x => x.id), ['2','1']);
  assert.equal(await repository.markNotificationRead('u2', '1'), false);
  assert.equal(await repository.markNotificationRead('u1', '1'), true);
  assert.equal(await repository.countUnreadNotifications('u1'), 1);
  assert.equal(await repository.markAllNotificationsRead('u1'), 1);
  assert.equal(await repository.countUnreadNotifications('u1'), 0);
});

test('PostgreSQL inbox queries scope every operation to the authenticated recipient', async () => {
  const calls = [];
  const pool = { async query(sql, params) { calls.push({ sql, params }); if (sql.includes('count(*)')) return { rows: [{ count: 4 }] }; if (sql.includes('RETURNING')) return { rowCount: 1, rows: [{ id: '8' }] }; return { rows: [] }; } };
  const repository = createPostgresNotificationInbox(pool);
  await repository.listNotifications('u1', { limit: 500, offset: -2 });
  await repository.markNotificationRead('u1', '8');
  await repository.markAllNotificationsRead('u1');
  await repository.countUnreadNotifications('u1');
  assert.deepEqual(calls.map(x => x.params[0]), ['u1','8','u1','u1']);
  assert.match(calls[0].sql, /LIMIT \$4 OFFSET \$5/);
  assert.match(calls[1].sql, /WHERE id=\$1 AND user_id=\$2/);
  assert.equal(calls[0].params[3], 50);
  assert.equal(calls[0].params[4], 0);
});

test('migration creates durable inbox with one-to-one outbox linkage and recipient indexes', async () => {
  const sql = await readFile(new URL('../database/migrations/020_notification_inbox.sql', import.meta.url), 'utf8');
  assert.match(sql, /outbox_id bigint NOT NULL UNIQUE REFERENCES notification_outbox/);
  assert.match(sql, /user_id uuid NOT NULL REFERENCES users/);
  assert.match(sql, /AFTER INSERT ON notification_outbox/);
  assert.match(sql, /ON CONFLICT \(outbox_id\) DO NOTHING/);
});

test('HTTP inbox endpoints authenticate and prevent cross-account notification access', async () => {
  const { createHandler } = await import('../src/http/app.js');
  const { createAuthService } = await import('../src/security/auth-service.js');
  const { EventEmitter } = await import('node:events');
  const repository = createMemoryRepository({ notificationInbox: [
    { id: '11', userId: 'usr_1', eventType: 'EXCHANGE_UPDATED', payload: { exchangeId: 'ex1' }, createdAt: '2026-01-01T00:00:00.000Z', readAt: null },
    { id: '12', userId: 'usr_2', eventType: 'EXCHANGE_UPDATED', payload: { exchangeId: 'secret' }, createdAt: '2026-01-02T00:00:00.000Z', readAt: null }
  ] });
  const authService = createAuthService({ repository });
  const handler = createHandler({ repository, authService });
  const request = async ({ method='GET', url, token, body }) => {
    const req = new EventEmitter(); req.method=method; req.url=url; req.headers={host:'troc.test'}; req.socket={remoteAddress:'198.51.100.5'}; req.setEncoding=()=>{};
    if (token) req.headers.authorization=`Bearer ${token}`;
    const res={headers:{},writeHead(status,headers={}){this.status=status;Object.assign(this.headers,headers);},end(data){this.body=data;}};
    const promise=handler(req,res); setImmediate(()=>{ if(body!==undefined){req.emit('data',JSON.stringify(body));} req.emit('end'); });
    await promise; return {status:res.status,headers:res.headers,body:res.body?JSON.parse(res.body):null};
  };
  const registered=await request({method:'POST',url:'/api/v1/auth/register',body:{email:'inbox@example.test',password:'A-strong-password-123'}});
  assert.equal(registered.status,201);
  const login=await request({method:'POST',url:'/api/v1/auth/login',body:{email:'inbox@example.test',password:'A-strong-password-123'}});
  assert.equal(login.status,200);
  const token=login.headers['set-cookie'].split(';')[0].split('=')[1];
  const list=await request({url:'/api/v1/notifications',token});
  assert.equal(list.status,200); assert.equal(list.body.notifications.length,1); assert.equal(list.body.notifications[0].id,'11'); assert.equal(list.body.unreadCount,1);
  const forbidden=await request({method:'PATCH',url:'/api/v1/notifications/12/read',token});
  assert.equal(forbidden.status,404);
  const readAll=await request({method:'POST',url:'/api/v1/notifications/read-all',token});
  assert.equal(readAll.status,200); assert.equal(readAll.body.markedRead,1);
  const anonymous=await request({url:'/api/v1/notifications'});
  assert.equal(anonymous.status,401);
});

test('memory inbox filters transfer, dispute, message and other categories without leaking recipients', async () => {
  const repository = createMemoryRepository({ notificationInbox: [
    { id: '1', userId: 'u1', eventType: 'EXCHANGE_UPDATED', payload: { event: 'LISTING_HANDED_OVER' }, createdAt: '2026-02-01T00:00:00.000Z' },
    { id: '2', userId: 'u1', eventType: 'EXCHANGE_UPDATED', payload: { event: 'LISTING_TRANSFER_DISPUTED' }, createdAt: '2026-02-02T00:00:00.000Z' },
    { id: '3', userId: 'u1', eventType: 'MESSAGE_RECEIVED', payload: {}, createdAt: '2026-02-03T00:00:00.000Z' },
    { id: '4', userId: 'u2', eventType: 'EXCHANGE_UPDATED', payload: { event: 'LISTING_RECEIVED' }, createdAt: '2026-02-04T00:00:00.000Z' },
    { id: '5', userId: 'u1', eventType: 'COMMUNITY_UPDATE', payload: {}, createdAt: '2026-02-05T00:00:00.000Z' }
  ] });
  assert.deepEqual((await repository.listNotifications('u1', { category: 'TRANSFERS' })).map(x => x.id), ['1']);
  assert.deepEqual((await repository.listNotifications('u1', { category: 'DISPUTES' })).map(x => x.id), ['2']);
  assert.deepEqual((await repository.listNotifications('u1', { category: 'MESSAGES' })).map(x => x.id), ['3']);
  assert.deepEqual((await repository.listNotifications('u1', { category: 'OTHER' })).map(x => x.id), ['5']);
});

test('PostgreSQL inbox applies a parameterized category filter while retaining recipient scope', async () => {
  let call;
  const repository = createPostgresNotificationInbox({ async query(sql, params) { call = { sql, params }; return { rows: [] }; } });
  await repository.listNotifications('u1', { category: 'DISPUTES', limit: 12, offset: 4 });
  assert.match(call.sql, /user_id=\$1/);
  assert.match(call.sql, /payload->>'event'/);
  assert.deepEqual(call.params, ['u1', false, 'DISPUTES', 12, 4]);
});


test('free-loan lifecycle notifications appear in transfers and free-loan disputes in disputes', async () => {
  const repository = createMemoryRepository({ notificationInbox: [
    { id: 'fl1', userId: 'u1', eventType: 'FREE_LOAN_UPDATED', payload: { event: 'FREE_LOAN_ITEM_HANDED_OVER' }, createdAt: '2026-03-01T00:00:00.000Z' },
    { id: 'fl2', userId: 'u1', eventType: 'FREE_LOAN_UPDATED', payload: { event: 'FREE_LOAN_ITEM_RETURN_REPORTED' }, createdAt: '2026-03-02T00:00:00.000Z' },
    { id: 'fl3', userId: 'u1', eventType: 'FREE_LOAN_UPDATED', payload: { event: 'FREE_LOAN_DISPUTED' }, createdAt: '2026-03-03T00:00:00.000Z' }
  ] });
  assert.deepEqual((await repository.listNotifications('u1', { category: 'TRANSFERS' })).map(x => x.id), ['fl2', 'fl1']);
  assert.deepEqual((await repository.listNotifications('u1', { category: 'DISPUTES' })).map(x => x.id), ['fl3']);
  assert.deepEqual((await repository.listNotifications('u1', { category: 'OTHER' })).map(x => x.id), []);
});

test('PostgreSQL inbox classifies free-loan lifecycle and disputes separately', async () => {
  let sql = '';
  const repository = createPostgresNotificationInbox({ async query(query) { sql = query; return { rows: [] }; } });
  await repository.listNotifications('u1', { category: 'TRANSFERS' });
  assert.match(sql, /FREE_LOAN_%/);
  assert.match(sql, /FREE_LOAN_%' AND payload->>'event' NOT LIKE '%DISPUT%/);
  assert.match(sql, /'DISPUTES'.*LIKE '%DISPUT%'/s);
});
