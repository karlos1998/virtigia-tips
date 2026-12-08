<script setup lang="ts">
import {computed} from 'vue';
import {resolveItemBinding} from '../utilities/itemBinding';
import PlayingCardTipContent from './playingCardTipContent.vue';
import {attributeDifference, comparisonStats, missingComparisonStats} from '../utilities/itemComparison';
import {Attributes} from '../constants/attributes';
import {Translations} from '../constants/translations';
import type {ItemPayload} from '../typings/payloads';
import type {ItemTipContentProps} from '../typings/schematics';
import {priceFormatter} from '../utilities/priceFormatter';

const props = withDefaults(defineProps<ItemTipContentProps>(), {
    heroLvl: 500,
    heroProfession: null,
    showId: false,
    showTitle: true,
    tipVersion: 'retro',
});

const payload = computed<ItemPayload>(() => ({
    schema: {
        inner: props.item,
        showId: props.showId,
    },
}));
const comparableStats = computed(() => new Set(comparisonStats(props.item)));
const missingStats = computed(() => props.tipVersion === 'modern' ? missingComparisonStats(props.item, props.comparisonItem) : []);
function difference(stat: string) {
    if (props.tipVersion !== 'modern' || !props.comparisonItem || !comparableStats.value.has(stat)) return undefined;
    return attributeDifference(props.item.attributes[stat], props.comparisonItem.attributes[stat]);
}
function differenceText(stat: string, values: number[]) {
    const value = Array.isArray(props.item.attributes[stat]) ? values : values[0];
    const translated = renderItemAttribute(stat, {...props.item.attributes, [stat]: value});
    const formatted = [...translated.matchAll(/<span data-role="value">([^<]+)<\/span>/g)].map(match => match[1]);
    if (formatted.length === values.length) return formatted.map((text, index) => values[index] > 0 && !text.startsWith('+') ? '+' + text : text).join(' / ');
    return values.map(number => (number > 0 ? '+' : '') + number).join(' / ');
}
const itemOrders = computed(() => {
    const orders = Attributes.getOrdersList(payload.value);
    if (props.item.category === 'playingCards') orders.tags = orders.tags.filter(stat => stat !== 'description');
    return orders;
});

/**
 * Modern (Margonem "ni") splits some stats into their own sections: legendary bonus, who looted the item and the
 * description. Retro and legacy keep the original single blocks.
 */
const MODERN_OWN_SECTION = new Set(['legendaryBonuses', 'lootedWith', 'description']);
const isModern = computed(() => props.tipVersion === 'modern');
const bonusStats = computed(() => isModern.value ? itemOrders.value.bonuses.filter(stat => !MODERN_OWN_SECTION.has(stat)) : itemOrders.value.bonuses);
const tagStats = computed(() => itemOrders.value.tags.filter(stat =>
    !(isModern.value && MODERN_OWN_SECTION.has(stat))
    && !(props.item.category === 'talismans' && props.item.activated && stat === 'binding')));
const talismanStatus = computed(() => resolveItemBinding(props.item.attributes) === 'PERMANENTLY_BOUND'
    ? 'Aktywny i związany z właścicielem na stałe' : 'Aktywny i związany z właścicielem');
const modernSection = (stat: string) => isModern.value
    && (itemOrders.value.bonuses.includes(stat) || itemOrders.value.tags.includes(stat))
    && !!renderItemAttribute(stat, props.item.attributes ?? {});
const formattedPrice = computed(() => priceFormatter(props.item.price || 0));
/** Margonem modern writes the loot date as 19.09.2025 (classic keeps 19/9/2025). */
const modernLootedWith = computed(() => renderItemAttribute('lootedWith', props.item.attributes ?? {})
    .replace(/W dniu (\d{1,2})\/(\d{1,2})\/(\d{4})/, (_, day, month, year) => `W dniu ${day.padStart(2, '0')}.${month.padStart(2, '0')}.${year}`));

type ItemAttributes = Record<string, any>;
type AttributeTranslation = (value: any, attributes?: ItemAttributes) => string | undefined;
const attributeTranslations = Translations.attributes as Record<string, AttributeTranslation>;

function renderItemAttribute(attributeName: string, attributes: ItemAttributes): string {
    return attributeTranslations[attributeName]?.(attributes[attributeName], attributes) ?? '';
}

function shouldShowLimit(attributeName: string): boolean {
    const attributes = props.item.attributes;

    switch (attributeName) {
        case 'needProfessions':
            return Array.isArray(attributes.needProfessions)
                && attributes.needProfessions.length !== 6
                && attributes.needProfessions.length !== 0;
        case 'needLevel':
            return Number(attributes.needLevel) > 1;
        default:
            return true;
    }
}

