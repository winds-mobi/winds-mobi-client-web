// The station arrow sizes visitors can pick (#219), smallest to largest.
// Settings offers them as steps on one slider, in this order; `md` is the
// size the app has always drawn.
export const ARROW_SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

export type ArrowSize = (typeof ARROW_SIZES)[number];

export const DEFAULT_ARROW_SIZE: ArrowSize = 'md';

// Each step's multiplier on the on-map marker size. It compounds with the
// existing factors (reading age, map zoom; see `markerScale` in
// map/station-marker.gts) rather than replacing any of them. Roughly evenly
// spaced in proportion, so each step reads as a similar jump.
const ARROW_SIZE_MULTIPLIERS: Record<ArrowSize, number> = {
  xs: 0.6,
  sm: 0.8,
  md: 1,
  lg: 1.25,
  xl: 1.5,
};

export function isArrowSize(value: unknown): value is ArrowSize {
  return ARROW_SIZES.includes(value as ArrowSize);
}

export function arrowSizeMultiplier(size: ArrowSize): number {
  return ARROW_SIZE_MULTIPLIERS[size];
}
