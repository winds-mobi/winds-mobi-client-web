import { module, test } from 'qunit';
import { render } from '@ember/test-helpers';
import { trackedObject } from '@ember/reactive/collections';
import { setupRenderingTest } from 'winds-mobi-client-web/tests/helpers';
import applyColorScheme from 'winds-mobi-client-web/modifiers/apply-color-scheme';
import type { Theme } from 'winds-mobi-client-web/utils/color-scheme';

const html = document.documentElement;
const deviceMode = window.matchMedia('(prefers-color-scheme: dark)').matches
  ? 'dark'
  : 'light';

// The modifier writes to <html>, which outlives each test, so every test
// starts and ends with the classes the page had.
module('Integration | Modifier | apply-color-scheme', function (hooks) {
  setupRenderingTest(hooks);

  let classes: string;

  hooks.beforeEach(function () {
    classes = html.className;
  });

  hooks.afterEach(function () {
    html.className = classes;
  });

  test('Light and Dark put only their mode on <html>', async function (assert) {
    await render(
      <template>
        <div {{applyColorScheme "light" "dark"}}></div>
      </template>
    );

    assert.dom(html).hasClass(deviceMode);
    assert.dom(html).doesNotHaveClass(deviceMode === 'dark' ? 'light' : 'dark');
    assert.dom(html).doesNotHaveClass('eighties-light');
    assert.dom(html).doesNotHaveClass('eighties-dark');
  });

  test('it wears the look picked for the device mode', async function (assert) {
    await render(
      <template>
        <div {{applyColorScheme "eighties-light" "eighties-dark"}}></div>
      </template>
    );

    assert.dom(html).hasClass(deviceMode);
    assert.dom(html).hasClass(`eighties-${deviceMode}`);
  });

  test('the same look for both modes is worn whatever the device', async function (assert) {
    await render(
      <template>
        <div {{applyColorScheme "eighties-dark" "eighties-dark"}}></div>
      </template>
    );

    assert.dom(html).hasClass('dark', "the look's own mode");
    assert.dom(html).doesNotHaveClass('light');
    assert.dom(html).hasClass('eighties-dark');

    await render(
      <template>
        <div {{applyColorScheme "light" "light"}}></div>
      </template>
    );

    assert.dom(html).hasClass('light');
    assert.dom(html).doesNotHaveClass('dark');
    assert.dom(html).doesNotHaveClass('eighties-dark');
  });

  test('changing the look swaps the classes', async function (assert) {
    const looks = trackedObject<{ light: Theme; dark: Theme }>({
      light: 'eighties-light',
      dark: 'eighties-light',
    });

    await render(
      <template>
        <div {{applyColorScheme looks.light looks.dark}}></div>
      </template>
    );

    assert.dom(html).hasClass('eighties-light');

    looks.light = 'eighties-dark';
    looks.dark = 'eighties-dark';
    await render(
      <template>
        <div {{applyColorScheme looks.light looks.dark}}></div>
      </template>
    );

    assert.dom(html).hasClass('eighties-dark');
    assert.dom(html).hasClass('dark');
    assert
      .dom(html)
      .doesNotHaveClass('eighties-light', 'only one look at a time');
    assert.dom(html).doesNotHaveClass('light');
  });

  test('only the 80s looks set the theme tokens', async function (assert) {
    const token = () =>
      getComputedStyle(html).getPropertyValue('--font-readout').trim();

    await render(
      <template>
        <div {{applyColorScheme "light" "light"}}></div>
      </template>
    );

    assert.strictEqual(token(), '', 'Light stays stock');

    await render(
      <template>
        <div {{applyColorScheme "eighties-light" "eighties-light"}}></div>
      </template>
    );

    assert.notStrictEqual(token(), '', '80s day sets its readout face');
  });
});
