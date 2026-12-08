import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSSRApp} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {ItemTipContent, RockTip, useToolTip, resolveItemBinding} from '../dist/virtigia-tips.es.js';

const base = {id: 'sword', name: 'Miecz', category: 'oneHanded', rarity: 'common', price: 0};
const render = async (attributes, tipVersion = 'retro') =>
 renderToString(createSSRApp(ItemTipContent, {item: {...base, attributes}, tipVersion}));
const bindingLines = html => html.match(/Wiąże|Związany/g) ?? [];

test('binding enum renders exactly one line in every version', async () => {
 const cases = {
  BINDS_ON_EQUIP: 'Wiąże po założeniu',
  BOUND: 'Związany z właścicielem<',
  PERMANENTLY_BOUND: 'Związany z właścicielem na stałe',
  BINDS_PERMANENTLY_ON_BUY: 'Wiąże na stałe po kupieniu',
 };
 for (const tipVersion of ['retro', 'legacy', 'modern']) {
  for (const [binding, text] of Object.entries(cases)) {
   const html = await render({binding}, tipVersion);
   assert.ok(html.includes(text), `${tipVersion} ${binding}`);
   assert.equal(bindingLines(html).length, 1, `${tipVersion} ${binding}`);
  }
 }
});

test('legacy flags still render, and mixed flags show only the strongest', async () => {
 assert.ok((await render({isBoundToOwner: true})).includes('Związany z właścicielem<'));
 const mixed = await render({isPermanentlyBounded: true, isBindsAfterEquip: true, isBoundToOwner: true});
 assert.ok(mixed.includes('Związany z właścicielem na stałe'));
 assert.equal(bindingLines(mixed).length, 1);
});

test('binding wins over legacy flags and unbound items show nothing', async () => {
 assert.equal(resolveItemBinding({binding: 'BOUND', isPermanentlyBounded: true}), 'BOUND');
 assert.equal(resolveItemBinding({isBindsAfterEquip: true}), 'BINDS_ON_EQUIP');
 assert.equal(resolveItemBinding({binding: 'NOPE'}), undefined);
 assert.equal(resolveItemBinding({isBoundToOwner: false}), undefined);
 assert.equal(bindingLines(await render({strength: 5})).length, 0);
});


test('talisman activation and binding render together without duplicate binding lines', async () => {
 for (const tipVersion of ['retro', 'legacy', 'modern']) {
  for (const binding of ['BINDS_ON_EQUIP', 'BOUND', 'PERMANENTLY_BOUND']) {
   const tip = activated => renderToString(createSSRApp(ItemTipContent, {item: {...base, category: 'talismans', activated, attributes: {binding}}, tipVersion}));
   const inactive = await tip(false);
   assert.ok(inactive.includes('Przeciągnij na Postać, by aktywować'));
   assert.ok(!inactive.includes('Aktywny i'));
   const active = await tip(true);
   assert.ok(active.includes(binding === 'PERMANENTLY_BOUND' ? 'Aktywny i związany z właścicielem na stałe' : 'Aktywny i związany z właścicielem'));
   assert.ok(!active.includes('Przeciągnij'));
   assert.ok(!active.includes('Wiąże po założeniu'));
   assert.equal((active.match(/związany z właścicielem/g) ?? []).length, 1);
  }
 }
});


test('actual RockTip uses activation-aware content in classic as well as modern', async () => {
 const {state} = useToolTip();
 try {
  for (const activated of [false, true]) {
   state.value.itemPayload = {schema:{inner:{...base,category:'talismans',activated,attributes:{binding:activated?'BOUND':'BINDS_ON_EQUIP'}},showId:false}};
   for (const tipVersion of ['legacy','retro','modern']) {
    const html = await renderToString(createSSRApp(RockTip,{tipVersion}));
    assert.ok(html.includes(activated ? 'Aktywny i związany z właścicielem' : 'Przeciągnij na Postać, by aktywować'), tipVersion);
   }
  }
 } finally { state.value.itemPayload = false; }
});
