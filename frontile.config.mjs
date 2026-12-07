import { frontile } from '@frontile/theme/plugin';

// One neon colour as Frontile's levels for the 80s look: fills from faint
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
// switch with the Appearance setting (#223). The other looks (80s, Retro,
// Christmas)
// are themes of their own, built on dark or light (utils/color-scheme.ts).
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
    // The 80s look: 1985 neon on a night sky, the look of Jungfrau Kung Fare.
    // Built on `dark`, so it keeps the dark wind bands and every dark token
    // it doesn't override; <html> gets `dark eighties`.
    eighties: {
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
    // The Retro look: an old camping poster, after cowtent-core's basecamp
    // theme. Faded print colours on cream paper, cards a warmer white. Built
    // on `light`, so it keeps the light wind bands; <html> gets `light retro`.
    retro: {
      extend: 'light',
      colors: {
        // Greys turned to warm paper and its brown-black ink
        neutral: {
          subtle: '#faf3e3',
          muted: '#efe4c9',
          soft: '#ddcca6',
          mild: '#b8a47e',
          DEFAULT: '#8a7a5c',
          firm: '#5e5240',
          strong: '#3a3127',
          bolder: '#1f1a14',
        },
        // Rust
        primary: {
          subtle: '#faeae6',
          muted: '#fbdad2',
          soft: '#b5452b1f',
          mild: '#e37a61',
          DEFAULT: '#b5452b',
          firm: '#972f16',
          strong: '#7a2009',
          bolder: '#611301',
        },
        // Lake
        secondary: {
          subtle: '#e7f0f1',
          muted: '#d5e7e9',
          soft: '#2a7f871f',
          mild: '#65abb3',
          DEFAULT: '#2a7f87',
          firm: '#0e666e',
          strong: '#055157',
          bolder: '#003e43',
        },
        // Mustard
        tertiary: {
          subtle: '#f7f1e6',
          muted: '#f5e9d2',
          soft: '#e5b4431f',
          mild: '#e3b55e',
          DEFAULT: '#c8962b',
          firm: '#a3770a',
          strong: '#825e08',
          bolder: '#654800',
        },
        // Forest
        success: {
          subtle: '#e9efe8',
          muted: '#d8e4d6',
          soft: '#3f6b3a1f',
          mild: '#749e6f',
          DEFAULT: '#3f6b3a',
          firm: '#2d5629',
          strong: '#20441c',
          bolder: '#153312',
        },
        warning: {
          subtle: '#f7f1e6',
          muted: '#f5e9d2',
          soft: '#c8962b1f',
          mild: '#e3b55e',
          DEFAULT: '#a3770a',
          firm: '#825e08',
          strong: '#654800',
          bolder: '#4a3500',
        },
        danger: {
          subtle: '#faeae6',
          muted: '#fbdad2',
          soft: '#972f161f',
          mild: '#e37a61',
          DEFAULT: '#972f16',
          firm: '#7a2009',
          strong: '#611301',
          bolder: '#3f0900',
        },
        'on-primary': { DEFAULT: '#fffaf0' },
        surface: {
          app: '#f4ecd8',
          canvas: '#f4ecd8',
          card: '#fffaf0',
          // The segmented controls' and tabs' track: darker paper
          table: '#efe4c9',
          drawer: '#fffaf0',
          input: '#fffaf0',
          modal: '#fffaf0',
        },
      },
    },
    // The Christmas look: a frozen winter morning. Pale ice and frosted
    // white, ice blue and lavender with a little pink, all of it cute rather
    // than solemn. Built on `light`, so it keeps the light wind bands.
    // (Frontile writes the themes in order of their names and a look must
    // come after the theme it extends, so its class sorts after `light`: see
    // tests/unit/utils/color-scheme-test.ts.)
    xmas: {
      extend: 'light',
      colors: {
        // Greys turned to frost and the slate blue of a winter shadow
        neutral: {
          subtle: '#f3f8fd',
          muted: '#e4eef8',
          soft: '#cddcec',
          mild: '#9fb4cc',
          DEFAULT: '#6f86a3',
          firm: '#4a5f7a',
          strong: '#2e3f57',
          bolder: '#1a2638',
        },
        // Ice blue
        primary: {
          subtle: '#eaf5fd',
          muted: '#d3eafb',
          soft: '#2f8fd81f',
          mild: '#7cc0ef',
          DEFAULT: '#2f8fd8',
          firm: '#1d73b8',
          strong: '#155a92',
          bolder: '#0d416c',
        },
        // Lavender
        secondary: {
          subtle: '#f1effc',
          muted: '#e2defa',
          soft: '#7c6fd61f',
          mild: '#aaa1ea',
          DEFAULT: '#7c6fd6',
          firm: '#5f52bb',
          strong: '#483d98',
          bolder: '#322a73',
        },
        // Sugared pink
        tertiary: {
          subtle: '#fdeef5',
          muted: '#fbdbe9',
          soft: '#e86fa61f',
          mild: '#f3a3c6',
          DEFAULT: '#e86fa6',
          firm: '#c9508a',
          strong: '#a33a6e',
          bolder: '#7a2752',
        },
        'on-primary': { DEFAULT: '#ffffff' },
        surface: {
          app: '#e8f3fc',
          canvas: '#e8f3fc',
          card: '#ffffff',
          // The segmented controls' and tabs' track: packed snow
          table: '#d9eaf8',
          drawer: '#f7fbff',
          input: '#ffffff',
          modal: '#f7fbff',
        },
      },
    },
  },
});
