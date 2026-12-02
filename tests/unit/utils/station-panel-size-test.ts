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

  test('a side panel is its Drawer width when the screen has room for it', function (assert) {
    assert.strictEqual(stationPanelExtent('xs', 2000, true), 352);
    assert.strictEqual(stationPanelExtent('sm', 2000, true), 480);
    assert.strictEqual(stationPanelExtent('md', 2000, true), 768);
    assert.strictEqual(stationPanelExtent('lg', 2000, true), 1024);
    assert.strictEqual(stationPanelExtent('xl', 2000, true), 1280);
  });

  test('a side panel never grows past the screen minus the Drawer margin', function (assert) {
    assert.strictEqual(stationPanelExtent('md', 700, true), 668, '700 - 32');
    assert.strictEqual(stationPanelExtent('xl', 700, true), 668, 'same cap');
  });

  test('a bottom sheet is a share of the screen height, so every step differs on a phone', function (assert) {
    // iPhone 17: 874px tall.
    const heights = (['xs', 'sm', 'md', 'lg', 'xl'] as const).map((size) =>
      Math.round(stationPanelExtent(size, 874, false))
    );

    assert.deepEqual(
      heights,
      [219, 350, 481, 612, 743],
      '25%, 40%, 55%, 70% and 85% of the screen'
    );
  });

  test('a bottom sheet stays between its minimum and maximum', function (assert) {
    assert.strictEqual(
      stationPanelExtent('sm', 400, false),
      256,
      'a phone in landscape: the 16rem minimum, not 40% (160px)'
    );
    assert.strictEqual(
      stationPanelExtent('xs', 2000, false),
      352,
      'a tall screen: the 22rem maximum, not 25% (500px)'
    );
    assert.strictEqual(
      stationPanelExtent('xl', 400, false),
      368,
      'never past the screen minus the Drawer margin (400 - 32)'
    );
  });

  test('full is the whole screen minus its inset, on either axis', function (assert) {
    assert.strictEqual(stationPanelExtent('full', 900, true), 884, '900 - 16');
    assert.strictEqual(stationPanelExtent('full', 900, false), 884);
  });

  test('the map padding follows the size on the axis the panel grows on', function (assert) {
    const viewport = { width: 1440, height: 900 };

    assert.deepEqual(mapPaddingForPlacement(true, 'md', viewport), {
      top: 0,
      bottom: 0,
      left: 768,
      right: 0,
    });
    const sheet = mapPaddingForPlacement(false, 'md', viewport);

    assert.deepEqual(
      { ...sheet, bottom: Math.round(sheet.bottom) },
      { top: 0, bottom: 495, left: 0, right: 0 },
      'a bottom sheet: 55% of the screen height'
    );
  });
});
