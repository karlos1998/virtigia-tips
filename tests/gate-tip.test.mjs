import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSSRApp} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {RockTip, useToolTip} from '../dist/virtigia-tips.es.js';

async function renderGate(inner, props = {}) {
 const {state} = useToolTip();
 state.value.gatePayload = {schema: {inner: {name: 'Pokój 1', levelCapTop: 0, levelCapBottom: 0, locked: false, ...inner}}};
 try {
  return await renderToString(createSSRApp(RockTip, props));
 } finally {
  state.value.gatePayload = false;
 }
}

test('hotel room gate shows rent status instead of the generic key line', async () => {
 const cases = {FREE: 'Wolny', OCCUPIED: 'Zajęty', OWN: 'Twój pokój', KEY: 'Masz klucz'};
 for (const [status, label] of Object.entries(cases)) {
  const html = await renderGate({locked: true, hotelRoom: {status}});
  assert.match(html, /Pokój do wynajęcia/);
  assert.match(html, new RegExp(`data-rent-status="${status}"[^>]*>${label}<`));
  assert.doesNotMatch(html, /Wymaga klucza/);
 }
});

test('rent end is shown only for own room or held key', async () => {
 const rentedUntil = new Date(2026, 11, 24, 18, 5).getTime();
 for (const status of ['OWN', 'KEY']) {
  assert.match(await renderGate({hotelRoom: {status, rentedUntil}}), /Wynajem do: 24\.12\.2026 18:05/);
 }
 for (const status of ['FREE', 'OCCUPIED']) {
  assert.doesNotMatch(await renderGate({hotelRoom: {status, rentedUntil}}), /Wynajem do/);
 }
});

test('regular locked gate keeps the key requirement line', async () => {
 const html = await renderGate({locked: true});
 assert.match(html, /Wymaga klucza/);
 assert.doesNotMatch(html, /Pokój do wynajęcia/);
});

test('every tip version renders the hotel room status', async () => {
 for (const tipVersion of ['retro', 'legacy', 'modern']) {
  const html = await renderGate({hotelRoom: {status: 'OWN', rentedUntil: Date.now()}}, {tipVersion});
  assert.match(html, new RegExp(`data-version="${tipVersion}"`));
  assert.match(html, /data-type="gate"/);
  assert.match(html, /data-rent-status="OWN"[^>]*>Twój pokój</);
  assert.match(html, /Wynajem do:/);
 }
});
