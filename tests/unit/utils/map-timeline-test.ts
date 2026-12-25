import { module, test } from 'qunit';
import { MapTimeline } from 'winds-mobi-client-web/utils/map-timeline';
import { TIMELINE_STEP_MS } from 'winds-mobi-client-web/utils/timeline';

const STEP = TIMELINE_STEP_MS;

// Local times, so the tests hold in any time zone.
function local(day: number, hours = 0, minutes = 0) {
  return new Date(2026, 5, day, hours, minutes).getTime();
}

// Opened on 15 June 2026 at 14:03: the latest step is 14:00.
function opened() {
  const timeline = new MapTimeline();
  timeline.open(local(15, 14, 3));
  return timeline;
}

module('Unit | Utility | map-timeline', function () {
  test('is closed until opened', function (assert) {
    assert.false(new MapTimeline().isOpen);
  });

  test('opens at the latest step, on its day', function (assert) {
    const timeline = opened();

    assert.true(timeline.isOpen);
    assert.strictEqual(timeline.at, local(15, 14));
    assert.deepEqual(timeline.day, { start: local(15), end: local(16) });
  });

  test('closes', function (assert) {
    const timeline = opened();
    timeline.close();

    assert.false(timeline.isOpen);
  });

  module('move', function () {
    test('goes to the nearest whole step', function (assert) {
      const timeline = opened();
      timeline.move(local(15, 9, 4));
      assert.strictEqual(timeline.at, local(15, 9));

      timeline.move(local(15, 9, 6));
      assert.strictEqual(timeline.at, local(15, 9, 10));
    });

    test('stays within the day shown and before now', function (assert) {
      const timeline = opened();

      timeline.move(local(14, 22));
      assert.strictEqual(timeline.at, local(15), 'not into the day before');

      timeline.move(local(15, 18));
      assert.strictEqual(timeline.at, local(15, 14), 'not past now');
    });

    test('does nothing while closed', function (assert) {
      const timeline = new MapTimeline();
      timeline.move(local(15, 9));

      assert.strictEqual(timeline.at, 0);
    });
  });

  module('changeDay', function () {
    test('shows the day before at the same time of day', function (assert) {
      const timeline = opened();
      timeline.move(local(15, 9, 30));
      timeline.changeDay(-1);

      assert.deepEqual(timeline.day, { start: local(14), end: local(15) });
      assert.strictEqual(timeline.at, local(14, 9, 30));
    });

    test('keeps the time within what has data', function (assert) {
      const timeline = opened();
      timeline.changeDay(-1);
      timeline.move(local(14, 20));
      timeline.changeDay(1);

      assert.strictEqual(timeline.at, local(15, 14), 'today stops at now');
    });

    test('never goes to a day without data', function (assert) {
      const timeline = opened();

      timeline.changeDay(1);
      assert.deepEqual(timeline.day.start, local(15), 'not tomorrow');

      timeline.changeDay(-8);
      assert.deepEqual(timeline.day.start, local(15), 'not before the 7 days');
    });

    test('reaches the oldest day, from where its data starts', function (assert) {
      const timeline = opened();

      timeline.changeDay(-7);

      assert.deepEqual(timeline.day.start, local(8));
      assert.true(timeline.at >= timeline.available!.start);
      assert.strictEqual(timeline.at % STEP, 0);
    });
  });
});
