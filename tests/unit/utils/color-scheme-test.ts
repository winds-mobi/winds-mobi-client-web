import { module, test } from 'qunit';
import {
  DEFAULT_DARK_THEME,
  DEFAULT_LIGHT_THEME,
  THEMES,
  THEME_NAMES,
  isTheme,
} from 'winds-mobi-client-web/utils/color-scheme';

module('Unit | Utility | color-scheme', function () {
  test('by default the look follows the device', function (assert) {
    assert.strictEqual(DEFAULT_LIGHT_THEME, 'light');
    assert.strictEqual(DEFAULT_DARK_THEME, 'dark');
  });

  test('isTheme accepts only the offered looks', function (assert) {
    assert.true(isTheme('light'));
    assert.true(isTheme('dark'));
    assert.true(isTheme('retro'));
    assert.true(isTheme('eighties'));
    assert.true(isTheme('xmas'));
    assert.false(isTheme('auto'));
    assert.false(isTheme(undefined));
  });

  test('Settings offers every look exactly once', function (assert) {
    assert.deepEqual(
      [...THEME_NAMES].sort(),
      Object.keys(THEMES).sort(),
      'THEME_NAMES lists every look in THEMES'
    );
  });

  test("each look's own class is its name, as in frontile.config.mjs", function (assert) {
    for (const [name, theme] of Object.entries(THEMES)) {
      if ('className' in theme) {
        assert.strictEqual(theme.className, name);
      }
    }
    assert.strictEqual(THEMES['retro'].mode, 'light');
    assert.strictEqual(THEMES['eighties'].mode, 'dark');
    assert.strictEqual(THEMES['xmas'].mode, 'light');
  });

  // Frontile writes its themes in order of their names, and <html> wears a
  // look's class next to its mode's class, so the look's colours only win
  // when its class comes later. A look named `christmas` showed Dark's
  // colours.
  test("each look's class sorts after the mode it builds on", function (assert) {
    for (const theme of Object.values(THEMES)) {
      if ('className' in theme) {
        assert.true(
          theme.className > theme.mode,
          `${theme.className} sorts after ${theme.mode}`
        );
      }
    }
  });
});
