import { modifier } from 'ember-modifier';
import { THEMES, type Theme } from 'winds-mobi-client-web/utils/color-scheme';

const PREFERS_DARK = '(prefers-color-scheme: dark)';

const THEME_CLASS_NAMES = Object.values(THEMES).flatMap((theme) =>
  'className' in theme ? [theme.className] : []
);

// Puts Frontile's theme classes on <html> for the look picked for the
// device's current mode (see utils/color-scheme.ts): `dark` or `light` for
// that look's own mode, plus its own class, if any. Frontile's semantic
// colours, Tailwind's `dark:` variant (as Frontile's theme defines it) and the
// CSS `color-scheme` that Highcharts' palette and native controls follow all
// key off these classes. Listens for the device's mode changing.
const applyColorScheme = modifier(
  (_element: Element, [lightTheme, darkTheme]: [Theme, Theme]) => {
    const html = document.documentElement;
    const media = window.matchMedia(PREFERS_DARK);

    const apply = () => {
      const theme = THEMES[media.matches ? darkTheme : lightTheme];
      const className = 'className' in theme ? theme.className : undefined;

      html.classList.toggle('dark', theme.mode === 'dark');
      html.classList.toggle('light', theme.mode === 'light');
      for (const name of THEME_CLASS_NAMES) {
        html.classList.toggle(name, name === className);
      }
    };

    apply();

    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }
);

export default applyColorScheme;
