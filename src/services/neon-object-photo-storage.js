import { createHash, createHmac, randomUUID } from 'node:crypto';

const SIGNATURES = new Map([
  ['image/jpeg', (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['image/png', (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))],
  ['image/webp', (b) => b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP']
]);
const EXTENSIONS = new Map([['image/jpeg', '.jpg'], ['image/png', '.png'], ['image/webp', '.webp']]);
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const hmac = (key, value, encoding) => createHmac('sha256', key).update(value).digest(encoding);

function awsEncode(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}
function signingKey(secret, date, region) {
  const dateKey = hmac('AWS4' + secret, date);
  const regionKey = hmac(dateKey, region);
  const serviceKey = hmac(regionKey, 's3');
  return hmac(serviceKey, 'aws4_request');
}
function objectPath(bucket, key) {
  return '/' + [bucket, ...key.split('/')].map(awsEncode).join('/');
}

export function createNeonObjectPhotoStorage({
  endpoint, region, bucket, accessKeyId, secretAccessKey,
  maxBytes = 8 * 1024 * 1024, fetchImpl = globalThis.fetch, now = () => new Date()
} = {}) {
  if (![endpoint, region, bucket, accessKeyId, secretAccessKey].every((v) => typeof v === 'string' && v.trim())) {
    throw new Error('NEON_OBJECT_STORAGE_CONFIG_REQUIRED');
  }
  if (typeof fetchImpl !== 'function') throw new Error('PHOTO_STORAGE_FETCH_REQUIRED');
  const base = new URL(endpoint);
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) {
    throw new Error('INVALID_NEON_OBJECT_STORAGE_ENDPOINT');
  }
  async function request(method, key, body, contentType) {
    const date = now().toISOString().replace(/[:-]|\.\d{3}/g, '');
    const day = date.slice(0, 8);
    const payloadHash = sha256(body ?? Buffer.alloc(0));
    const path = objectPath(bucket, key);
    const host = base.host;
    // Fetch supplies Host from the URL; it is a forbidden request header.
    const headers = {
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': date
    };
    if (contentType) headers['content-type'] = contentType;
    const canonicalValues = { ...headers, host };
    const signedHeaders = Object.keys(canonicalValues).sort().join(';');
    const canonicalHeaders = Object.keys(canonicalValues).sort().map((name) => name + ':' + String(canonicalValues[name]).trim() + '\n').join('');
    const canonicalRequest = [method, path, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');
    const scope = day + '/' + region + '/s3/aws4_request';
    const stringToSign = ['AWS4-HMAC-SHA256', date, scope, sha256(canonicalRequest)].join('\n');
    const signature = hmac(signingKey(secretAccessKey, day, region), stringToSign, 'hex');
    headers.authorization = 'AWS4-HMAC-SHA256 Credential=' + accessKeyId + '/' + scope + ', SignedHeaders=' + signedHeaders + ', Signature=' + signature;
    const response = await fetchImpl(new URL(path, base.origin), { method, headers, body: body ?? undefined });
    if (!response.ok) {
      const error = new Error('PHOTO_STORAGE_' + method + '_FAILED');
      error.status = response.status;
      throw error;
    }
    return response;
  }
  function validateKey(key) {
    if (typeof key !== 'string' || !/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(key)) throw new Error('INVALID_PHOTO_KEY');
    return key;
  }
  return {
    async put({ bytes, declaredContentType } = {}) {
      if (!Buffer.isBuffer(bytes) || bytes.length < 1 || bytes.length > maxBytes) throw new Error('INVALID_PHOTO_SIZE');
      const detector = SIGNATURES.get(declaredContentType);
      if (!detector || !detector(bytes)) throw new Error('PHOTO_CONTENT_MISMATCH');
      const id = randomUUID();
      const storageKey = id + EXTENSIONS.get(declaredContentType);
      await request('PUT', storageKey, bytes, declaredContentType);
      return Object.freeze({ id, storageKey, contentType: declaredContentType, byteSize: bytes.length });
    },
    async get(storageKey) {
      const response = await request('GET', validateKey(storageKey));
      return Buffer.from(await response.arrayBuffer());
    },
    async remove(storageKey) {
      await request('DELETE', validateKey(storageKey));
    }
  };
}
