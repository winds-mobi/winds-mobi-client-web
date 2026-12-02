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

    if (url.includes('/historic/')) {
      return Promise.resolve({ content: { data: HISTORY_FIXTURES } });
    }

    return Promise.resolve({ content: { data: STATION_FIXTURE } });
  }
}

module('Acceptance | station favorite toggle', function (hooks) {
  setupApplicationTest(hooks);

  hooks.beforeEach(function () {
    this.owner.register('service:store', FakeStoreService);
  });

  test('starring a station saves it to the local favourites list', async function (assert) {
    await visit('/map/holfuy-1804');
    await click('[data-test-station-actions]');

    assert.dom('[data-test-station-favorite]').hasText('Favourite');
    // The menu renders inside the map's pointer-events-none overlay slot.
    // click() dispatches straight to the element without hit-testing, so it
    // would pass even if a real tap fell through the menu to the map.
    assert
      .dom('[data-test-station-favorite]')
      .hasStyle(
        { pointerEvents: 'auto' },
        'a real tap reaches the menu item, not the map beneath it'
      );

    await click('[data-test-station-favorite]');

    assert
      .dom('[data-test-station-favorite]')
      .doesNotExist('choosing an action closes the menu');

    await click('[data-test-station-actions]');

    assert.dom('[data-test-station-favorite]').hasText('Unfavourite');

    const favorites = this.owner.lookup('service:favorites');

    assert.deepEqual(favorites.stationIds, ['holfuy-1804']);
  });

  test('unstarring a favourite station removes it from the local list', async function (assert) {
    const favorites = this.owner.lookup('service:favorites');

    favorites.add('holfuy-1804');

    await visit('/map/holfuy-1804');
    await click('[data-test-station-actions]');

    assert.dom('[data-test-station-favorite]').hasText('Unfavourite');

    await click('[data-test-station-favorite]');
    await click('[data-test-station-actions]');

    assert.dom('[data-test-station-favorite]').hasText('Favourite');

    assert.deepEqual(favorites.stationIds, []);
  });
});
