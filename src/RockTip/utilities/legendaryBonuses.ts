/** Bonus types the engine applies (glare was never implemented and is not listed). */
export const LEGENDARY_BONUS_TYPES = [
    'angelTouchHealingChance',
    'superCriticalHitChance',
    'superMagicalReduction',
    'superCriticalReduction',
    'superPhysicalReduction',
    'curseChanceAfterDoHit',
    'pushBack',
    'superHealOnLowHealth',
] as const;

const KNOWN_TYPES = new Set<string>(LEGENDARY_BONUS_TYPES);

export interface ItemLegendaryBonus {
    type: string;
    value: number;
}

/**
 * Legendary bonuses of an item. Current items carry `legendaryBonuses: [{type, value}, ...]` (an item can have
 * several). Snapshots saved before the change (forum tags, lootlog) still use `legendaryBon: [type, value]`.
 * Entries with an unknown type or a non-numeric value are dropped.
 */
export function resolveLegendaryBonuses(attributes: Record<string, unknown> | null | undefined): ItemLegendaryBonus[] {
    if (!attributes) {
        return [];
    }
    const bonuses = attributes.legendaryBonuses;
    if (Array.isArray(bonuses)) {
        return bonuses
            .filter((bonus): bonus is {type: unknown, value: unknown} => !!bonus && typeof bonus === 'object')
            .map(bonus => ({type: String(bonus.type), value: Number(bonus.value)}))
            .filter(bonus => KNOWN_TYPES.has(bonus.type) && Number.isFinite(bonus.value));
    }
    const legacy = attributes.legendaryBon;
    if (Array.isArray(legacy) && legacy.length >= 2 && KNOWN_TYPES.has(String(legacy[0])) && Number.isFinite(Number(legacy[1]))) {
        return [{type: String(legacy[0]), value: Number(legacy[1])}];
    }
    return [];
}
