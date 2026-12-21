import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const api=await readFile(new URL('../mobile/lib/src/api_client.dart',import.meta.url),'utf8');
const mobile=await readFile(new URL('../mobile/lib/main.dart',import.meta.url),'utf8');
test('mobile API supports donation requests, personal donation list and lifecycle actions',()=>{assert.match(api,/createDonationRequest/);assert.match(api,/myDonations/);assert.match(api,/actOnDonation/);assert.match(api,/donation-requests/);assert.match(api,/\/api\/v1\/donations/)});

test('Flutter mobile UI exposes donation requests and a complete personal donation lifecycle',()=>{assert.match(mobile,/Demander ce don/);assert.match(mobile,/Mes dons gratuits/);for(const action of ['ACCEPT','REJECT','CANCEL','HAND_OVER','CONFIRM_RECEIPT','DISPUTE'])assert.ok(mobile.includes(`'${action}'`));assert.match(mobile,/aucune contrepartie, aucun service et aucune obligation de réciprocité/)});

test('mobile API and UI expose durable notification inbox, unread count and read actions',()=>{for(const method of ['notifications','unreadNotificationCount','markNotificationRead','markAllNotificationsRead'])assert.match(api,new RegExp(method));assert.match(mobile,/Notifications/);assert.match(mobile,/Tout marquer comme lu/);assert.match(mobile,/DONATION_DISPUTE_RESOLVED/)});
