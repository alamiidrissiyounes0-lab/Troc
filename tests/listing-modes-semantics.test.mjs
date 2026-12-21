import test from 'node:test';
import assert from 'node:assert/strict';
import { validateListingInput } from '../src/domain/listing-policy.js';

const base = {
  listingType: 'GOODS', title: 'Perceuse électrique',
  description: 'Perceuse en bon état, disponible à Casablanca.',
  category: 'Bricolage', city: 'Casablanca'
};

test('DONATION is a free gift and accepts no reciprocal-service condition', () => {
  assert.deepEqual(validateListingInput({ ...base, listingMode: 'DONATION' }), { valid: true });
  assert.deepEqual(validateListingInput({ ...base, listingType: 'SERVICE', listingMode: 'DONATION' }), { valid: true });
  assert.equal(validateListingInput({ ...base, listingMode: 'DONATION', loanServiceDescription: 'Aidez-moi en retour' }).code, 'UNEXPECTED_LOAN_SERVICE_DESCRIPTION');
});

test('LOAN_FOR_SERVICE is retired for new listings while legacy records remain validatable', () => {
  assert.equal(validateListingInput({ ...base, listingMode: 'LOAN_FOR_SERVICE', loanServiceDescription: 'Aider à transporter une armoire' }).code, 'LOAN_FOR_SERVICE_RETIRED');
  assert.deepEqual(validateListingInput({ ...base, listingMode: 'LOAN_FOR_SERVICE', loanServiceDescription: 'Aider à transporter une armoire' }, { allowLegacyLoanForService: true }), { valid: true });
  assert.equal(validateListingInput({ ...base, listingType: 'SERVICE', listingMode: 'LOAN_FOR_SERVICE', loanServiceDescription: 'Aider à transporter une armoire' }, { allowLegacyLoanForService: true }).code, 'LOAN_REQUIRES_GOODS');
  assert.equal(validateListingInput({ ...base, listingMode: 'LOAN_FOR_SERVICE', loanServiceDescription: '   ' }, { allowLegacyLoanForService: true }).code, 'INVALID_LOAN_SERVICE_DESCRIPTION');
});

test('EXCHANGE remains the backwards-compatible default and cannot carry loan terms', () => {
  assert.deepEqual(validateListingInput(base), { valid: true });
  assert.equal(validateListingInput({ ...base, loanServiceDescription: 'Un service en retour' }).code, 'UNEXPECTED_LOAN_SERVICE_DESCRIPTION');
});

test('unknown listing modes are rejected rather than silently treated as exchange', () => {
  assert.equal(validateListingInput({ ...base, listingMode: 'GIFT_WITH_FAVOR' }).code, 'INVALID_LISTING_MODE');
});
