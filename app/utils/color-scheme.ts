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
// Frontile writes the themes in order of their names, and a look's colours
// only win over its mode's when they come later, so a look's class must sort
// after `light` or `dark` (the unit test checks).
export const THEMES = {
  light: { mode: 'light' },
  dark: { mode: 'dark' },
  eighties: { mode: 'dark', className: 'eighties' },
  retro: { mode: 'light', className: 'retro' },
  xmas: { mode: 'light', className: 'xmas' },
} as const satisfies Record<
  string,
  { mode: 'light' | 'dark'; className?: string }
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

export function isTheme(value: unknown): value is Theme {
  return THEME_NAMES.includes(value as Theme);
}
