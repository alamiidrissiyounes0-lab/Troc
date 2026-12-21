import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';
import { attachMemoryExchangeMessaging } from '../src/repositories/memory-exchange-messaging.js';

function call(handler, { method='GET', url='/', actor='user-a', body } = {}) {
  const req = new EventEmitter(); req.method=method; req.url=url; req.headers={ authorization:`Bearer ${actor}` }; req.setEncoding=()=>{};
  const res={ headers:{}, writeHead(status,headers={}){this.status=status;Object.assign(this.headers,headers);}, end(data){this.body=data;} };
  const pending=handler(req,res);
  setImmediate(()=>{if(body!==undefined){req.emit('data',JSON.stringify(body));}req.emit('end');});
  return pending.then(()=>({status:res.status,body:res.body?JSON.parse(res.body):null}));
}
function setup(state='NEGOTIATING') {
  const repository=createMemoryRepository({ users:[{id:'user-a'},{id:'user-b'},{id:'user-c'}] });
  attachMemoryExchangeWorkflow(repository,{exchanges:[{id:'exchange-1',state,participantIds:['user-a','user-b'],participants:[{userId:'user-a'},{userId:'user-b'}],events:[]}]});
  attachMemoryExchangeMessaging(repository);
  const authService={async authenticate(token){return ['user-a','user-b','user-c'].includes(token)?{id:token}:null;}};
  return {repository,handler:createHandler({repository,authService})};
}

test('exchange messaging requires authentication and participant membership', async()=>{
  const {handler}=setup();
  const unauth=await call(handler,{actor:'invalid',url:'/api/v1/exchanges/exchange-1/messages'});
  assert.equal(unauth.status,401);
  const outsider=await call(handler,{actor:'user-c',url:'/api/v1/exchanges/exchange-1/messages'});
  assert.equal(outsider.status,403);
});

test('participants can send and retrieve private messages with bounded pagination',async()=>{
  const {handler}=setup();
  const sent=await call(handler,{method:'POST',url:'/api/v1/exchanges/exchange-1/messages',body:{body:' Bonjour, êtes-vous disponible ? '}});
  assert.equal(sent.status,201); assert.equal(sent.body.message.body,'Bonjour, êtes-vous disponible ?');
  const received=await call(handler,{actor:'user-b',url:'/api/v1/exchanges/exchange-1/messages?limit=10'});
  assert.equal(received.status,200); assert.equal(received.body.messages.length,1); assert.equal(received.body.messages[0].senderUserId,'user-a');
});

test('message validation, blocked participants and closed exchanges are enforced',async()=>{
  const {handler,repository}=setup();
  const blank=await call(handler,{method:'POST',url:'/api/v1/exchanges/exchange-1/messages',body:{body:'   '}});
  assert.equal(blank.status,409); assert.equal(blank.body.error,'INVALID_MESSAGE');
  await repository.blockUser('user-a','user-b');
  const blocked=await call(handler,{method:'POST',url:'/api/v1/exchanges/exchange-1/messages',body:{body:'Bonjour'}});
  assert.equal(blocked.status,409); assert.equal(blocked.body.error,'PARTICIPANTS_BLOCKED');
  const closed=setup('COMPLETED');
  const rejected=await call(closed.handler,{method:'POST',url:'/api/v1/exchanges/exchange-1/messages',body:{body:'Bonjour'}});
  assert.equal(rejected.status,409); assert.equal(rejected.body.error,'MESSAGING_CLOSED');
});

test('suspended member cannot send or keep a new live subscription, while other participants retain history', async()=>{
  const {repository}=setup();
  await repository.sendExchangeMessage('exchange-1','user-a','Message avant suspension');
  await repository.setMemberAccountStatus({targetUserId:'user-a',actorUserId:'user-c',status:'SUSPENDED',reason:'Contrôle de sécurité'});
  await assert.rejects(repository.sendExchangeMessage('exchange-1','user-a','Message interdit'),/ACCOUNT_NOT_ACTIVE/);
  await assert.rejects(repository.subscribeExchangeMessages('exchange-1','user-a',()=>{}),/ACCOUNT_NOT_ACTIVE/);
  const history=await repository.listExchangeMessages('exchange-1','user-b');
  assert.equal(history.length,1);
  assert.equal(history[0].body,'Message avant suspension');
  const sentByOther=await repository.sendExchangeMessage('exchange-1','user-b','Je reste joignable');
  assert.equal(sentByOther.senderUserId,'user-b');
});

