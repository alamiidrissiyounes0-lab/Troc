import test from 'node:test';
import assert from 'node:assert/strict';
import { assignExchangeRecipients, validateExchangeProposal, MAX_EXCHANGE_PARTICIPANTS } from '../src/domain/exchange-workflow.js';

test('circular exchange explicitly routes each listing to the next participant', () => {
  const participants = ['yassine', 'nadia', 'karim'];
  const routed = assignExchangeRecipients(participants, [
    { listingId: 'tv', offeredByUserId: 'yassine' },
    { listingId: 'laptop', offeredByUserId: 'nadia' },
    { listingId: 'bike', offeredByUserId: 'karim' }
  ]);
  assert.deepEqual(routed.map(x => [x.offeredByUserId, x.recipientUserId]), [
    ['yassine', 'nadia'], ['nadia', 'karim'], ['karim', 'yassine']
  ]);
});

test('four-member route closes the cycle and rejects a forged recipient', () => {
  const participants = ['a', 'b', 'c', 'd'];
  const routed = assignExchangeRecipients(participants, participants.map((id, i) => ({ listingId: `l${i}`, offeredByUserId: id })));
  assert.deepEqual(routed.map(x => x.recipientUserId), ['b', 'c', 'd', 'a']);
  assert.throws(() => assignExchangeRecipients(participants, [{ listingId: 'l1', offeredByUserId: 'a', recipientUserId: 'c' }]), { message: 'INVALID_EXCHANGE_RECIPIENT' });
});

test('recipient routing requires each offer owner to be a participant', () => {
  assert.throws(() => assignExchangeRecipients(['a', 'b'], [{ listingId: 'x', offeredByUserId: 'outsider' }]), { message: 'INVALID_LISTING_ASSIGNMENT' });
  assert.equal(validateExchangeProposal({ initiatorUserId: 'a', participantIds: ['a', 'b'], listings: [{ listingId: 'x', offeredByUserId: 'a' }, { listingId: 'y', offeredByUserId: 'b' }] }).valid, true);
});

test('circular routing supports up to eight participants and rejects larger groups', () => {
  const participants = Array.from({ length: MAX_EXCHANGE_PARTICIPANTS }, (_, i) => `member-${i}`);
  const listings = participants.map((id, i) => ({ listingId: `listing-${i}`, offeredByUserId: id }));
  const routed = assignExchangeRecipients(participants, listings);
  assert.equal(routed.length, 8);
  assert.equal(routed[7].recipientUserId, participants[0]);
  assert.throws(() => assignExchangeRecipients([...participants, 'member-8'], [...listings, { listingId: 'listing-8', offeredByUserId: 'member-8' }]), { message: 'INVALID_EXCHANGE_ROUTE' });
  assert.equal(validateExchangeProposal({ initiatorUserId: participants[0], participantIds: [...participants, 'member-8'], listings: [...listings, { listingId: 'listing-8', offeredByUserId: 'member-8' }] }).code, 'INVALID_PARTICIPANTS');
});
