import Service from '@ember/service';
import { module, test } from 'qunit';
import { render, type RenderingTestContext } from '@ember/test-helpers';
import { setupRenderingTest } from 'winds-mobi-client-web/tests/helpers';
import type { Station } from 'winds-mobi-client-web/services/store';
import StationNearbyCard from 'winds-mobi-client-web/components/station/nearby-card';
import { stationFixture } from 'winds-mobi-client-web/tests/helpers/station-fixture';

interface StationNearbyCardTestContext extends RenderingTestContext {
  station: Station;
}

class FakeRefreshService extends Service {
  lastRefresh = 0;
}

class FakeStoreService extends Service {
  request() {
    return Promise.resolve({ content: { data: [] } });
  }
}

const STATION: Station = stationFixture({
  last: { timestamp: Date.now() - 5 * 60 * 1000 },
});

module('Integration | Component | station/nearby-card', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(function () {
    this.owner.register('service:store', FakeStoreService);
    this.owner.register('service:refresh', FakeRefreshService);
  });

  test('it renders the header and the summary sections', async function (this: StationNearbyCardTestContext, assert) {
    const station: StationNearbyCardTestContext['station'] = STATION;

    await render(
      <template><StationNearbyCard @station={{station}} /></template>
    );

    assert.dom('[data-test-nearby-station-card]').exists();
    assert.dom('[data-test-station-title]').hasText('Holfuy 1804');
    assert
      .dom('h2 [data-test-station-title]')
      .exists('the station name is a heading, not just styled text');
    assert.dom('[data-test-station-summary-section]').exists();
  });
});
