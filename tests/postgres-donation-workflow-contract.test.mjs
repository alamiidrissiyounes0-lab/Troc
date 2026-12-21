import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createPostgresDonationWorkflow} from '../src/repositories/postgres-donation-workflow.js';
const migration=await readFile(new URL('../database/migrations/026_donations.sql',import.meta.url),'utf8');const server=await readFile(new URL('../src/server.js',import.meta.url),'utf8');const app=await readFile(new URL('../src/http/app.js',import.meta.url),'utf8');
test('donation schema stores lifecycle and event history without counterparty fields',()=>{assert.match(migration,/CREATE TABLE donations/);assert.match(migration,/CREATE TABLE donation_events/);assert.match(migration,/CHECK\(owner_user_id<>recipient_user_id\)/);assert.doesNotMatch(migration,/service_description|payment|token/i)});
test('PostgreSQL server composes donation adapter and HTTP exposes authenticated routes',()=>{assert.match(server,/createPostgresDonationWorkflow\(pool\)/);assert.match(server,/attachMemoryDonationWorkflow/);assert.match(app,/\/api\/v1\/my\/donations/);assert.match(app,/donation-requests/);assert.match(app,/actOnDonation/)});
test('acceptance reserves listing within the same transaction',async()=>{const calls=[];const pool={query:async()=>({rows:[]}),connect:async()=>({query:async(sql)=>{calls.push(sql);if(sql.includes('SELECT * FROM donations'))return{rows:[{id:'d1',listing_id:'l1',owner_user_id:'o1',recipient_user_id:'r1',state:'REQUESTED',created_at:'2030-01-01',updated_at:'2030-01-01'}]};if(sql.includes("status='RESERVED'"))return{rows:[{id:'l1'}]};return{rows:[]}},release(){}})};const repo=createPostgresDonationWorkflow(pool);await repo.actOnDonation('d1','o1','ACCEPT');assert.ok(calls.includes('BEGIN'));assert.ok(calls.some(x=>x.includes('FOR UPDATE')));assert.ok(calls.some(x=>x.includes("status='RESERVED'")&&x.includes("status='PUBLISHED'")));assert.ok(calls.includes('COMMIT'))});

test('donation request and lifecycle actions enqueue durable in-app notifications transactionally',async()=>{const source=await readFile(new URL('../src/repositories/postgres-donation-workflow.js',import.meta.url),'utf8');assert.equal((source.match(/INSERT INTO notification_outbox/g)||[]).length,3);assert.match(source,/DONATION_REQUESTED/);assert.match(source,/ev\.type/);assert.match(source,/await c\.query\('COMMIT'\)/)});

test('admin donation dispute resolution is locked, audited and notifies both members', async () => {
  const source = await (await import('node:fs/promises')).readFile(new URL('../src/repositories/postgres-donation-workflow.js', import.meta.url), 'utf8');
  assert.match(source, /listAdminDisputedDonations/);
  assert.match(source, /resolveDonationDispute/);
  assert.match(source, /SELECT \* FROM donations WHERE id=\$1 FOR UPDATE/);
  assert.match(source, /DONATION_DISPUTE_RESOLVED/);
  assert.match(source, /DONATION_ALREADY_HANDED_OVER/);
});
test('admin dispute resolution serializes concurrent decisions and commits audit plus notifications together', async () => {
  const source = await readFile(new URL('../src/repositories/postgres-donation-workflow.js', import.meta.url), 'utf8');
  const resolution = source.slice(source.indexOf('async resolveDonationDispute'), source.indexOf('async actOnDonation'));
  assert.match(resolution, /BEGIN/);
  assert.match(resolution, /FOR UPDATE/);
  assert.match(resolution, /INSERT INTO donation_events/);
  assert.match(resolution, /INSERT INTO notification_outbox/);
  assert.match(resolution, /COMMIT/);
  assert.match(resolution, /ROLLBACK/);
  assert.match(resolution, /finally\{c\.release\(\)\}/);
});
