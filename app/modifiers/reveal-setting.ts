import { modifier } from 'ember-modifier';

interface RevealSettingSignature {
  Element: HTMLElement;
  Args: {
    Positional: [section: string | null | undefined, name: string];
  };
}

const GLOW_CLASS = 'animate-setting-glow';

// On the Settings page, scrolls the card for setting `name` into view and makes
// it glow when the page's `section` query param names it.
const revealSetting = modifier<RevealSettingSignature>(
  (element, [section, name]) => {
    if (section !== name) {
      return;
    }

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    element.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'center',
    });
    element.classList.add(GLOW_CLASS);

    return () => element.classList.remove(GLOW_CLASS);
  }
);

export default revealSetting;
