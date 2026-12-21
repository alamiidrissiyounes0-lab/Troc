import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const api = readFileSync(new URL('../mobile/lib/src/api_client.dart', import.meta.url), 'utf8');
test('Flutter API client exposes authenticated loan request, inbox and action methods', () => {
  assert.match(api, /createLoanRequest\(String listingId/);
  assert.match(api, /\/api\/v1\/listings\/\$\{Uri\.encodeComponent\(listingId\)\}\/loan-requests/);
  assert.match(api, /Future<List<dynamic>> myLoans\(\)/);
  assert.match(api, /\/api\/v1\/my\/loans/);
  assert.match(api, /actOnLoan\(String loanId, String action/);
  assert.match(api, /\/api\/v1\/loans\/\$\{Uri\.encodeComponent\(loanId\)\}\/actions/);
});
