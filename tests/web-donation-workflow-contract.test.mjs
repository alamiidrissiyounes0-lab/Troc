import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const app=await readFile(new URL('../web/app.js',import.meta.url),'utf8');const html=await readFile(new URL('../web/index.html',import.meta.url),'utf8');
test('web listing detail lets another authenticated member request a donation without offering a counterparty',()=>{assert.match(app,/Demander ce don gratuit/);assert.match(app,/donation-requests/);assert.match(app,/Aucune contrepartie/)});
test('web personal donation area exposes owner and recipient lifecycle actions',()=>{assert.match(html,/id="open-donations"/);assert.match(html,/id="donations-dialog"/);for(const action of ['ACCEPT','REJECT','HAND_OVER','CONFIRM_RECEIPT','DISPUTE'])assert.match(app,new RegExp(action))});
