export type ItemBinding = 'BINDS_ON_EQUIP' | 'BOUND' | 'PERMANENTLY_BOUND' | 'BINDS_PERMANENTLY_ON_BUY';

const BINDINGS = new Set<string>(['BINDS_ON_EQUIP', 'BOUND', 'PERMANENTLY_BOUND', 'BINDS_PERMANENTLY_ON_BUY']);

/**
 * Item binding is one state. New items carry it as `binding`; older payloads still use the legacy boolean flags,
 * which could even be set together (e.g. permanently bound and binds after equip). The strongest one wins.
 */
export function resolveItemBinding(attributes: Record<string, unknown> | null | undefined): ItemBinding | undefined {
    if (!attributes) {
        return undefined;
    }
    const binding = attributes.binding;
    if (typeof binding === 'string' && BINDINGS.has(binding)) {
        return binding as ItemBinding;
    }
    if (attributes.isPermanentlyBounded) {
        return 'PERMANENTLY_BOUND';
    }
    if (attributes.isBoundToOwner) {
        return 'BOUND';
    }
    if (attributes.isBindPermanentlyAfterBuy) {
        return 'BINDS_PERMANENTLY_ON_BUY';
    }
    if (attributes.isBindsAfterEquip) {
        return 'BINDS_ON_EQUIP';
    }
    return undefined;
}
