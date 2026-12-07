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
    assert.dom(html).doesNotHaveClass('retro');
    assert.dom(html).doesNotHaveClass('eighties');
  });

  test('it wears the look picked for the device mode', async function (assert) {
    await render(
      <template>
        <div {{applyColorScheme "retro" "eighties"}}></div>
      </template>
    );

    assert.dom(html).hasClass(deviceMode);
    assert.dom(html).hasClass(deviceMode === 'dark' ? 'eighties' : 'retro');
  });

  test('the same look for both modes is worn whatever the device', async function (assert) {
    await render(
      <template>
        <div {{applyColorScheme "eighties" "eighties"}}></div>
      </template>
    );

    assert.dom(html).hasClass('dark', "the look's own mode");
    assert.dom(html).doesNotHaveClass('light');
    assert.dom(html).hasClass('eighties');

    await render(
      <template>
        <div {{applyColorScheme "light" "light"}}></div>
      </template>
    );

    assert.dom(html).hasClass('light');
    assert.dom(html).doesNotHaveClass('dark');
    assert.dom(html).doesNotHaveClass('eighties');
  });

  test('changing the look swaps the classes', async function (assert) {
    const looks = trackedObject<{ light: Theme; dark: Theme }>({
      light: 'retro',
      dark: 'retro',
    });

    await render(
      <template>
        <div {{applyColorScheme looks.light looks.dark}}></div>
      </template>
    );

    assert.dom(html).hasClass('retro');

    looks.light = 'eighties';
    looks.dark = 'eighties';
    await render(
      <template>
        <div {{applyColorScheme looks.light looks.dark}}></div>
      </template>
    );

    assert.dom(html).hasClass('eighties');
    assert.dom(html).hasClass('dark');
    assert.dom(html).doesNotHaveClass('retro', 'only one look at a time');
    assert.dom(html).doesNotHaveClass('light');
  });

  test('Light and Dark set no theme tokens; the other looks do', async function (assert) {
    const looks = trackedObject<{ look: Theme }>({ look: 'light' });
    const token = () =>
      getComputedStyle(html).getPropertyValue('--font-readout').trim();

    await render(
      <template>
        <div {{applyColorScheme looks.look looks.look}}></div>
      </template>
    );

    assert.strictEqual(token(), '', 'Light stays stock');

    looks.look = 'dark';
    await render(
      <template>
        <div {{applyColorScheme looks.look looks.look}}></div>
      </template>
    );

    assert.strictEqual(token(), '', 'Dark stays stock');

    for (const look of ['eighties', 'retro', 'xmas'] as const) {
      looks.look = look;
      await render(
        <template>
          <div {{applyColorScheme looks.look looks.look}}></div>
        </template>
      );

      assert.notStrictEqual(token(), '', `${look} sets its readout face`);
    }
  });
});