function isLimitFulfilled(attributeName: string): boolean {
    const attributes = props.item.attributes;

    switch (attributeName) {
        case 'needLevel':
            return props.heroLvl >= Number(attributes.needLevel);
        case 'needProfessions':
            return props.heroProfession == null
                || !Array.isArray(attributes.needProfessions)
                || attributes.needProfessions.includes(props.heroProfession);
        case 'cooldownTime':
            return !Array.isArray(attributes.cooldownTime)
                || attributes.cooldownTime.length === 1
                || Number(attributes.cooldownTime[1]) <= Date.now() / 1000;
        default:
            return false;
    }
}
</script>

<template>
    <div class="item-tip-content inner text-sharpen" :data-tip-version="tipVersion" :data-rarity="item.rarity">
        <div
            v-if="showTitle || (tipVersion !== 'modern' && (item.attributes?.upgradedByPercent || item.attributes?.reducedLevelRequirement)) || item.attributes?.useOutfit?.src"
            class="header"
        >
            <img v-if="tipVersion === 'modern' && showTitle && item.src" class="modern-tip-item-icon" :src="item.src" :alt="item.name" draggable="false" />
            <template v-if="showTitle">
                <div v-if="showId">
                    <i>ID: {{ item.id }}</i>
                </div>
                <div class="name">
                    <span>{{ item.name }}</span>
                </div>
                <div
                    v-if="tipVersion !== 'modern' && item.rarity && item.rarity !== 'common'"
                    class="rarity"
                    :data-type="item.rarity"
                >
                    <span>* </span>
                    <span class="inner">{{ Translations.rarities[item.rarity] ?? item.rarity }}</span>
                    <span> *</span>
                </div>
            </template>

            <div v-if="tipVersion === 'modern' && showTitle" class="category">
                <span>Typ: {{ Translations.categories[item.category] ?? item.category }}</span>
            </div>
            <div v-if="tipVersion !== 'modern' && item.attributes?.upgradedByPercent" class="upgrade-percent">
                <span v-html="Translations.attributes.upgradedByPercent(item.attributes.upgradedByPercent)" />
            </div>
            <div v-if="tipVersion !== 'modern' && item.attributes?.reducedLevelRequirement" class="reduced-level-requirement">
                <span v-html="Translations.attributes.reducedLevelRequirement(item.attributes.reducedLevelRequirement)" />
            </div>
            <div
                v-if="item.attributes?.useOutfit?.src"
                class="outfit-image"
                :style="{
                    backgroundImage: `url(${item.attributes.useOutfit.src})`,
                    backgroundPosition: '0 0',
                    width: '32px',
                    height: '48px',
                    margin: '5px auto',
                    display: 'block',
                }"
            />
        </div>

        <div class="struct">
            <div v-if="tipVersion !== 'modern' || !showTitle" class="category">
                <span v-if="item.category && Translations.categories[item.category]">
                    Typ: {{ Translations.categories[item.category] }}
                </span>
                <b v-else>Nieznany typ: {{ item.category || '-' }}</b>
            </div>

            <div v-if="tipVersion === 'modern'" class="modern-item-quality">
                <div class="rarity" :data-type="item.rarity || 'common'">{{ Translations.rarities[item.rarity || 'common'] ?? item.rarity }}</div>
                <div v-if="item.attributes?.upgradedByPercent" class="upgrade-percent" v-html="Translations.attributes.upgradedByPercent(item.attributes.upgradedByPercent)" />
                <div v-if="item.attributes?.reducedLevelRequirement" class="reduced-level-requirement" v-html="Translations.attributes.reducedLevelRequirement(item.attributes.reducedLevelRequirement)" />
            </div>
            <PlayingCardTipContent v-if="item.category === 'playingCards'" :card="item.attributes?.playingCard" :description="item.attributes?.description" />
            <div v-if="item.attributes && item.category !== 'renewable'" class="bonuses">
                <div v-for="currentStat of bonusStats" :key="currentStat" class="attribute" :data-stat="currentStat">
                    <span
                        v-if="Translations.attributes[currentStat]"
                        v-html="renderItemAttribute(currentStat, item.attributes)"
                    />
                    <div v-else><b>Nieznany stat: {{ currentStat }}</b></div>
                    <span v-if="difference(currentStat)" class="modern-stat-difference" :class="{positive: difference(currentStat)!.every(value => value >= 0), negative: difference(currentStat)!.every(value => value <= 0), mixed: difference(currentStat)!.some(value => value < 0) && difference(currentStat)!.some(value => value > 0)}"> ({{ differenceText(currentStat, difference(currentStat)!) }})</span>
                </div>
            </div>

            <div v-if="item.attributes && item.category !== 'renewable'" class="actions">
                <div v-for="currentStat of itemOrders.actions" :key="currentStat" class="attribute" :data-stat="currentStat">
                    <span
                        v-if="Translations.attributes[currentStat]"
                        v-html="renderItemAttribute(currentStat, item.attributes)"
                    />
                    <div v-else><b>Nieznana akcja: {{ currentStat }}</b></div>
                </div>
            </div>

            <template v-if="isModern && item.attributes && item.category !== 'renewable'">
                <div v-if="modernSection('legendaryBonuses')" class="modern-legendary-bonus attribute" data-stat="legendaryBonuses" v-html="renderItemAttribute('legendaryBonuses', item.attributes)" />
                <div v-if="modernSection('lootedWith')" class="modern-looted-with attribute" data-stat="lootedWith" v-html="modernLootedWith" />
                <div v-if="modernSection('description')" class="modern-description attribute" data-stat="description" v-html="renderItemAttribute('description', item.attributes)" />
            </template>

            <div v-if="item.attributes && item.category !== 'renewable'" class="tags">
                <div v-for="currentStat of tagStats" :key="currentStat" class="attribute" :data-stat="currentStat">
                    <span
                        v-if="Translations.attributes[currentStat]"
                        v-html="renderItemAttribute(currentStat, item.attributes)"
                    />
                    <div v-else><b>Nieznany tag: {{ currentStat }}</b></div>
                </div>
            </div>

            <div v-if="item.category === 'talismans'" class="tags talisman-status">
                <div v-if="item.activated" class="attribute" data-stat="activated">{{ talismanStatus }}</div>
                <div v-else class="attribute" data-stat="activationHint">Przeciągnij na Postać, by aktywować</div>
            </div>

            <div v-if="item.attributes && item.category !== 'renewable'" class="requires">
                <div
                    v-for="currentStat of itemOrders.limits"
                    v-show="shouldShowLimit(currentStat)"
                    :key="currentStat"
                    class="attribute"
                    :data-stat="currentStat"
                    :data-fulfilling="isLimitFulfilled(currentStat)"
                >
                    <span
                        v-if="Translations.attributes[currentStat]"
                        v-html="renderItemAttribute(currentStat, item.attributes)"
                    />
                </div>
                <div v-if="isModern && formattedPrice !== '0'" class="modern-price">
                    <span>Wartość: {{ formattedPrice }}</span>
                    <div v-if="item.currency" :data-type="item.currency" />
                </div>
            </div>
        </div>

        <section v-if="missingStats.length" class="modern-missing-stats">
            <div>Brakujące statystyki:</div>
            <div v-for="stat in missingStats" :key="stat" :data-stat="stat" v-html="renderItemAttribute(stat, comparisonItem!.attributes)" />
        </section>
        <div v-if="!isModern" class="footer">
            <div v-if="formattedPrice !== '0'" class="price">
                <span>Wartość: {{ formattedPrice }}</span>
                <div v-if="item.currency" :data-type="item.currency" />
            </div>
        </div>
    </div>
