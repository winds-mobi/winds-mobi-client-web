// The sizes the station panel can take: every `@size` Frontile's Drawer
// supports, smallest (most map) to largest (most detail). Settings offers them
// as steps on one slider, in this order.
export const STATION_PANEL_SIZES = [
  'xs',
  'sm',
  'md',
  'lg',
  'xl',
  'full',
] as const;

export type StationPanelSize = (typeof STATION_PANEL_SIZES)[number];

export const DEFAULT_STATION_PANEL_SIZE: StationPanelSize = 'sm';

// Frontile's own `--drawer-<size>` values (@frontile/theme's index.css), in px at
// the default 16px root font size. `full` has no fixed length: it is the whole
// slot.
const DRAWER_SIZE_PX: Record<Exclude<StationPanelSize, 'full'>, number> = {
  xs: 352,
  sm: 480,
  md: 768,
  lg: 1024,
  xl: 1280,
};

// The margin Frontile keeps between a sized Drawer and the viewport edge
// (`theme('spacing.8')` in @frontile/theme's plugin), and the inset of a `full`
// one (`calc(100% - 1rem)`).
const DRAWER_VIEWPORT_MARGIN_PX = 32;
const DRAWER_FULL_INSET_PX = 16;

export function isStationPanelSize(value: unknown): value is StationPanelSize {
  return STATION_PANEL_SIZES.includes(value as StationPanelSize);
}

// How far the panel reaches into the map, in px, along the axis it grows on: its
// height as a bottom sheet, its width as a side panel. The same arithmetic
// Frontile's CSS does (`min(var(--drawer-<size>), calc(100vh - 2rem))`), so the
// map's padding matches the panel actually on screen without measuring it.
export function stationPanelExtent(
  size: StationPanelSize,
  viewportExtent: number
): number {
  if (size === 'full') {
    return Math.max(viewportExtent - DRAWER_FULL_INSET_PX, 0);
  }

  return Math.max(
    Math.min(DRAWER_SIZE_PX[size], viewportExtent - DRAWER_VIEWPORT_MARGIN_PX),
    0
  );
}
