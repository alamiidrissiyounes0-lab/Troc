import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createAuthService } from '../src/security/auth-service.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';

function call(handler, { method='GET', url='/', body, cookie } = {}) {
  const req = new EventEmitter();
  req.method = method; req.url = url; req.headers = { host:'localhost', origin:'http://localhost', ...(cookie ? { cookie } : {}) };
  req.setEncoding = () => {};
  const res = { headers:{}, writeHead(status, headers={}) { this.status=status; Object.assign(this.headers,headers); }, end(data) { this.body=data; } };
  const pending = handler(req,res);
  setImmediate(() => { if (body !== undefined) req.emit('data', JSON.stringify(body)); req.emit('end'); });
  return pending.then(() => ({ status:res.status, headers:res.headers, body:res.body ? JSON.parse(res.body) : null }));
}

test('HTTP journey: two members publish, accept, hand over and confirm a direct exchange', async () => {
  const repository = attachMemoryExchangeWorkflow(createMemoryRepository());
  const authService = createAuthService({ repository });
  const handler = createHandler({ repository, authService });
  async function member(email) {
    const registered = await call(handler,{method:'POST',url:'/api/v1/auth/register',body:{email,password:'LongPassword!2026'}});
    assert.equal(registered.status,201);
    const login = await call(handler,{method:'POST',url:'/api/v1/auth/login',body:{email,password:'LongPassword!2026'}});
    assert.equal(login.status,200);
    return login.headers['set-cookie'].split(';')[0];
  }
  const cookieA = await member('journey-a@example.test');
  const cookieB = await member('journey-b@example.test');
  const outsiderCookie = await member('journey-outsider@example.test');
  async function publish(cookie,title) {
    const result = await call(handler,{method:'POST',url:'/api/v1/listings',cookie,body:{
      listingType:'GOODS',title,description:'Objet en bon état, description détaillée pour le parcours de test.',
      category:'Maison',city:'Casablanca'
    }});
    assert.equal(result.status,201,JSON.stringify(result.body));
    return result.body.listing;
  }
  const a = await publish(cookieA,'Table basse');
  const b = await publish(cookieB,'Lampe de salon');
  const proposal = await call(handler,{method:'POST',url:'/api/v1/exchanges',cookie:cookieA,body:{
    participantIds:[a.ownerUserId,b.ownerUserId],
    listings:[{listingId:a.id,offeredByUserId:a.ownerUserId},{listingId:b.id,offeredByUserId:b.ownerUserId}]
  }});
  assert.equal(proposal.status,201,JSON.stringify(proposal.body));
  const exchangeId = proposal.body.exchange.id;
  const unauthenticatedCompletion = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/confirm-completion`,body:{}});
  assert.equal(unauthenticatedCompletion.status,401);
  const outsiderCompletion = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/confirm-completion`,cookie:outsiderCookie,body:{}});
  assert.equal(outsiderCompletion.status,403);
  assert.equal(outsiderCompletion.body.error,'NOT_A_PARTICIPANT');
  const missingCompletion = await call(handler,{method:'POST',url:'/api/v1/exchanges/missing-id/confirm-completion',cookie:cookieA,body:{}});
  assert.equal(missingCompletion.status,404);
  const publicSearch = await call(handler,{method:'GET',url:'/api/v1/listings?city=Casablanca'});
  assert.equal(publicSearch.status,200);
  assert.deepEqual(new Set(publicSearch.body.listings.map(item=>item.id)),new Set([a.id,b.id]));
  const outsiderAttempt = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/consent`,cookie:outsiderCookie,body:{consent:true}});
  assert.equal(outsiderAttempt.status,409);
  assert.equal(outsiderAttempt.body.error,'NOT_A_PARTICIPANT');
  const consent = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/consent`,cookie:cookieB,body:{consent:true}});
  assert.equal(consent.status,200,JSON.stringify(consent.body));
  for (const cookie of [cookieA,cookieB]) {
    const ready = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/start`,cookie,body:{}});
    assert.equal(ready.status,200,JSON.stringify(ready.body));
  }
  const active = await call(handler,{method:'GET',url:'/api/v1/my/exchanges',cookie:cookieA});
  assert.equal(active.status,200);
  assert.equal(active.body.exchanges[0].state,'IN_PROGRESS');
  for (const assignment of proposal.body.exchange.listingAssignments) {
    const ownerCookie = assignment.offeredByUserId === a.ownerUserId ? cookieA : cookieB;
    const recipientCookie = assignment.recipientUserId === a.ownerUserId ? cookieA : cookieB;
    const handed = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/transfers/${assignment.listingId}/hand-over`,cookie:ownerCookie,body:{}});
    assert.equal(handed.status,200,JSON.stringify(handed.body));
    const received = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/transfers/${assignment.listingId}/receipt`,cookie:recipientCookie,body:{received:true}});
    assert.equal(received.status,200,JSON.stringify(received.body));
  }
  const beforeFinalConfirmation = await call(handler,{method:'GET',url:'/api/v1/my/exchanges',cookie:cookieA});
  assert.equal(beforeFinalConfirmation.body.exchanges[0].state,'IN_PROGRESS');
  for (const cookie of [cookieA,cookieB]) {
    const confirmation = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/confirm-completion`,cookie,body:{}});
    assert.equal(confirmation.status,200,JSON.stringify(confirmation.body));
  }
  const final = await call(handler,{method:'GET',url:'/api/v1/my/exchanges',cookie:cookieA});
  assert.equal(final.body.exchanges[0].state,'COMPLETED');
});
