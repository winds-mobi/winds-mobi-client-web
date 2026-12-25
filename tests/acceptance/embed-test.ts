import { module, test } from 'qunit';
import { click, currentURL, fillIn, select, visit } from '@ember/test-helpers';
import { setupApplicationTest } from 'winds-mobi-client-web/tests/helpers';
import { setupStubbedApi } from 'winds-mobi-client-web/tests/helpers/stub-api';

module('Acceptance | embed', function (hooks) {
  setupApplicationTest(hooks);
  setupStubbedApi(hooks);

  test('settings in the URL are stored once and dropped from the URL', async function (assert) {
    const settings = this.owner.lookup('service:settings');

    await visit(
      '/settings?arrowStyle=barbs&shrinkOldData=false&arrowSize=huge'
    );

    assert.strictEqual(currentURL(), '/settings');
    assert.strictEqual(settings.arrowStyle, 'barbs');
    assert.false(settings.shrinkOldData);
    assert.strictEqual(settings.arrowSize, 'md', 'an invalid value is ignored');
    assert
      .dom('[data-test-setting="shrinkOldData"]')
      .isNotChecked('Settings shows the stored value');
    assert.strictEqual(
      window.localStorage.getItem('settings.arrowStyle'),
      '"barbs"',
      'a top-level visit stores settings under their usual keys'
    );
  });

  test('menu=false hides the menu and stays in the URL', async function (assert) {
    await visit('/settings?menu=false');

    assert.dom('nav').doesNotExist();
    assert.strictEqual(currentURL(), '/settings?menu=false');

    await visit('/settings');

    assert.dom('nav').exists();
  });

  test('the embed page builds the iframe from the form', async function (assert) {
    const settings = this.owner.lookup('service:settings');

    await visit('/embed');

    assert
      .dom('[data-test-embed-snippet]')
      .includesText(
        '/map?longitude=8.2275&amp;latitude=46.8011&amp;zoom=7&amp;menu=false'
      )
      .includesText(
        'style="width: 100%; max-width: 100%; height: 500px; border: 0;"'
      );

    await select('[data-test-embed-setting="arrowStyle"]', 'barbs');
    await click('[data-test-embed-setting="shrinkOldData"]');
    await fillIn('[data-test-embed-station]', 'holfuy-1804');
    await fillIn('[data-test-embed-height]', '320');
    await click('[data-test-embed-show-menu]');

    assert
      .dom('[data-test-embed-snippet]')
      .includesText(
        '/map/holfuy-1804?longitude=8.2275&amp;latitude=46.8011&amp;zoom=7&amp;shrinkOldData=false&amp;arrowStyle=barbs"'
      )
      .includesText('height: 320px;');
    assert
      .dom('[data-test-embed-preview]')
      .hasAttribute('src', /\/map\/holfuy-1804\?.*arrowStyle=barbs/);

    assert.strictEqual(
      settings.arrowStyle,
      'modern',
      "the form never touches the visitor's own settings"
    );
  });

  test('beta features sit in their own card behind the beta toggle', async function (assert) {
    await visit('/embed');

    assert
      .dom('[data-test-embed-setting="hiddenStationsFeatureEnabled"]')
      .doesNotExist('hidden until beta is on');

    await click('[data-test-embed-setting="betaFeaturesEnabled"]');
    await click('[data-test-embed-setting="hiddenStationsFeatureEnabled"]');

    assert
      .dom('[data-test-embed-snippet]')
      .includesText('hiddenStationsFeatureEnabled=true')
      .includesText('betaFeaturesEnabled=true');

    await click('[data-test-embed-setting="betaFeaturesEnabled"]');

    assert
      .dom('[data-test-embed-snippet]')
      .doesNotIncludeText('hiddenStationsFeatureEnabled')
      .doesNotIncludeText('betaFeaturesEnabled');
  });

  test('the website goes into the snippet but not into the preview', async function (assert) {
    await visit('/embed');
    await fillIn('[data-test-embed-site]', 'https://club-xy.ch');

    assert
      .dom('[data-test-embed-snippet]')
      .includesText('menu=false&amp;site=https%3A%2F%2Fclub-xy.ch"');
    assert
      .dom('[data-test-embed-preview]')
      .hasAttribute('src', /^(?!.*site=).*menu=false$/);
  });
});
