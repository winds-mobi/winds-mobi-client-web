import { modifier } from 'ember-modifier';
import type { ColorScheme } from 'winds-mobi-client-web/utils/color-scheme';

const PREFERS_DARK = '(prefers-color-scheme: dark)';

// Puts Frontile's theme class (`dark` or `light`) on <html> for the chosen
// colour scheme. Frontile's semantic colours, Tailwind's `dark:` variant (as
// Frontile's theme defines it) and the CSS `color-scheme` that Highcharts'
// palette and native controls follow all key off that class. With `auto`,
// it follows the browser's preference and listens for it changing.
const applyColorScheme = modifier(
  (_element: Element, [scheme]: [ColorScheme]) => {
    const html = document.documentElement;
    const media = window.matchMedia(PREFERS_DARK);

    const apply = () => {
      const isDark = scheme === 'dark' || (scheme === 'auto' && media.matches);
      html.classList.toggle('dark', isDark);
      html.classList.toggle('light', !isDark);
    };

    apply();

    if (scheme !== 'auto') {
      return;
    }

    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }
);

export default applyColorScheme;
