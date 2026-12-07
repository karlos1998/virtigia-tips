import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSSRApp} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {ItemTipContent, resolveLegendaryBonuses} from '../dist/virtigia-tips.es.js';

const base = {id: 'ring', name: 'Pierścień', category: 'rings', rarity: 'legendary', price: 0};
const render = async (attributes, tipVersion = 'retro') =>
 renderToString(createSSRApp(ItemTipContent, {item: {...base, attributes}, tipVersion}));

test('every legendary bonus renders its own line in every version', async () => {
 const attributes = {legendaryBonuses: [{type: 'superCriticalHitChance', value: 10}, {type: 'pushBack', value: 8}]};
 for (const tipVersion of ['retro', 'legacy', 'modern']) {
  const html = await render(attributes, tipVersion);
  assert.ok(html.includes('Cios bardzo krytyczny: <span data-role="value">10%</span>'), tipVersion);
  assert.ok(html.includes('Odrzut: <span data-role="value">8%</span>'), tipVersion);
  assert.equal((html.match(/data-stat="legendaryBonuses"/g) ?? []).length, 1, tipVersion);
 }
});

test('legacy legendaryBon snapshots still render', async () => {
 const html = await render({legendaryBon: ['curseChanceAfterDoHit', '7']});
 assert.ok(html.includes('Klątwa: podczas udanego ataku <span data-role="value">7%</span>'));
});

test('resolver prefers legendaryBonuses and drops unknown entries', () => {
 assert.deepEqual(resolveLegendaryBonuses({
  legendaryBonuses: [{type: 'pushBack', value: '8'}, null, {type: 'pushBack', value: 'x'}],
  legendaryBon: ['superCriticalHitChance', 10],
 }), [{type: 'pushBack', value: 8}]);
 assert.deepEqual(resolveLegendaryBonuses({legendaryBon: ['pushBack']}), []);
 assert.deepEqual(resolveLegendaryBonuses(undefined), []);
});

test('items without legendary bonuses or with unknown types show no section', async () => {
 assert.ok(!(await render({strength: 5})).includes('legendaryBonuses'));
 assert.ok(!(await render({legendaryBonuses: [{type: 'glareChanceAfterGetHit', value: 5}]})).includes('data-stat="legendaryBonuses"'));
});