</template>

<style>
.item-tip-content {
    display: grid;
    gap: 0.35rem;
    color: var(--rockTip-static--color-text, #fff);
    font: 0.7rem var(--rockTip-font, Verdana, Arial, sans-serif);
    line-height: 1.35;
}

.item-tip-content > .header {
    display: flex;
    flex-direction: column;
    align-items: center;
    position: relative;
}

.item-tip-content > .header > .name,
.item-tip-content > .header > .rarity {
    color: var(--rockTip-item--color-headerName, #fff4c8);
    font-weight: bold;
    text-align: center;
    word-break: break-word;
}

.item-tip-content > .header > .rarity[data-type='legendary'],
.item-tip-content .attribute[data-stat='legendaryBonuses'] {
    color: var(--rockTip-item--rarity-legendary, #f44);
}

.item-tip-content > .header > .rarity[data-type='artefact'] {
    color: var(--rockTip-item--rarity-artefact, #f66);
}

.item-tip-content > .header > .rarity[data-type='heroic'] {
    color: var(--rockTip-item--rarity-heroic, #5ca8ff);
}

.item-tip-content > .header > .rarity[data-type='unique'],
.item-tip-content > .header > .rarity[data-type='upgraded'] {
    color: var(--rockTip-item--rarity-unique, #ffe45c);
}

.item-tip-content > .header > .upgrade-percent {
    color: #fd0;
    font-size: 0.9em;
    font-weight: bold;
    text-align: center;
}

.item-tip-content > .header > .reduced-level-requirement {
    color: #9fac28;
    font-size: 0.9em;
    font-weight: bold;
    text-align: center;
}

.item-tip-content > .struct {
    display: grid;
    gap: 0.2rem;
}

.item-tip-content .attribute [data-role='value'] {
    color: var(--rockTip-item--color-statValue, #ffdc73);
}

.item-tip-content > .struct > .requires > .attribute {
    font-weight: bold;
}

.item-tip-content > .struct > .requires > .attribute[data-fulfilling='true'] {
    color: var(--rockTip-item--color-fulfillOk, #8fd277);
}

.item-tip-content > .struct > .requires > .attribute[data-fulfilling='false'] {
    color: var(--rockTip-item--color-fulfillErr, #ff655c);
}

.item-tip-content > .footer > .price {
    display: flex;
    align-items: center;
    gap: 0.25rem;
}
</style>

<style src="../assets/modern-tip.css"></style>
