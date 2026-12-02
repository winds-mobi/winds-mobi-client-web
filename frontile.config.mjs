import { frontile } from '@frontile/theme/plugin';

// Frontile's theme plugin, with this app's own colours added to its light and
// dark themes. Frontile writes each theme's colours as CSS variables on that
// theme's class (light is also the default, on :root) and registers them as
// Tailwind colours, so `bg-wind-05` / `text-wind-05` / `var(--color-wind-05)`
// switch with the Appearance setting (#223).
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
  },
});
