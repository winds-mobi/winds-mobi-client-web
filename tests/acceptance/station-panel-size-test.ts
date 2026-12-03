import { module, test } from 'qunit';
import { click, visit } from '@ember/test-helpers';
import { setupApplicationTest } from 'winds-mobi-client-web/tests/helpers';
import { Type } from '@warp-drive/core/types/symbols';
import type { History, Station } from 'winds-mobi-client-web/services/store';
import { stationFixture } from 'winds-mobi-client-web/tests/helpers/station-fixture';
import {
  setupStubbedApi,
  stationsApi,
} from 'winds-mobi-client-web/tests/helpers/stub-api';

const STATION_FIXTURE: Station = stationFixture({
  latitude: 46.521,
  longitude: 6.632,
});

const HISTORY_FIXTURES: History[] = [
  {
    id: 'holfuy-1804:1710000000',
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

module('Acceptance | station panel size', function (hooks) {
  setupApplicationTest(hooks);
  const api = setupStubbedApi(hooks);

  hooks.beforeEach(function () {
    api.respond = stationsApi({
      stations: [STATION_FIXTURE],
      history: HISTORY_FIXTURES,
    });
  });

  test('the setting starts at the default size and persists a new one', async function (assert) {
    const settings = this.owner.lookup('service:settings');

    await visit('/settings');

    assert
      .dom('[data-test-station-panel-size="sm"]')
      .hasAttribute('aria-checked', 'true', 'S, the default');

    await click('[data-test-station-panel-size="lg"]');

    assert.strictEqual(settings.stationPanelSize, 'lg');
    assert
      .dom('[data-test-station-panel-size="lg"]')
      .hasAttribute('aria-checked', 'true');
    assert.notStrictEqual(
      window.localStorage.getItem('settings.stationPanelSize'),
      null,
      'the chosen size is written to local storage'
    );

    await click('[data-test-station-panel-size="sm"]');

    assert.strictEqual(settings.stationPanelSize, 'sm');
    assert.strictEqual(
      window.localStorage.getItem('settings.stationPanelSize'),
      null,
      'back to the default clears the stored override'
    );
  });

  test('the station panel takes the chosen size', async function (assert) {
    this.owner.lookup('service:settings').setStationPanelSize('lg');

    await visit('/map/holfuy-1804');

    // Frontile names its Drawer size class by axis: vertical for the bottom
    // sheet, horizontal for the side panel.
    const axis =
      this.owner.lookup('service:panel-placement').placement === 'left'
        ? 'horizontal'
        : 'vertical';

    assert.dom('[data-test-station-panel]').hasClass(`drawer--${axis}-lg`);
  });

  test('a stored size the app does not offer falls back to the default', function (assert) {
    const settings = this.owner.lookup('service:settings');

    settings.storedStationPanelSize = 'huge';

    assert.strictEqual(settings.stationPanelSize, 'sm');
  });
});
