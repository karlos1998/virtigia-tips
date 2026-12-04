import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSSRApp} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {PinnedItemTip, clampFloatingPosition} from '../dist/virtigia-tips.es.js';

test('pinned tip renders independently of hover state with close and move controls', async () => {
    const html = await renderToString(createSSRApp(PinnedItemTip, {item: {id:'one', name:'Eliksir', category:'consumable', rarity:'unique', attributes:{quantity:9,maxQuantity:20,canSplit:true}},tipVersion:'modern'}));
    assert.match(html, /Przypięty dymek: Eliksir/);
    assert.match(html, /Zamknij przypięty dymek/);
    assert.match(html, /Użyj strzałek/);
    assert.match(html, /Można dzielić/);
});
test('floating tip stays inside game bounds including a panel larger than the game', () => {
    const bounds = {left:100,top:50,width:500,height:300};
    assert.deepEqual(clampFloatingPosition(900,-30,200,100,bounds), {x:400,y:50});
    assert.deepEqual(clampFloatingPosition(900,900,800,600,bounds), {x:100,y:50});
});