import { createPostgresExchangeMessaging } from '../src/repositories/postgres-exchange-messaging.js';

test('PostgreSQL messaging adapter locks participant pairs and commits only authorized messages', async()=>{
  const statements=[];
  const client={async query(sql,params=[]){
    statements.push({sql,params});
    if(sql==='SELECT state FROM exchanges WHERE id=$1 FOR UPDATE') return {rows:[{state:'NEGOTIATING'}]};
    if(sql==='SELECT account_status FROM users WHERE id=$1 FOR SHARE') return {rows:[{account_status:'ACTIVE'}]};
    if(sql.startsWith('SELECT user_id FROM exchange_participants')) return {rows:[{user_id:'user-a'},{user_id:'user-b'}]};
    if(sql.startsWith('SELECT 1 FROM exchange_participants ep')) return {rows:[]};
    if(sql.startsWith('INSERT INTO exchange_messages')) return {rows:[{id:'9007199254740999',exchangeId:'exchange-1',senderUserId:'user-a',body:'Bonjour',createdAt:new Date()}]};
    if(sql.startsWith('INSERT INTO notification_outbox')) return {rows:[],rowCount:1};
    return {rows:[]};
  },release(){}};
  const pool={async query(){return {rows:[]};},async connect(){return client;}};
  const adapter=createPostgresExchangeMessaging(pool);
  const message=await adapter.sendExchangeMessage('exchange-1','user-a','Bonjour');
  assert.equal(message.id,'9007199254740999');
  assert.ok(statements.some(x=>x.sql.includes('pg_advisory_xact_lock')));
  assert.ok(statements.some(x=>x.sql.startsWith('INSERT INTO notification_outbox')));
  assert.ok(statements.some(x=>x.sql.includes("pg_notify('troc_exchange_messages'"))); 
  const notification = statements.find(x=>x.sql.startsWith('INSERT INTO notification_outbox'));
  assert.match(notification.sql,/ep\.user_id <> \$3/);
  assert.equal(notification.params[0],'exchange-1');
  assert.match(notification.sql,/EXCHANGE_MESSAGE/);
  assert.match(notification.sql,/messageId/);
  assert.doesNotMatch(notification.sql,/body/);
  assert.equal(statements.at(-1).sql,'COMMIT');
});

test('PostgreSQL messaging adapter rolls back when a participant is blocked',async()=>{
  const statements=[];
  const client={async query(sql){statements.push(sql);if(sql==='SELECT state FROM exchanges WHERE id=$1 FOR UPDATE')return {rows:[{state:'NEGOTIATING'}]};if(sql==='SELECT account_status FROM users WHERE id=$1 FOR SHARE')return {rows:[{account_status:'ACTIVE'}]};if(sql.startsWith('SELECT user_id FROM exchange_participants'))return {rows:[{user_id:'user-a'},{user_id:'user-b'}]};if(sql.startsWith('SELECT 1 FROM user_blocks b'))return {rows:[{blocked:true}]};return {rows:[]};},release(){}};
  const adapter=createPostgresExchangeMessaging({async query(){return {rows:[]};},async connect(){return client;}});
  await assert.rejects(adapter.sendExchangeMessage('exchange-1','user-a','Bonjour'),/PARTICIPANTS_BLOCKED/);
  assert.equal(statements.at(-1),'ROLLBACK');
  assert.equal(statements.some(x=>x.startsWith('INSERT INTO exchange_messages')),false);
});

