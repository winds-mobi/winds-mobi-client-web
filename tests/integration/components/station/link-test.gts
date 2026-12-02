import { module, test } from 'qunit';
import { blur, focus, render } from '@ember/test-helpers';
import { Type } from '@warp-drive/core/types/symbols';
import { setupRenderingTest } from 'winds-mobi-client-web/tests/helpers';
import type { Station } from 'winds-mobi-client-web/services/store';
import StationLink from 'winds-mobi-client-web/components/station/link';

const STATION: Station = {
  id: 'holfuy-1804',
  altitude: 1804,
  latitude: 46.67719,
  longitude: 7.86323,
  isPeak: false,
  providerName: 'Holfuy',
  providerUrl: 'https://example.com/stations/holfuy-1804',
  name: 'Holfuy 1804',
  last: {
    timestamp: Date.now(),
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

module('Integration | Component | station/link', function (hooks) {
  setupRenderingTest(hooks);

  test('it links the station name and hints "Show on map" in a tooltip', async function (assert) {
    const station = STATION;

    await render(<template><StationLink @station={{station}} /></template>);

    assert.dom('[data-test-station-title]').hasText('Holfuy 1804');
    assert
      .dom('[data-test-station-title]')
      .doesNotHaveAttribute('title', 'the hint is a tooltip, not a title');
    assert.dom('[role="tooltip"]').doesNotExist();

    await focus('[data-test-station-title]');

    assert.dom('[role="tooltip"]').hasText('Show on map');
    assert
      .dom('[data-test-station-title]')
      .hasAttribute('aria-describedby', /.+/);

    await blur('[data-test-station-title]');

    assert.dom('[role="tooltip"]').doesNotExist();
  });
});
