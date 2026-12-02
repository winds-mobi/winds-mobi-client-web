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

// The side panel's width: Frontile's own `--drawer-<size>` values
// (@frontile/theme's index.css), in px at the default 16px root font size.
// `full` has no fixed length: it is the whole slot.
const DRAWER_SIZE_PX: Record<Exclude<StationPanelSize, 'full'>, number> = {
  xs: 352,
  sm: 480,
  md: 768,
  lg: 1024,
  xl: 1280,
};

// The station panel's height as a bottom sheet: a share of the screen height,
// kept between a minimum and a maximum (px at 16px root font size). Mirrors
// the `.drawer--vertical-*` override in app/styles/app.css, which applies
// josemarluedke/frontile#692's scale until Frontile ships it (#217).
const VERTICAL_SIZES: Record<
  Exclude<StationPanelSize, 'full'>,
  { min: number; share: number; max: number }
> = {
  xs: { min: 192, share: 0.25, max: 352 },
  sm: { min: 256, share: 0.4, max: 480 },
  md: { min: 320, share: 0.55, max: 768 },
  lg: { min: 384, share: 0.7, max: 1024 },
  xl: { min: 448, share: 0.85, max: 1280 },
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
// width as a side panel, its height as a bottom sheet. The same arithmetic the
// panel's CSS does, so the map's padding matches the panel actually on screen
// without measuring it:
// - side panel: Frontile's `min(var(--drawer-<size>), calc(100vw - 2rem))`;
// - bottom sheet: app.css's `min(clamp(min, share * 100svh, max), calc(100svh -
//   2rem))`. `viewportExtent` stands in for `100svh`: the window's height is
//   the same while mobile browser toolbars show, and only a few px more while
//   they're hidden, which is harmless for map padding.
export function stationPanelExtent(
  size: StationPanelSize,
  viewportExtent: number,
  isSidePanel: boolean
): number {
  if (size === 'full') {
    return Math.max(viewportExtent - DRAWER_FULL_INSET_PX, 0);
  }

  const length = isSidePanel
    ? DRAWER_SIZE_PX[size]
    : clamp(
        VERTICAL_SIZES[size].share * viewportExtent,
        VERTICAL_SIZES[size].min,
        VERTICAL_SIZES[size].max
      );

  return Math.max(
    Math.min(length, viewportExtent - DRAWER_VIEWPORT_MARGIN_PX),
    0
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