test('a block between two other members also pauses a circular group conversation',async()=>{
  const repository=createMemoryRepository({users:[{id:'user-a'},{id:'user-b'},{id:'user-c'}]});
  attachMemoryExchangeWorkflow(repository,{exchanges:[{id:'circle-1',state:'NEGOTIATING',participantIds:['user-a','user-b','user-c'],participants:[{userId:'user-a'},{userId:'user-b'},{userId:'user-c'}],events:[]}]});
  attachMemoryExchangeMessaging(repository);
  await repository.blockUser('user-b','user-c');
  await assert.rejects(repository.sendExchangeMessage('circle-1','user-a','Message du groupe'),/PARTICIPANTS_BLOCKED/);
});


test('PostgreSQL message and notification enqueue roll back together on outbox failure', async()=>{
  const statements=[];
  const client={async query(sql){
    statements.push(sql);
    if(sql==='SELECT state FROM exchanges WHERE id=$1 FOR UPDATE') return {rows:[{state:'NEGOTIATING'}]};
    if(sql==='SELECT account_status FROM users WHERE id=$1 FOR SHARE') return {rows:[{account_status:'ACTIVE'}]};
    if(sql.startsWith('SELECT user_id FROM exchange_participants')) return {rows:[{user_id:'user-a'},{user_id:'user-b'}]};
    if(sql.startsWith('INSERT INTO exchange_messages')) return {rows:[{id:'42',exchangeId:'exchange-1',senderUserId:'user-a',body:'Bonjour',createdAt:new Date()}]};
    if(sql.startsWith('INSERT INTO notification_outbox')) throw new Error('OUTBOX_UNAVAILABLE');
    return {rows:[]};
  },release(){}};
  const adapter=createPostgresExchangeMessaging({async query(){return {rows:[]};},async connect(){return client;}});
  await assert.rejects(adapter.sendExchangeMessage('exchange-1','user-a','Bonjour'),/OUTBOX_UNAVAILABLE/);
  assert.ok(statements.some(sql=>sql.startsWith('INSERT INTO exchange_messages')));
  assert.ok(statements.some(sql=>sql.startsWith('INSERT INTO notification_outbox')));
  assert.equal(statements.at(-1),'ROLLBACK');
  assert.equal(statements.includes('COMMIT'),false);
});

test('recipient can mark incoming messages read once and sender can inspect private receipts', async()=>{
  const {handler}=setup();
  const sent=await call(handler,{method:'POST',url:'/api/v1/exchanges/exchange-1/messages',body:{body:'Bonjour'}});
  const id=String(sent.body.message.id);
  const marked=await call(handler,{method:'POST',actor:'user-b',url:'/api/v1/exchanges/exchange-1/messages/read',body:{messageIds:[id]}});
  assert.equal(marked.status,200);
  assert.equal(marked.body.reads.length,1);
  const repeated=await call(handler,{method:'POST',actor:'user-b',url:'/api/v1/exchanges/exchange-1/messages/read',body:{messageIds:[id]}});
  assert.equal(repeated.status,200);
  const receipts=await call(handler,{url:`/api/v1/exchanges/exchange-1/messages/${id}/reads`});
  assert.equal(receipts.status,200);
  assert.equal(receipts.body.reads.length,1);
  assert.equal(receipts.body.reads[0].userId,'user-b');
  const forbidden=await call(handler,{actor:'user-b',url:`/api/v1/exchanges/exchange-1/messages/${id}/reads`});
  assert.equal(forbidden.status,403);
});

test('read receipts reject outsiders, invalid ids and messages not belonging to the exchange',async()=>{
  const {handler}=setup();
  const outsider=await call(handler,{actor:'user-c',method:'POST',url:'/api/v1/exchanges/exchange-1/messages/read',body:{messageIds:['1']}});
  assert.equal(outsider.status,403);
  const invalid=await call(handler,{actor:'user-b',method:'POST',url:'/api/v1/exchanges/exchange-1/messages/read',body:{messageIds:[]}});
  assert.equal(invalid.status,400);
  const missing=await call(handler,{actor:'user-b',method:'POST',url:'/api/v1/exchanges/exchange-1/messages/read',body:{messageIds:['999']}});
  assert.equal(missing.status,400);
});

