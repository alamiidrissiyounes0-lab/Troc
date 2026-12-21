const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_LISTING_PHOTOS = 8;
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

export function validateListingPhoto({ contentType, byteSize, position, moderationStatus = 'PENDING' } = {}) {
  if (!ALLOWED_TYPES.has(contentType)) return { valid: false, code: 'UNSUPPORTED_PHOTO_TYPE' };
  if (!Number.isInteger(byteSize) || byteSize < 1 || byteSize > MAX_PHOTO_BYTES) return { valid: false, code: 'INVALID_PHOTO_SIZE' };
  if (!Number.isInteger(position) || position < 0 || position >= MAX_LISTING_PHOTOS) return { valid: false, code: 'INVALID_PHOTO_POSITION' };
  if (!['PENDING', 'APPROVED', 'REJECTED'].includes(moderationStatus)) return { valid: false, code: 'INVALID_PHOTO_MODERATION_STATUS' };
  return { valid: true };
}

export function canDisplayListingPhoto({ listingStatus, moderationStatus } = {}) {
  return listingStatus === 'PUBLISHED' && moderationStatus === 'APPROVED';
}
