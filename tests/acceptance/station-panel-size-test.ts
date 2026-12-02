import Service from '@ember/service';
import { module, test } from 'qunit';
import { click, visit } from '@ember/test-helpers';
import { setupApplicationTest } from 'winds-mobi-client-web/tests/helpers';
import { Type } from '@warp-drive/core/types/symbols';
import type { History, Station } from 'winds-mobi-client-web/services/store';

type FakeStoreRequest = {
  url?: string;
};

const STATION_FIXTURE: Station = {
  id: 'holfuy-1804',
  altitude: 1804,
  latitude: 46.521,
  longitude: 6.632,
  isPeak: false,
  providerName: 'Holfuy',
  providerUrl: 'https://example.com/stations/holfuy-1804',
  name: 'Holfuy 1804',
  last: {
    timestamp: 1_710_000_000_000,
    direction: 240,
    speed: 12,
    gusts: 18,
    temperature: 7,
    humidity: 65,
    pressure: 1012,
    rain: 0,
  },
  [Type]: 'station',
};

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

class FakeStoreService extends Service {
  request(request: FakeStoreRequest) {
    const url = request.url ?? '';

    // History and the map's bounds query are lists, a single station is one
    // record.
    if (url.includes('/historic/')) {
      return Promise.resolve({ content: { data: HISTORY_FIXTURES } });
    }

    if (url.includes(`/stations/${STATION_FIXTURE.id}/?`)) {
      return Promise.resolve({ content: { data: STATION_FIXTURE } });
    }

    return Promise.resolve({ content: { data: [STATION_FIXTURE] } });
  }
}

module('Acceptance | station panel size', function (hooks) {
  setupApplicationTest(hooks);

  hooks.beforeEach(function () {
    this.owner.register('service:store', FakeStoreService);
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
