import type { MapLook } from 'winds-mobi-client-web/utils/map-style';

// The looks visitors can wear (#223). Appearance picks one for when the
// device is in light mode and one for when it's in dark mode, any look for
// either; the same look in both keeps it whatever the device is set to.
//
// Each look is itself light or dark (`mode`): the apply-color-scheme modifier
// puts Frontile's `light` or `dark` class on <html> for it, plus the look's
// own class if it has one. Those are Frontile themes of the same name in
// frontile.config.mjs, built on `light` or `dark`, with the rest of the look
// in app/styles/themes/ as CSS variables; no component knows any look by
// name.
//
// A look can also repaint the map (`map`, see MapLook in utils/map-style.ts):
// MapLibre's own paint on the tiles, so the stations' arrows and the panels
// above keep their colours.
//
// Frontile writes the themes in order of their names, and a look's colours
// only win over its mode's when they come later, so a look's class must sort
// after `light` or `dark` (the unit test checks).
export const THEMES = {
  light: { mode: 'light' },
  // The daytime map at night: lightness turned over and hues turned back, so
  // land goes dark, labels light, and water and forest keep their colours.
  // Turning it over also turns over the shading baked into the tiles (ridges
  // glow), so a hillshade on top puts the shadows back where they belong.
  dark: {
    mode: 'dark',
    map: {
      tiles: {
        'raster-brightness-min': 0.85,
        'raster-brightness-max': 0.06,
        'raster-hue-rotate': 180,
        'raster-saturation': -0.6,
        'raster-contrast': 0.1,
      },
      ground: '#16181d',
      hillshade: {
        'hillshade-shadow-color': 'rgba(0, 0, 0, 0.7)',
        'hillshade-highlight-color': 'rgba(255, 255, 255, 0.1)',
        'hillshade-accent-color': 'rgba(0, 0, 0, 0)',
        'hillshade-exaggeration': 0.55,
      },
      sky: {
        'sky-color': '#0b1020',
        'horizon-color': '#27324d',
        'fog-color': '#16181d',
      },
    },
  },
  // A neon night: the dark map washed in violet, with a pink horizon.
  eighties: {
    mode: 'dark',
    className: 'eighties',
    map: {
      tiles: {
        'raster-brightness-min': 0.95,
        'raster-brightness-max': 0.05,
        'raster-hue-rotate': 180,
        'raster-saturation': -0.8,
        'raster-contrast': 0.35,
        'raster-opacity': 0.62,
      },
      ground: '#5c14b0',
      sky: {
        'sky-color': '#12022e',
        'horizon-color': '#ff2bd6',
        'fog-color': '#2a0b4f',
      },
    },
  },
  // An old print: sepia, warmer and a little faded.
  retro: {
    mode: 'light',
    className: 'retro',
    map: {
      tiles: {
        'raster-brightness-min': 0.22,
        'raster-saturation': -0.8,
        'raster-contrast': -0.05,
        'raster-opacity': 0.68,
      },
      ground: '#f2b33d',
    },
  },
  // A frosty morning: paler, the greens turned to lavender and ice.
  xmas: {
    mode: 'light',
    className: 'xmas',
    map: {
      tiles: {
        'raster-brightness-min': 0.22,
        'raster-hue-rotate': 170,
        'raster-saturation': -0.3,
        'raster-contrast': -0.1,
        'raster-opacity': 0.85,
      },
      ground: '#dcd6ff',
    },
  },
} as const satisfies Record<
  string,
  { mode: 'light' | 'dark'; className?: string; map?: MapLook }
>;

export type Theme = keyof typeof THEMES;

// Settings offers them in this order.
export const THEME_NAMES = [
  'light',
  'dark',
  'eighties',
  'retro',
  'xmas',
] as const satisfies readonly Theme[];

export const DEFAULT_LIGHT_THEME: Theme = 'light';
export const DEFAULT_DARK_THEME: Theme = 'dark';

const PREFERS_DARK = '(prefers-color-scheme: dark)';

// The look worn now: the one picked for the device's current mode.
export function currentTheme(lightTheme: Theme, darkTheme: Theme): Theme {
  return window.matchMedia(PREFERS_DARK).matches ? darkTheme : lightTheme;
}

// Calls `onChange` with the look worn now, and again whenever the device's
// mode changes; the returned function stops listening.
export function watchTheme(
  lightTheme: Theme,
  darkTheme: Theme,
  onChange: (theme: Theme) => void
): () => void {
  const media = window.matchMedia(PREFERS_DARK);
  const apply = () => onChange(currentTheme(lightTheme, darkTheme));

  apply();

  media.addEventListener('change', apply);
  return () => media.removeEventListener('change', apply);
}

export function isTheme(value: unknown): value is Theme {
  return THEME_NAMES.includes(value as Theme);
}
