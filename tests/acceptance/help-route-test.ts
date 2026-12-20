import { module, test } from 'qunit';
import { click, currentURL, visit } from '@ember/test-helpers';
import { Type } from '@warp-drive/core/types/symbols';
import { setupApplicationTest } from 'winds-mobi-client-web/tests/helpers';
import {
  setupStubbedApi,
  stationsApi,
} from 'winds-mobi-client-web/tests/helpers/stub-api';
import type { History, Station } from 'winds-mobi-client-web/services/store';
import { stationFixture } from 'winds-mobi-client-web/tests/helpers/station-fixture';

const STATION_FIXTURE: Station = stationFixture();

const HISTORY_FIXTURES: History[] = [
  {
    id: '1710000000',
    direction: 240,
    speed: 12,
    gusts: 18,
    temperature: 7,
    humidity: 65,
    rain: 0,
    timestamp: 1_710_000_000_000,
    [Type]: 'history',
  },
];

module('Acceptance | help route', function (hooks) {
  setupApplicationTest(hooks);
  const api = setupStubbedApi(hooks);

  hooks.beforeEach(function () {
    api.respond = stationsApi({
      stations: [STATION_FIXTURE],
      history: HISTORY_FIXTURES,
    });
  });

  test('its arrow playground explains the arrow it draws', async function (assert) {
    await visit('/help');

    assert.dom('[data-test-playground-arrow]').exists();
    assert
      .dom('[data-test-playground-explain="direction"]')
      .includesText('comes from the SW (225°), so the arrow points NE');
    assert
      .dom('[data-test-playground-explain="shape"]')
      .includesText('Its round centre means a flat-ground station');

    await click('[data-test-playground="peak"]');

    assert
      .dom('[data-test-playground-explain="shape"]')
      .includesText('Its triangle-shaped body means a mountain station');

    await click('[data-test-playground-style="barbs"]');

    assert
      .dom('[data-test-playground-explain="shape"]')
      .includesText('meteorological wind barb');
    assert
      .dom('[data-test-playground-explain="feathers"]')
      .includesText('rounded to the nearest 5, here 10');
  });

  test('its arrow playground disables a slider while its setting is off', async function (assert) {
    await visit('/help');

    assert.dom('[data-test-playground="gusts"]').isNotDisabled();
    assert.dom('[data-test-playground="age"]').isNotDisabled();

    await click('[data-test-playground="highlightGusts"]');
    await click('[data-test-playground="shrinkOldData"]');

    assert.dom('[data-test-playground="gusts"]').isDisabled();
    assert.dom('[data-test-playground="age"]').isDisabled();
    assert
      .dom('[data-test-playground-explain="gusts"]')
      .includesText('Highlighting gusts is off');
  });

  test('its mentions of Settings link to that setting', async function (assert) {
    await visit('/help');

    assert
      .dom('[data-test-help-settings-link="showGustsOutline"]')
      .hasText('Settings')
      .hasAttribute('href', '/settings?section=showGustsOutline');

    await click('[data-test-help-settings-link="showGustsOutline"]');

    assert.strictEqual(currentURL(), '/settings?section=showGustsOutline');
  });

  test('it shows the help page and live station example', async function (assert) {
    await visit('/help');

    assert.dom('[data-test-navbar-link="help"]').exists();
    assert.dom('[data-test-navbar-link="help"]').hasText('Help');
    assert.dom('[data-test-station-title]').hasText('Holfuy 1804');
    assert.dom('[data-test-station-summary-section]').exists();
    assert.dom('[data-test-station-wind-section]').exists();
    assert.dom('[data-test-station-air-section]').exists();
    assert.dom('[data-test-station-provider-link]').includesText('Holfuy');
    assert.dom('[data-test-help-changelog]').exists();
    assert.dom('[data-test-help-changelog-version]').hasText('unreleased');
    assert
      .dom('[data-test-help-changelog-link]')
      .hasAttribute(
        'href',
        'https://github.com/winds-mobi/winds-mobi-client-web/blob/main/CHANGELOG.md'
      );
    assert
      .dom('[data-test-help-discord-link]')
      .hasAttribute('href', 'https://discord.gg/6VU23xDv5v');
    assert.dom('[data-test-help-provider-link]').exists({ count: 19 });
    assert
      .dom('[data-test-help-provider-link][href="https://holfuy.com"]')
      .includesText('holfuy.com');
    assert
      .dom('[data-test-help-eccc-attribution]')
      .includesText('Data Source: Environment and Climate Change Canada');
    assert
      .dom('[data-test-help-eccc-licence-link]')
      .hasAttribute(
        'href',
        'https://eccc-msc.github.io/open-data/licence/readme_en/'
      );
  });

  test('it navigates to help from the mobile menu without reloading the app', async function (assert) {
    await visit('/nearby');

    await click('[data-test-navbar-mobile-menu-button]');

    assert.dom('[data-test-navbar-mobile-menu]').exists();

    await click(
      '[data-test-navbar-mobile-menu] [data-test-navbar-link="help"]'
    );

    assert.strictEqual(currentURL(), '/help');
    assert.dom('[data-test-navbar-mobile-menu]').doesNotExist();
    assert.dom('[data-test-help-changelog]').exists();
  });

  test('the FAQ opens each answer on demand', async function (assert) {
    await visit('/help');

    assert
      .dom('[data-test-help-faq-sosm] button[aria-expanded]')
      .hasAttribute(
        'aria-expanded',
        'false',
        'only the first answer starts open'
      );

    await click('[data-test-help-faq-sosm] button[aria-expanded]');

    assert
      .dom('[data-test-help-faq-sosm] button[aria-expanded]')
      .hasAttribute(
        'aria-expanded',
        'true',
        'pressing a question opens its answer'
      );
    assert
      .dom('[data-test-help-faq-sosm] a[href="https://sosm.ch/"]')
      .exists('the answer keeps its link');
  });

  test('its overview links to each page it describes, and to the terms', async function (assert) {
    await visit('/help');

    for (const route of ['map', 'nearby', 'favorites']) {
      assert
        .dom(`[data-test-help-section-link="${route}"]`)
        .hasAttribute('href', `/${route}`);
    }
    assert
      .dom('[data-test-help-terms-link]')
      .hasAttribute('href', 'https://winds.mobi/api/2.3/doc');
  });

  test('Help links to the embed page', async function (assert) {
    await visit('/help');
    await click('[data-test-help-embed-link]');

    assert.strictEqual(currentURL(), '/embed');
    assert
      .dom('[data-test-embed-terms-link]')
      .hasAttribute('href', 'https://winds.mobi/api/2.3/doc');
  });

  test('every API request names the embedding site from the site param', async function (assert) {
    await visit('/help?site=club-xy.ch');

    assert.ok(api.headers.length > 0, 'Help made API requests');
    assert.deepEqual(
      api.headers.map((headers) => headers.get('Winds-Mobi-Client')),
      api.headers.map(() => 'https://club-xy.ch')
    );
    assert.strictEqual(currentURL(), '/help?site=club-xy.ch', 'site stays');
  });

  test('without an embed site, every API request names the app itself', async function (assert) {
    await visit('/help');

    assert.ok(api.headers.length > 0, 'Help made API requests');
    assert.true(
      api.headers.every(
        (headers) => headers.get('Winds-Mobi-Client') === 'localhost'
      ),
      'a test build is not production, so it says localhost'
    );
  });
});
