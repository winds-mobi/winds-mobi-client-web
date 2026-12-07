import { frontile } from '@frontile/theme/plugin';

// One neon colour as Frontile's levels for the 80s looks: fills from faint
// to pressed, then the inks that stay legible on the night sky.
const neon = (fill, [subtle, muted, mild, firm, strong, bolder]) => ({
  subtle,
  muted,
  soft: `${fill}33`,
  mild,
  DEFAULT: fill,
  firm,
  strong,
  bolder,
});

// Frontile's theme plugin, with this app's own colours added to its light and
// dark themes. Frontile writes each theme's colours as CSS variables on that
// theme's class (light is also the default, on :root) and registers them as
// Tailwind colours, so `bg-wind-05` / `text-wind-05` / `var(--color-wind-05)`
// switch with the Appearance setting (#223). The 80s looks are themes of
// their own, built on light and dark (utils/color-scheme.ts).
//
// Wind bands (the map legend's 5 km/h steps): the light colours are the
// classic winds.mobi palette. The dark ones keep each band's hue but are
// lighter, so they stay readable on dark cards and charts (at least WCAG
// 4.5:1 against the dark card), while neighbouring bands stay apart.
export default frontile({
  themes: {
    light: {
      colors: {
        wind: {
          '05': 'rgb(9 179 0)',
          10: 'rgb(0 179 71)',
          15: 'rgb(0 179 152)',
          20: 'rgb(0 125 179)',
          25: 'rgb(0 45 179)',
          30: 'rgb(36 0 179)',
          35: 'rgb(116 0 179)',
          40: 'rgb(179 0 161)',
          45: 'rgb(179 0 80)',
          50: 'rgb(179 0 0)',
        },
      },
    },
    dark: {
      colors: {
        wind: {
          '05': 'rgb(76 219 68)',
          10: 'rgb(75 218 109)',
          15: 'rgb(77 218 189)',
          20: 'rgb(63 162 218)',
          25: 'rgb(87 140 255)',
          30: 'rgb(145 115 255)',
          35: 'rgb(190 96 254)',
          40: 'rgb(225 71 204)',
          45: 'rgb(239 79 128)',
          50: 'rgb(243 84 68)',
        },
      },
    },
    // The 80s night look: 1985 neon on a night sky, the look of Jungfrau Kung
    // Fare. Built on `dark`, so it keeps the dark wind bands and every dark
    // token it doesn't override; <html> gets `dark eighties-dark`.
    'eighties-dark': {
      extend: 'dark',
      colors: {
        // Greys turned to the night sky's violet, so neutral controls (the
        // segmented controls, inputs, dividers) belong to the same scene
        neutral: {
          subtle: '#160935',
          muted: '#24104f',
          soft: '#3a1a73',
          mild: '#6b4fa3',
          DEFAULT: '#9a85c9',
          firm: '#c4b5e8',
          strong: '#e2d9f7',
          bolder: '#f5f0ff',
        },
        primary: neon('#ff2bd6', [
          '#3a0a33',
          '#5c0f52',
          '#d61fb3',
          '#ff6fe2',
          '#ff8fe9',
          '#ffd1f6',
        ]),
        secondary: neon('#22f3ff', [
          '#06323a',
          '#0a4f5a',
          '#18c3cc',
          '#7af8ff',
          '#a5fbff',
          '#e0feff',
        ]),
        tertiary: neon('#ff7a18', [
          '#3d1d05',
          '#663009',
          '#cc6213',
          '#ffa05c',
          '#ffbd8a',
          '#ffe6d3',
        ]),
        success: neon('#39ff14', [
          '#0c3307',
          '#145a0c',
          '#2ecc10',
          '#7dff63',
          '#a6ff95',
          '#dcffd4',
        ]),
        warning: neon('#ffe600', [
          '#3a3400',
          '#5c5200',
          '#ccb800',
          '#fff066',
          '#fff38a',
          '#fffbd1',
        ]),
        danger: neon('#ff3355', [
          '#3d0a14',
          '#661022',
          '#cc2944',
          '#ff7088',
          '#ff99aa',
          '#ffd6dd',
        ]),
        // Outline and plain neutral buttons take their ink and edge from
        // here: cyan neon tubes, like the rest of the chrome
        'on-neutral': { subtle: '#22f3ff' },
        // White on the sunset fill (app/styles/themes/eighties.css)
        'on-primary': { DEFAULT: '#ffffff' },
        surface: {
          app: '#05010f',
          // See-through, so the sun and the laser grid show behind pages
          canvas: '#0b042099',
          card: '#16093599',
          // The segmented controls' and tabs' track: the night itself
          table: '#05010f',
          drawer: '#0b0420',
          input: '#05010f80',
          modal: '#0b0420',
        },
      },
    },
    // The 80s day look: a pastel sunrise, Miami
    // in the morning. The same hues as the night, deepened so they read as
    // ink on a pale ground, with pastel tints for fills. Built on `light`, so
    // it keeps the light wind bands; <html> gets `light eighties-light`.
    'eighties-light': {
      extend: 'light',
      colors: {
        neutral: {
          subtle: '#faf5ff',
          muted: '#f1e8fb',
          soft: '#e2d3f5',
          mild: '#b9a3d6',
          DEFAULT: '#8c74ad',
          firm: '#5f4a80',
          strong: '#3f2d5c',
          bolder: '#24163a',
        },
        primary: {
          subtle: '#fff0fb',
          muted: '#ffd6f4',
          soft: '#ff2bd61f',
          mild: '#ff7ae3',
          DEFAULT: '#e3178f',
          firm: '#b80f74',
          strong: '#8f0b5a',
          bolder: '#5c0739',
        },
        secondary: {
          subtle: '#e9fdfd',
          muted: '#c4f6f7',
          soft: '#00b8c41f',
          mild: '#3fd6de',
          DEFAULT: '#00909c',
          firm: '#007a86',
          strong: '#005c66',
          bolder: '#003a40',
        },
        tertiary: {
          subtle: '#fff3e8',
          muted: '#ffdcbf',
          soft: '#ff7a181f',
          mild: '#ffa05c',
          DEFAULT: '#e0620c',
          firm: '#bf520a',
          strong: '#8f3d07',
          bolder: '#5c2704',
        },
        success: {
          subtle: '#ecfdea',
          muted: '#c9f7c2',
          soft: '#1fb80a1f',
          mild: '#5fd94a',
          DEFAULT: '#169c06',
          firm: '#117d05',
          strong: '#0d5e04',
          bolder: '#083d02',
        },
        warning: {
          subtle: '#fffbe0',
          muted: '#fff3a3',
          soft: '#ffd5001f',
          mild: '#ffe14d',
          DEFAULT: '#b38f00',
          firm: '#8f7200',
          strong: '#6b5500',
          bolder: '#473900',
        },
        danger: {
          subtle: '#fff0f2',
          muted: '#ffd1d9',
          soft: '#ff33551f',
          mild: '#ff7088',
          DEFAULT: '#e0193a',
          firm: '#b3142e',
          strong: '#860f23',
          bolder: '#590a17',
        },
        // Outline and plain neutral buttons: teal tubes
        'on-neutral': { subtle: '#00909c' },
        // White on the sunset fill
        'on-primary': { DEFAULT: '#ffffff' },
        surface: {
          app: '#fff4fb',
          // See-through, so the sunrise and the grid show behind pages
          canvas: '#fdeefa99',
          card: '#ffffffb3',
          table: '#f3e6fb',
          drawer: '#fff8fd',
          input: '#ffffffcc',
          modal: '#fff8fd',
        },
      },
    },
  },
});
