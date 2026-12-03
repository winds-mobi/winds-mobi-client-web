import { module, test } from 'qunit';
import {
  click,
  currentURL,
  type TestContext,
  visit,
  waitUntil,
} from '@ember/test-helpers';
import { setupApplicationTest } from 'winds-mobi-client-web/tests/helpers';
import { hasWebGL } from 'winds-mobi-client-web/tests/helpers/webgl';
import RefreshService from 'winds-mobi-client-web/services/refresh';
import type { Station } from 'winds-mobi-client-web/services/store';
import { stationFixture } from 'winds-mobi-client-web/tests/helpers/station-fixture';
import {
  setupStubbedApi,
  stationsApi,
} from 'winds-mobi-client-web/tests/helpers/stub-api';

// Every test in this module waits on MapLibre's `idle` event (directly or
// via the bounds-driven station request it feeds) — see tests/helpers/webgl.ts.
const webGLAvailable = hasWebGL();

const STATION_FIXTURES: Station[] = [stationFixture()];

class ShortIntervalRefreshService extends RefreshService {
  refreshIntervalMs = 75;
  countdownTickMs = 10;
}

function countStationRequests(calls: string[]) {
  return calls.filter((url) => url.includes('/stations/?')).length;
}

function assertCurrentMapUrl(
  assert: Assert,
  expectedQueryParams: Record<string, string>
) {
  const url = new URL(currentURL(), 'https://winds.mobi');

  assert.strictEqual(url.pathname, '/map');
  assert.deepEqual(
    Object.fromEntries(url.searchParams.entries()),
    expectedQueryParams
  );
}

module('Acceptance | map query params', function (hooks) {
  setupApplicationTest(hooks);
  const api = setupStubbedApi(hooks);

  hooks.beforeEach(function () {
    api.respond = stationsApi({ stations: STATION_FIXTURES });
  });

  test.if(
    'it uses the URL view for the initial map and station request',
    webGLAvailable,
    async function (this: TestContext, assert) {
      await visit('/map?longitude=8.12345&latitude=46.54321&zoom=9.5');

      assertCurrentMapUrl(assert, {
        latitude: '46.54321',
        longitude: '8.12345',
        zoom: '9.5',
      });
      assert.true(
        api.calls.some(
          (url) =>
            url.includes('within-pt1-lat=') &&
            url.includes('within-pt1-lon=') &&
            url.includes('within-pt2-lat=') &&
            url.includes('within-pt2-lon=') &&
            url.includes('is-highest-duplicates-rating=true') &&
            url.includes('limit=470')
        )
      );
    }
  );

  test.if(
    'it force refreshes stations from the navbar button',
    webGLAvailable,
    async function (this: TestContext, assert) {
      // Data older than the store's soft expiry, so a refresh refetches it.
      api.responseAgeMs = 60 * 1000;
      await visit('/map?longitude=8.12345&latitude=46.54321&zoom=9.5');

      const initialStationRequestCount = countStationRequests(api.calls);

      assert.dom('[data-test-navbar-refresh]').exists();

      await click('[data-test-navbar-refresh]');

      assert.strictEqual(
        countStationRequests(api.calls),
        initialStationRequestCount + 1
      );
    }
  );

  test.if(
    'it auto refreshes stations after the refresh interval',
    webGLAvailable,
    async function (this: TestContext, assert) {
      // Data older than the store's soft expiry, so a refresh refetches it.
      api.responseAgeMs = 60 * 1000;
      this.owner.register('service:refresh', ShortIntervalRefreshService);

      await visit('/map?longitude=8.12345&latitude=46.54321&zoom=9.5');

      const initialStationRequestCount = countStationRequests(api.calls);

      await waitUntil(
        () => countStationRequests(api.calls) > initialStationRequestCount
      );

      assert.true(
        countStationRequests(api.calls) >= initialStationRequestCount + 1
      );
    }
  );

  test.if(
    'it resets to the default view when the logo is clicked',
    webGLAvailable,
    async function (assert) {
      await visit('/map?longitude=8.12345&latitude=46.54321&zoom=9.5');
      await click('[data-test-navbar-logo]');

      // The logo link's @query targets app/controllers/map.ts's own declared
      // defaults (DEFAULT_MAP_LNG/LAT/ZOOM) exactly -- Ember's query-param
      // serialization omits a param from the URL entirely when its value
      // equals the controller's default, so the "reset to default" URL is
      // bare `/map` with no query string at all, not one explicitly
      // spelling out the defaults.
      assertCurrentMapUrl(assert, {});
    }
  );

  test.if(
    'a cold start at the root reopens the last map view',
    webGLAvailable,
    async function (this: TestContext, assert) {
      this.owner
        .lookup('service:tracked-local-storage')
        .setItem(
          'app.lastUrl',
          '/map?latitude=46.12345&longitude=9.87654&zoom=11.5'
        );

      await visit('/');

      assertCurrentMapUrl(assert, {
        latitude: '46.12345',
        longitude: '9.87654',
        zoom: '11.5',
      });
    }
  );
});
