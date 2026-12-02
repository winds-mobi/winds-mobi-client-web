import { module, test } from 'qunit';
import {
  STATION_PANEL_SIZES,
  isStationPanelSize,
  stationPanelExtent,
} from 'winds-mobi-client-web/utils/station-panel-size';
import { mapPaddingForPlacement } from 'winds-mobi-client-web/utils/map-padding';

module('Unit | Utility | station-panel-size', function () {
  test('it offers every Drawer size, from more map to more detail', function (assert) {
    assert.deepEqual(
      [...STATION_PANEL_SIZES],
      ['xs', 'sm', 'md', 'lg', 'xl', 'full']
    );
  });

  test('only the offered sizes are accepted', function (assert) {
    assert.true(isStationPanelSize('lg'));
    assert.false(isStationPanelSize('huge'), 'not a Drawer size');
    assert.false(isStationPanelSize(undefined), 'nothing stored');
  });

  test('a size is its Drawer length when the screen has room for it', function (assert) {
    assert.strictEqual(stationPanelExtent('xs', 2000), 352);
    assert.strictEqual(stationPanelExtent('sm', 2000), 480);
    assert.strictEqual(stationPanelExtent('md', 2000), 768);
    assert.strictEqual(stationPanelExtent('lg', 2000), 1024);
    assert.strictEqual(stationPanelExtent('xl', 2000), 1280);
  });

  test('a size never grows past the screen minus the Drawer margin', function (assert) {
    assert.strictEqual(stationPanelExtent('md', 700), 668, '700 - 32');
    assert.strictEqual(stationPanelExtent('xl', 700), 668, 'same cap');
  });

  test('full is the whole screen minus its inset', function (assert) {
    assert.strictEqual(stationPanelExtent('full', 900), 884, '900 - 16');
  });

  test('the map padding follows the size on the axis the panel grows on', function (assert) {
    const viewport = { width: 1440, height: 900 };

    assert.deepEqual(mapPaddingForPlacement(true, 'md', viewport), {
      top: 0,
      bottom: 0,
      left: 768,
      right: 0,
    });
    assert.deepEqual(mapPaddingForPlacement(false, 'md', viewport), {
      top: 0,
      bottom: 768,
      left: 0,
      right: 0,
    });
    assert.deepEqual(
      mapPaddingForPlacement(false, 'lg', viewport),
      { top: 0, bottom: 868, left: 0, right: 0 },
      'capped by the screen height, like the panel itself'
    );
  });
});
