import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';

test('notification preferences have safe defaults and mandatory security channel', async () => {
  const repo=createMemoryRepository({users:[{id:'u1',email:'u1@example.test',accountStatus:'ACTIVE'}]});
  assert.deepEqual(await repo.getNotificationPreferences('u1'),{userId:'u1',messages:true,exchangeUpdates:true,communityUpdates:false,marketing:false,security:true});
});

test('member can update only explicit boolean notification preferences', async () => {
  const repo=createMemoryRepository({users:[{id:'u1',email:'u1@example.test',accountStatus:'ACTIVE'}]});
  const saved=await repo.updateNotificationPreferences('u1',{messages:false,exchangeUpdates:true,communityUpdates:true,marketing:false});
  assert.equal(saved.messages,false);
  assert.equal(saved.communityUpdates,true);
  assert.equal(saved.security,true);
  await assert.rejects(repo.updateNotificationPreferences('u1',{messages:false,exchangeUpdates:true,communityUpdates:true,marketing:false,security:false}),/INVALID_NOTIFICATION_PREFERENCES/);
  await assert.rejects(repo.updateNotificationPreferences('u1',{messages:'no',exchangeUpdates:true,communityUpdates:true,marketing:false}),/INVALID_NOTIFICATION_PREFERENCES/);
});
