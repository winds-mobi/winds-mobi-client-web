// The colour schemes visitors can pick (#223). `auto` follows the browser's
// (and so the operating system's) light/dark preference, live.
export const COLOR_SCHEMES = ['auto', 'light', 'dark'] as const;

export type ColorScheme = (typeof COLOR_SCHEMES)[number];

export const DEFAULT_COLOR_SCHEME: ColorScheme = 'auto';

export function isColorScheme(value: unknown): value is ColorScheme {
  return COLOR_SCHEMES.includes(value as ColorScheme);
}
