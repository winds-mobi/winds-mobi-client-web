import { module, test } from 'qunit';
import {
  ARROW_STYLES,
  DEFAULT_ARROW_STYLE,
  barbFeathers,
  isArrowStyle,
  stationDrawing,
} from 'winds-mobi-client-web/utils/arrow-style';

const draw = (
  style: (typeof ARROW_STYLES)[number],
  overrides: { isPeak?: boolean; speed?: number; gustsColour?: string } = {}
) =>
  stationDrawing({
    style,
    isPeak: overrides.isPeak ?? false,
    speed: overrides.speed ?? 20,
    colour: 'green',
    gustsColour: overrides.gustsColour,
  });

module('Unit | Utility | arrow-style', function () {
  test('Modern, today’s arrow, is the default', function (assert) {
    assert.strictEqual(DEFAULT_ARROW_STYLE, 'modern');
    assert.true(isArrowStyle('classic'));
    assert.false(isArrowStyle('slim'));
    assert.false(isArrowStyle(undefined));
  });

  test('every style shows the gusts colour only when it is highlighted', function (assert) {
    for (const style of ARROW_STYLES) {
      const fills = (gustsColour?: string) =>
        draw(style, { gustsColour }).layers.map((layer) => layer.fill);

      assert.true(fills('red').includes('red'), `${style}: gusts shown`);
      assert.false(fills(undefined).includes('red'), `${style}: no gusts`);
    }
  });

  test('every style draws mountain stations differently', function (assert) {
    for (const style of ARROW_STYLES) {
      assert.notDeepEqual(
        draw(style, { isPeak: true }).layers,
        draw(style).layers,
        style
      );
    }
  });

  test('wind barbs count feathers in knots, rounded to 5', function (assert) {
    assert.deepEqual(barbFeathers(0), { pennants: 0, barbs: 0, half: false });
    assert.deepEqual(barbFeathers(9), { pennants: 0, barbs: 0, half: true });
    assert.deepEqual(barbFeathers(19), { pennants: 0, barbs: 1, half: false });
    assert.deepEqual(barbFeathers(28), { pennants: 0, barbs: 1, half: true });
    assert.deepEqual(barbFeathers(102), { pennants: 1, barbs: 0, half: true });
    assert.deepEqual(barbFeathers(Number.NaN), {
      pennants: 0,
      barbs: 0,
      half: false,
    });
  });

  test('wind barbs draw a staff even with no wind', function (assert) {
    const staffOnly = draw('barbs', { speed: 0 }).layers;
    const withFeathers = draw('barbs', { speed: 40 }).layers;

    assert.true(staffOnly.some((layer) => layer.fill === 'none'));
    assert.true(
      withFeathers[0]!.d.length > staffOnly[0]!.d.length,
      'feathers add to the staff'
    );
  });
});
