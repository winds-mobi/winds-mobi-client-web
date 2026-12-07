import { module, test } from 'qunit';
import {
  click,
  currentURL,
  findAll,
  select,
  type TestContext,
  visit,
} from '@ember/test-helpers';
import { setupApplicationTest } from 'winds-mobi-client-web/tests/helpers';
import { setupStubbedApi } from 'winds-mobi-client-web/tests/helpers/stub-api';

// `@ember/test-helpers` doesn't publicly export its `ApplicationTestContext`
// (only the base `TestContext` and `RenderingTestContext`), so acceptance
// tests that read `this.element` need this shape declared locally.
interface SettingsRouteTestContext extends TestContext {
  element?: Element | null;
}

module('Acceptance | settings route', function (hooks) {
  setupApplicationTest(hooks);
  setupStubbedApi(hooks);

  test('it shows every preference with its default: on, except the compact lists, icon labels, wind direction, and beta features', async function (this: SettingsRouteTestContext, assert) {
    await visit('/settings');

    assert.dom('[data-test-navbar-link="settings"]').hasText('Settings');
    assert.dom('[data-test-setting="faviconFollowsStation"]').isChecked();
    assert.dom('[data-test-setting="showGustsOutline"]').isChecked();
    assert.dom('[data-test-setting="shrinkOldData"]').isChecked();
    assert.dom('[data-test-setting="nearbyCompactList"]').isNotChecked();
    assert.dom('[data-test-setting="favoritesCompactList"]').isNotChecked();
    assert.dom('[data-test-setting="useIconLabels"]').isNotChecked();
    assert
      .dom('[data-test-setting="windDirectionHistoryEnabled"]')
      .isNotChecked('shown without enabling beta features, and off by default');
    assert.dom('[data-test-setting="betaFeaturesEnabled"]').isNotChecked();
    assert
      .dom(this.element)
      .includesText(
        'Beta features are early access. We do not guarantee they work correctly.'
      );

    const settingNames = findAll('[data-test-setting]').map((element) =>
      element.getAttribute('data-test-setting')
    );

    assert.strictEqual(
      settingNames[settingNames.length - 1],
      'betaFeaturesEnabled',
      'beta features is the last preference on the page'
    );
  });

  test('a linked setting is highlighted, and only while it is linked', async function (assert) {
    await visit('/settings?section=shrinkOldData');

    assert
      .dom('.animate-setting-glow [data-test-setting="shrinkOldData"]')
      .exists();
    assert.dom('.animate-setting-glow').exists({ count: 1 });

    await visit('/favorites');
    await click('[data-test-navbar-link="settings"]');

    assert.strictEqual(currentURL(), '/settings');
    assert.dom('.animate-setting-glow').doesNotExist();
  });

  test('toggling a preference persists it to local storage', async function (assert) {
    await visit('/settings');

    await click('[data-test-setting="showGustsOutline"]');

    assert.dom('[data-test-setting="showGustsOutline"]').isNotChecked();
    assert.strictEqual(
      window.localStorage.getItem('settings.showGustsOutline'),
      'false',
      'the disabled preference is written to local storage'
    );

    // Back to the default removes the stored override.
    await click('[data-test-setting="showGustsOutline"]');

    assert.dom('[data-test-setting="showGustsOutline"]').isChecked();
    assert.strictEqual(
      window.localStorage.getItem('settings.showGustsOutline'),
      null,
      'restoring the default clears the stored override'
    );
  });

  test('the arrow size starts at M and persists a new size', async function (assert) {
    const settings = this.owner.lookup('service:settings');

    await visit('/settings');

    assert
      .dom('[data-test-arrow-size="md"]')
      .hasAttribute('aria-checked', 'true', 'M, the default');

    await click('[data-test-arrow-size="xl"]');

    assert.strictEqual(settings.arrowSize, 'xl');
    assert
      .dom('[data-test-arrow-size="xl"]')
      .hasAttribute('aria-checked', 'true');
    assert.notStrictEqual(
      window.localStorage.getItem('settings.arrowSize'),
      null,
      'the chosen size is written to local storage'
    );

    await click('[data-test-arrow-size="md"]');

    assert.strictEqual(
      window.localStorage.getItem('settings.arrowSize'),
      null,
      'back to the default clears the stored override'
    );
  });

  test('appearance wears the look picked for the device mode', async function (assert) {
    const settings = this.owner.lookup('service:settings');
    const html = document.documentElement;
    const deviceMode = window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';

    await visit('/settings');

    assert
      .dom('[data-test-setting="lightTheme"]')
      .hasValue('light', 'Light in light mode by default');
    assert
      .dom('[data-test-setting="darkTheme"]')
      .hasValue('dark', 'Dark in dark mode by default');
    assert.dom(html).hasClass(deviceMode, 'the device mode decides');

    await select('[data-test-setting="lightTheme"]', 'eighties-light');
    await select('[data-test-setting="darkTheme"]', 'eighties-dark');

    assert.strictEqual(settings.lightTheme, 'eighties-light');
    assert.strictEqual(settings.darkTheme, 'eighties-dark');
    assert
      .dom(html)
      .hasClass(`eighties-${deviceMode}`, "the device mode's look is worn");
    assert.dom(html).hasClass(deviceMode);

    await select('[data-test-setting="lightTheme"]', 'eighties-dark');

    assert
      .dom(html)
      .hasClass(
        'eighties-dark',
        'the same look in both modes, whatever the device'
      );
    assert.dom(html).hasClass('dark', "and that look's own mode");
    assert.dom(html).doesNotHaveClass('eighties-light');

    await select('[data-test-setting="lightTheme"]', 'light');
    await select('[data-test-setting="darkTheme"]', 'dark');

    assert.strictEqual(
      window.localStorage.getItem('settings.lightTheme'),
      null,
      'back to the defaults clears the stored looks'
    );
    assert.strictEqual(window.localStorage.getItem('settings.darkTheme'), null);
    assert.dom(html).hasClass(deviceMode);
    assert.dom(html).doesNotHaveClass('eighties-dark');
  });

  test('the arrow style starts at Modern and persists a new style', async function (assert) {
    const settings = this.owner.lookup('service:settings');

    await visit('/settings');

    assert
      .dom('[data-test-arrow-style="modern"]')
      .hasAttribute('aria-checked', 'true', 'Modern, the default');

    await click('[data-test-arrow-style="barbs"]');

    assert.strictEqual(settings.arrowStyle, 'barbs');
    assert
      .dom('[data-test-arrow-style-preview] svg path[fill="none"]')
      .exists('the preview draws wind barbs');

    await click('[data-test-arrow-style="modern"]');

    assert.strictEqual(
      window.localStorage.getItem('settings.arrowStyle'),
      null,
      'back to the default clears the stored override'
    );
  });

  test('toggling the compact nearby list preference persists it to local storage', async function (assert) {
    await visit('/settings');

    await click('[data-test-setting="nearbyCompactList"]');

    assert.dom('[data-test-setting="nearbyCompactList"]').isChecked();
    assert.strictEqual(
      window.localStorage.getItem('settings.nearbyCompactList'),
      'true',
      'the non-default preference is written to local storage'
    );

    await click('[data-test-setting="nearbyCompactList"]');

    assert.dom('[data-test-setting="nearbyCompactList"]').isNotChecked();
    assert.strictEqual(
      window.localStorage.getItem('settings.nearbyCompactList'),
      null,
      'restoring the default clears the stored override'
    );
  });

  test('toggling the compact favourites list preference persists it to local storage', async function (assert) {
    await visit('/settings');

    await click('[data-test-setting="favoritesCompactList"]');

    assert.dom('[data-test-setting="favoritesCompactList"]').isChecked();
    assert.strictEqual(
      window.localStorage.getItem('settings.favoritesCompactList'),
      'true',
      'the non-default preference is written to local storage'
    );

    await click('[data-test-setting="favoritesCompactList"]');

    assert.dom('[data-test-setting="favoritesCompactList"]').isNotChecked();
    assert.strictEqual(
      window.localStorage.getItem('settings.favoritesCompactList'),
      null,
      'restoring the default clears the stored override'
    );
  });

  test('turning on beta features reveals the hide-stations toggle, off by default, instead of the nothing-in-beta note', async function (assert) {
    await visit('/settings');

    assert
      .dom('[data-test-setting="hiddenStationsFeatureEnabled"]')
      .doesNotExist();

    await click('[data-test-setting="betaFeaturesEnabled"]');

    assert
      .dom('[data-test-setting="hiddenStationsFeatureEnabled"]')
      .isNotChecked();
    assert.dom('[data-test-beta-features-empty]').doesNotExist();
  });

  test('it navigates to settings from the mobile menu without reloading', async function (assert) {
    await visit('/map');

    await click('[data-test-navbar-mobile-menu-button]');
    await click(
      '[data-test-navbar-mobile-menu] [data-test-navbar-link="settings"]'
    );

    assert.strictEqual(currentURL(), '/settings');
    assert.dom('[data-test-navbar-mobile-menu]').doesNotExist();
    assert.dom('[data-test-setting="faviconFollowsStation"]').exists();
  });
});
