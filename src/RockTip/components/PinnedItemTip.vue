<script setup lang="ts">
import {nextTick, onMounted, onUnmounted, ref, watch} from 'vue';
import ItemTipContent from './itemTipContent.vue';
import type {ItemTipContentProps} from '../typings/schematics';
import {clampFloatingPosition, type FloatingBounds} from '../utilities/floatingPosition';

const props = withDefaults(defineProps<ItemTipContentProps & {
    x?: number;
    y?: number;
    bounds?: FloatingBounds;
}>(), {x: 30, y: 30, tipVersion: 'retro'});
const emit = defineEmits<{close: []}>();
const panel = ref<HTMLElement | null>(null);
const position = ref({x: props.x, y: props.y});
const announcement = ref('');
let offset = {x: 0, y: 0};
let observer: ResizeObserver | undefined;
function move(x: number, y: number) {
    if (!panel.value) return;
    const bounds = props.bounds ?? {left: 4, top: 4, width: window.innerWidth - 8, height: window.innerHeight - 8};
    position.value = clampFloatingPosition(x, y, panel.value.offsetWidth, panel.value.offsetHeight, bounds);
}
function start(event: PointerEvent) {
    if (event.button !== 0) return;
    const handle = event.currentTarget as HTMLElement;
    offset = {x: event.clientX - position.value.x, y: event.clientY - position.value.y};
    handle.setPointerCapture(event.pointerId);
}
function drag(event: PointerEvent) {
    if ((event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) {
        move(event.clientX - offset.x, event.clientY - offset.y);
    }
}
function keyboard(event: KeyboardEvent) {
    const delta: Record<string, [number, number]> = {ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15]};
    const direction = delta[event.key];
    if (!direction) return;
    event.preventDefault();
    event.stopPropagation();
    move(position.value.x + direction[0], position.value.y + direction[1]);
    announcement.value = 'Przesunięto dymek przedmiotu';
}
function reclamp() { move(position.value.x, position.value.y); }
watch(() => props.bounds, () => nextTick(reclamp), {deep: true});
onMounted(() => {
    reclamp();
    if (typeof ResizeObserver !== 'undefined' && panel.value) {
        observer = new ResizeObserver(() => requestAnimationFrame(reclamp));
        observer.observe(panel.value);
    }
    window.addEventListener('resize', reclamp);
});
onUnmounted(() => { observer?.disconnect(); window.removeEventListener('resize', reclamp); });
</script>

<template>
    <section ref="panel" class="rockTip pinned-item-tip" data-type="item" :data-version="tipVersion" :data-rarity="item.rarity"
        :style="{left: position.x + 'px', top: position.y + 'px', maxHeight: bounds ? bounds.height + 'px' : undefined}"
        :aria-label="'Przypięty dymek: ' + item.name" @contextmenu.prevent>
        <header>
            <button type="button" class="pinned-item-tip__handle" aria-label="Przesuń dymek. Użyj strzałek lub przeciągnij."
                title="Przeciągnij lub użyj strzałek, aby przesunąć dymek" @pointerdown="start" @pointermove="drag" @keydown="keyboard">
                <span aria-hidden="true">⠿</span>
            </button>
            <button type="button" class="pinned-item-tip__close" aria-label="Zamknij przypięty dymek" @click="emit('close')">×</button>
        </header>
        <div class="pinned-item-tip__content"><ItemTipContent :item="item" :hero-lvl="heroLvl" :hero-profession="heroProfession" :tip-version="tipVersion" :show-id="showId" /></div>
        <span class="pinned-item-tip__announcement" aria-live="polite">{{ announcement }}</span>
    </section>
</template>

<style scoped>
.pinned-item-tip {position:fixed;z-index:930080;box-sizing:border-box;width:265px;max-width:calc(100vw - 8px);max-height:calc(100dvh - 8px);display:flex;flex-direction:column;background:#172027f2;border:2px solid #a95;border-radius:4px;color:#fff;font:11px Verdana,Arial,sans-serif;pointer-events:auto;box-shadow:0 2px 8px #0009}
.pinned-item-tip[data-rarity='unique'] {border-color:#d6bd36}
.pinned-item-tip[data-rarity='heroic'] {border-color:#659ae0}
.pinned-item-tip[data-rarity='legendary'] {border-color:#dc8c25}
.pinned-item-tip[data-rarity='artefact'] {border-color:#ec605b}
.pinned-item-tip header {display:flex;position:absolute;inset:0 0 auto;height:34px;z-index:1;pointer-events:none}
.pinned-item-tip button {color:inherit;background:transparent;border:0;font:inherit}
.pinned-item-tip__handle {flex:1;min-width:0;padding:7px;cursor:grab;pointer-events:auto;opacity:0;touch-action:none;-webkit-user-select:none;user-select:none;text-align:left}
.pinned-item-tip__handle span {display:none}
.pinned-item-tip__handle:active {cursor:grabbing}
.pinned-item-tip__handle:focus-visible {opacity:1;outline:1px solid #fff;background:transparent}
.pinned-item-tip__close {pointer-events:auto;width:28px;flex:none;font-size:22px!important;cursor:pointer}
.pinned-item-tip__close:hover {background:#ffffff20}
.pinned-item-tip__content {overflow:auto;min-height:0;padding:5px;overscroll-behavior:contain}
.pinned-item-tip__announcement {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.pinned-item-tip__content :deep(.item-tip-content > .header) {padding-right:25px}
</style>