test('PostgreSQL read receipts validate membership and message scope before insertion',async()=>{
  const statements=[];
  const pool={async query(sql,params=[]){statements.push({sql,params});
    if(sql.startsWith('SELECT 1 FROM exchange_participants')) return {rows:[{ok:1}]};
    if(sql.startsWith('SELECT id FROM exchange_messages')) return {rows:[{id:'51'}]};
    if(sql.startsWith('INSERT INTO exchange_message_reads')) return {rows:[{exchangeId:'exchange-1',messageId:'51',userId:'user-b',readAt:new Date()}]};
    return {rows:[]};
  },async connect(){throw new Error('NOT_USED');}};
  const adapter=createPostgresExchangeMessaging(pool);
  const rows=await adapter.markExchangeMessagesRead('exchange-1','user-b',['51']);
  assert.equal(rows.length,1);
  assert.ok(statements.findIndex(x=>x.sql.startsWith('SELECT id FROM exchange_messages')) < statements.findIndex(x=>x.sql.startsWith('INSERT INTO exchange_message_reads')));
});


test('private message stream emits metadata only to exchange participants', async () => {
  const { repository } = setup();
  const events = [];
  const unsubscribe = await repository.subscribeExchangeMessages('exchange-1', 'user-b', event => events.push(event));
  await repository.sendExchangeMessage('exchange-1', 'user-a', 'Contenu privé qui ne doit pas fuiter dans le flux');
  assert.equal(events.length, 1);
  assert.equal(events[0].exchangeId, 'exchange-1');
  assert.equal(events[0].senderUserId, 'user-a');
  assert.equal(typeof events[0].messageId, 'string');
  assert.equal('body' in events[0], false);
  unsubscribe();
  await repository.sendExchangeMessage('exchange-1', 'user-a', 'Après fermeture');
  assert.equal(events.length, 1);
  await assert.rejects(repository.subscribeExchangeMessages('exchange-1', 'user-c', () => {}), /NOT_A_PARTICIPANT/);
});


test('PostgreSQL sender status is locked and suspended senders are rejected before message insert', async()=>{
  const statements=[];
  const client={async query(sql){
    statements.push(sql);
    if(sql==='SELECT state FROM exchanges WHERE id=$1 FOR UPDATE') return {rows:[{state:'NEGOTIATING'}]};
    if(sql==='SELECT account_status FROM users WHERE id=$1 FOR SHARE') return {rows:[{account_status:'SUSPENDED'}]};
    return {rows:[]};
  },release(){}};
  const adapter=createPostgresExchangeMessaging({async query(){return {rows:[]};},async connect(){return client;}});
  await assert.rejects(adapter.sendExchangeMessage('exchange-1','user-a','Interdit'),/ACCOUNT_NOT_ACTIVE/);
  assert.ok(statements.includes('SELECT account_status FROM users WHERE id=$1 FOR SHARE'));
  assert.equal(statements.some(sql=>sql.startsWith('INSERT INTO exchange_messages')),false);
  assert.equal(statements.at(-1),'ROLLBACK');
});

test('SSE endpoint authenticates and streams metadata only to an exchange participant', async () => {
  const { repository, handler } = setup();
  const req = new EventEmitter(); req.method = 'GET'; req.url = '/api/v1/exchanges/exchange-1/messages/events'; req.headers = { authorization: 'Bearer user-b' };
  const res = new EventEmitter(); res.headers = {}; res.destroyed = false; res.writableEnded = false; res.output = '';
  res.writeHead = (status, headers = {}) => { res.status = status; Object.assign(res.headers, headers); };
  res.write = chunk => { res.output += chunk; return true; };
  const pending = handler(req, res);
  await pending;
  assert.equal(res.status, 200);
  assert.match(res.headers['content-type'], /text\/event-stream/);
  await repository.sendExchangeMessage('exchange-1', 'user-a', 'Texte confidentiel');
  assert.match(res.output, /event: message/);
  assert.match(res.output, /messageId/);
  assert.doesNotMatch(res.output, /Texte confidentiel/);
  res.destroyed = true; res.emit('close');
});
