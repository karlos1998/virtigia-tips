export interface FloatingBounds { left: number; top: number; width: number; height: number }

export function clampFloatingPosition(x: number, y: number, width: number, height: number, bounds: FloatingBounds) {
    return {
        x: Math.max(bounds.left, Math.min(x, bounds.left + Math.max(0, bounds.width - width))),
        y: Math.max(bounds.top, Math.min(y, bounds.top + Math.max(0, bounds.height - height))),
    };
}
