import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createAuthService } from '../src/security/auth-service.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';

function call(handler, { method='GET', url='/', body, cookie } = {}) {
  const req = new EventEmitter();
  req.method = method; req.url = url;
  req.headers = { host:'localhost', origin:'http://localhost', ...(cookie ? { cookie } : {}) };
  req.setEncoding = () => {};
  const res = { headers:{}, writeHead(status, headers={}) { this.status=status; Object.assign(this.headers,headers); }, end(data) { this.body=data; } };
  const pending = handler(req,res);
  setImmediate(() => { if (body !== undefined) req.emit('data', JSON.stringify(body)); req.emit('end'); });
  return pending.then(() => ({ status:res.status, headers:res.headers, body:res.body ? JSON.parse(res.body) : null }));
}

for (const count of [3,4,5]) {
  test(count === 5 ? 'HTTP circular proposal rejects five participants' : `HTTP circular journey: ${count} members consent and complete every routed transfer`, async () => {
    const repository = attachMemoryExchangeWorkflow(createMemoryRepository());
    const handler = createHandler({ repository, authService:createAuthService({ repository }) });
    const members = [];
    const outsiderEmail = `circle-${count}-outsider@example.test`;
    const outsiderReg = await call(handler,{method:'POST',url:'/api/v1/auth/register',body:{email:outsiderEmail,password:'LongPassword!2026'}});
    assert.equal(outsiderReg.status,201);
    const outsiderLogin = await call(handler,{method:'POST',url:'/api/v1/auth/login',body:{email:outsiderEmail,password:'LongPassword!2026'}});
    assert.equal(outsiderLogin.status,200);
    const outsiderCookie = outsiderLogin.headers['set-cookie'].split(';')[0];
    for (let i=0;i<count;i++) {
      const email = `circle-${count}-${i}@example.test`;
      const registered = await call(handler,{method:'POST',url:'/api/v1/auth/register',body:{email,password:'LongPassword!2026'}});
      assert.equal(registered.status,201,JSON.stringify(registered.body));
      const login = await call(handler,{method:'POST',url:'/api/v1/auth/login',body:{email,password:'LongPassword!2026'}});
      assert.equal(login.status,200,JSON.stringify(login.body));
      members.push({ cookie:login.headers['set-cookie'].split(';')[0], id:registered.body.user.id });
    }
    const listings = [];
    for (let i=0;i<count;i++) {
      const published = await call(handler,{method:'POST',url:'/api/v1/listings',cookie:members[i].cookie,body:{
        listingType:'GOODS',title:`Objet circulaire ${count}-${i}`,
        description:'Objet en bon état, description complète pour le test de parcours.',
        category:'Maison',city:'Casablanca'
      }});
      assert.equal(published.status,201,JSON.stringify(published.body));
      listings.push(published.body.listing);
    }
    const proposal = await call(handler,{method:'POST',url:'/api/v1/exchanges',cookie:members[0].cookie,body:{
      participantIds:members.map(m=>m.id),
      listings:listings.map((listing,i)=>({listingId:listing.id,offeredByUserId:members[i].id}))
    }});
    if (count === 5) {
      assert.equal(proposal.status,409,JSON.stringify(proposal.body));
      assert.equal(proposal.body.error,'INVALID_PARTICIPANTS');
      return;
    }
    assert.equal(proposal.status,201,JSON.stringify(proposal.body));
    assert.equal(proposal.body.exchange.exchangeType,'CIRCULAR');
    const exchangeId = proposal.body.exchange.id;
    const firstConsent = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/consent`,cookie:members[1].cookie,body:{consent:true}});
    assert.equal(firstConsent.status,200,JSON.stringify(firstConsent.body));
    const prematureStart = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/start`,cookie:members[0].cookie,body:{}});
    assert.equal(prematureStart.status,409);
    for (const member of members.slice(2)) {
      const consent = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/consent`,cookie:member.cookie,body:{consent:true}});
      assert.equal(consent.status,200,JSON.stringify(consent.body));
    }
    for (const member of members) {
      const ready = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/start`,cookie:member.cookie,body:{}});
      assert.equal(ready.status,200,JSON.stringify(ready.body));
    }
    const assignments = proposal.body.exchange.listingAssignments;
    assert.equal(assignments.length,count);
    for (let i=0;i<count;i++) {
      const assignment = assignments[i];
      const ownerIndex = members.findIndex(m=>m.id===assignment.offeredByUserId);
      const recipientIndex = members.findIndex(m=>m.id===assignment.recipientUserId);
      assert.notEqual(ownerIndex,-1); assert.notEqual(recipientIndex,-1);
      assert.equal(recipientIndex,(ownerIndex+1)%count);
      if (i===0) {
        const outsiderHandover = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/transfers/${assignment.listingId}/hand-over`,cookie:outsiderCookie,body:{}});
        assert.equal(outsiderHandover.status,403);
        assert.equal(outsiderHandover.body.error,'NOT_TRANSFER_OWNER');
        const recipientHandover = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/transfers/${assignment.listingId}/hand-over`,cookie:members[recipientIndex].cookie,body:{}});
        assert.equal(recipientHandover.status,403);
        assert.equal(recipientHandover.body.error,'NOT_TRANSFER_OWNER');
      }
      const handed = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/transfers/${assignment.listingId}/hand-over`,cookie:members[ownerIndex].cookie,body:{}});
      assert.equal(handed.status,200,JSON.stringify(handed.body));
      if (i===0) {
        const ownerReceipt = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/transfers/${assignment.listingId}/receipt`,cookie:members[ownerIndex].cookie,body:{received:true}});
        assert.equal(ownerReceipt.status,403);
        assert.equal(ownerReceipt.body.error,'NOT_TRANSFER_RECIPIENT');
      }
      const received = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/transfers/${assignment.listingId}/receipt`,cookie:members[recipientIndex].cookie,body:{received:true}});
      assert.equal(received.status,200,JSON.stringify(received.body));
    }
    const beforeCompletion = await call(handler,{method:'GET',url:'/api/v1/my/exchanges',cookie:members[0].cookie});
    assert.equal(beforeCompletion.status,200);
    assert.equal(beforeCompletion.body.exchanges.find(x=>x.id===exchangeId)?.state,'IN_PROGRESS');
    for (const member of members) {
      const confirmation = await call(handler,{method:'POST',url:`/api/v1/exchanges/${exchangeId}/confirm-completion`,cookie:member.cookie,body:{}});
      assert.equal(confirmation.status,200,JSON.stringify(confirmation.body));
    }
    const final = await call(handler,{method:'GET',url:'/api/v1/my/exchanges',cookie:members[0].cookie});
    assert.equal(final.status,200);
    assert.equal(final.body.exchanges.find(x=>x.id===exchangeId)?.state,'COMPLETED');
  });
}
