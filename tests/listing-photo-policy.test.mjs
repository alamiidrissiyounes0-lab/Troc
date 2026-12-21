import test from 'node:test';
import assert from 'node:assert/strict';
import { canDisplayListingPhoto, MAX_LISTING_PHOTOS, MAX_PHOTO_BYTES, validateListingPhoto } from '../src/domain/listing-photo-policy.js';

test('accepts JPEG, PNG and WebP photo metadata within limits', () => {
  for (const contentType of ['image/jpeg', 'image/png', 'image/webp']) {
    assert.deepEqual(validateListingPhoto({ contentType, byteSize: 1024, position: 0 }), { valid: true });
  }
});
test('rejects SVG, unknown formats and oversized photos', () => {
  assert.equal(validateListingPhoto({ contentType: 'image/svg+xml', byteSize: 100, position: 0 }).code, 'UNSUPPORTED_PHOTO_TYPE');
  assert.equal(validateListingPhoto({ contentType: 'image/jpeg', byteSize: MAX_PHOTO_BYTES + 1, position: 0 }).code, 'INVALID_PHOTO_SIZE');
});
test('limits a listing to eight indexed photo positions', () => {
  assert.equal(MAX_LISTING_PHOTOS, 8);
  assert.equal(validateListingPhoto({ contentType: 'image/jpeg', byteSize: 10, position: 7 }).valid, true);
  assert.equal(validateListingPhoto({ contentType: 'image/jpeg', byteSize: 10, position: 8 }).code, 'INVALID_PHOTO_POSITION');
});
test('only approved photos on published listings may be displayed', () => {
  assert.equal(canDisplayListingPhoto({ listingStatus: 'PUBLISHED', moderationStatus: 'APPROVED' }), true);
  assert.equal(canDisplayListingPhoto({ listingStatus: 'PUBLISHED', moderationStatus: 'PENDING' }), false);
  assert.equal(canDisplayListingPhoto({ listingStatus: 'DRAFT', moderationStatus: 'APPROVED' }), false);
});
