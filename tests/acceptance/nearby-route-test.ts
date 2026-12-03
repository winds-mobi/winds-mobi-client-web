import { module, test } from 'qunit';
import { click, currentURL, settled, visit } from '@ember/test-helpers';
import { setupApplicationTest } from 'winds-mobi-client-web/tests/helpers';
import { Type } from '@warp-drive/core/types/symbols';
import RefreshService from 'winds-mobi-client-web/services/refresh';
import NearbyLocationService from 'winds-mobi-client-web/services/nearby-location';
import type { History, Station } from 'winds-mobi-client-web/services/store';
import { stationFixture } from 'winds-mobi-client-web/tests/helpers/station-fixture';
import {
  setupStubbedApi,
  stationsApi,
} from 'winds-mobi-client-web/tests/helpers/stub-api';

const STATION_FIXTURES: Station[] = [
  stationFixture({ latitude: 46.521, longitude: 6.632 }),
  stationFixture({
    id: 'holfuy-2222',
    altitude: 2222,
    latitude: 46.53,
    longitude: 6.64,
    isPeak: true,
    name: 'Holfuy 2222',
    last: {
      direction: 220,
      speed: 20,
      gusts: 28,
      temperature: 3,
      humidity: 58,
      pressure: 1008,
    },
  }),
];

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

class ShortIntervalRefreshService extends RefreshService {
  refreshIntervalMs = 75;
  countdownTickMs = 10;
}

const NEARBY_STATION_CARD_SELECTOR = '[data-test-nearby-station-card]';
const NEARBY_LOCATION_BUTTON_SELECTOR = '[data-test-nearby-location-button]';
const DEFAULT_COORDINATES = {
  accuracy: 20,
  latitude: 46.521,
  longitude: 6.632,
};

function countStationRequests(calls: string[]) {
  return calls.filter((url) => !url.includes('/historic/')).length;
}

function stubPromptPermission(nearbyLocation: NearbyLocationService) {
  nearbyLocation.syncPermissionState = () => {
    nearbyLocation.permissionState = 'prompt';
    return Promise.resolve();
  };
}

function setGrantedCoordinates(
  nearbyLocation: NearbyLocationService,
  coordinates = DEFAULT_COORDINATES
) {
  nearbyLocation.permissionState = 'granted';
  nearbyLocation.requestState = 'ready';
  nearbyLocation.coordinates = coordinates;
}

function stubGrantedPermission(nearbyLocation: NearbyLocationService) {
  nearbyLocation.syncPermissionState = () => {
    setGrantedCoordinates(nearbyLocation);
    return Promise.resolve();
  };
}

module('Acceptance | nearby route', function (hooks) {
  setupApplicationTest(hooks);
  const api = setupStubbedApi(hooks);

  hooks.beforeEach(function () {
    api.respond = stationsApi({
      stations: STATION_FIXTURES,
      history: HISTORY_FIXTURES,
    });
  });

  test('it shows the explainer and waits for the nearby location button when access is not granted yet', async function (assert) {
    const nearbyLocation = this.owner.lookup('service:nearby-location');

    stubPromptPermission(nearbyLocation);

    await visit('/nearby');

    assert.dom('[data-test-nearby-location-prompt]').exists();
    assert.dom(NEARBY_LOCATION_BUTTON_SELECTOR).exists();
    assert.strictEqual(countStationRequests(api.calls), 0);
  });

  test('it requests location after the user uses the nearby location button and then loads nearby stations', async function (assert) {
    const nearbyLocation = this.owner.lookup('service:nearby-location');

    stubPromptPermission(nearbyLocation);
    nearbyLocation.requestCurrentPosition = () => {
      setGrantedCoordinates(nearbyLocation, {
        ...DEFAULT_COORDINATES,
        accuracy: 25,
      });
      return Promise.resolve();
    };

    await visit('/nearby');
    await click(NEARBY_LOCATION_BUTTON_SELECTOR);

    assert.dom('[data-test-nearby-location-prompt]').doesNotExist();
    assert.dom(NEARBY_STATION_CARD_SELECTOR).exists({ count: 2 });
    assert.dom('[data-test-station-distance]').exists({ count: 2 });
    assert.true(countStationRequests(api.calls) > 0);
  });

  test('it skips the button when geolocation permission is already granted', async function (assert) {
    const nearbyLocation = this.owner.lookup('service:nearby-location');

    stubGrantedPermission(nearbyLocation);

    await visit('/nearby');

    assert.dom('[data-test-nearby-location-prompt]').doesNotExist();
    assert.dom(NEARBY_LOCATION_BUTTON_SELECTOR).doesNotExist();
    assert.dom(NEARBY_STATION_CARD_SELECTOR).exists({ count: 2 });
    assert.true(countStationRequests(api.calls) > 0);
  });

  test('it opens the map zoomed to a station when its name is clicked', async function (assert) {
    const nearbyLocation = this.owner.lookup('service:nearby-location');

    stubGrantedPermission(nearbyLocation);

    await visit('/nearby');

    await click(`${NEARBY_STATION_CARD_SELECTOR} [data-test-station-title]`);

    const params = new URL(currentURL(), 'https://winds.mobi').searchParams;
    assert.strictEqual(params.get('latitude'), '46.521');
    assert.strictEqual(params.get('longitude'), '6.632');
    assert.strictEqual(params.get('zoom'), '10');
  });

  test('it shows compact cards when the compact nearby list preference is on', async function (assert) {
    const nearbyLocation = this.owner.lookup('service:nearby-location');

    stubGrantedPermission(nearbyLocation);

    await visit('/nearby');

    assert.dom('[data-test-nearby-stations-compact]').doesNotExist();
    assert
      .dom('[data-test-nearby-station-card-compact]')
      .doesNotExist('compact cards are not rendered in card view');

    this.owner.lookup('service:settings').nearbyCompactList = true;
    await settled();

    assert
      .dom(NEARBY_STATION_CARD_SELECTOR)
      .doesNotExist('full cards are not rendered in compact view');
    assert
      .dom('[data-test-nearby-station-card-compact]')
      .exists({ count: STATION_FIXTURES.length });
    assert
      .dom('[data-test-nearby-station-card-compact="holfuy-1804"]')
      .includesText('Holfuy 1804');

    this.owner.lookup('service:settings').nearbyCompactList = false;
    await settled();

    assert.dom(NEARBY_STATION_CARD_SELECTOR).exists({ count: 2 });
    assert.dom('[data-test-nearby-station-card-compact]').doesNotExist();
  });

  test('it keeps the refresh button visible and refreshes nearby stations', async function (assert) {
    // Data older than the store's soft expiry, so a refresh refetches it.
    api.responseAgeMs = 60 * 1000;
    this.owner.register('service:refresh', ShortIntervalRefreshService);
    const nearbyLocation = this.owner.lookup('service:nearby-location');

    stubGrantedPermission(nearbyLocation);

    await visit('/nearby');

    const initialStationRequestCount = countStationRequests(api.calls);

    assert.dom(NEARBY_LOCATION_BUTTON_SELECTOR).doesNotExist();
    assert.dom('[data-test-navbar-refresh]').exists();

    await click('[data-test-navbar-refresh]');

    assert.true(countStationRequests(api.calls) > initialStationRequestCount);
  });
});
