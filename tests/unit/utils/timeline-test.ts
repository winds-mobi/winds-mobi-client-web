import { module, test } from 'qunit';
import {
  availableRange,
  clampToRange,
  dayOf,
  dayRequest,
  fractionOf,
  reachablePart,
  readingAt,
  shiftDays,
  TIMELINE_STEP_MS,
  type TimelineSeries,
} from 'winds-mobi-client-web/utils/timeline';

const STEP = TIMELINE_STEP_MS;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Local times, so the tests hold in any time zone.
function local(
  year: number,
  month: number,
  day: number,
  hours = 0,
  minutes = 0
) {
  return new Date(year, month - 1, day, hours, minutes).getTime();
}

function series(overrides: Partial<TimelineSeries> = {}): TimelineSeries {
  return {
    start: 1_000 * STEP,
    interval: STEP,
    directions: [10, null, 30, 40],
    speeds: [1, 2, null, 4],
    gusts: [5, 6, 7, null],
    ...overrides,
  };
}

module('Unit | Utility | timeline', function () {
  module('availableRange', function () {
    test('ends at the last whole step before now', function (assert) {
      const now = 2_000 * STEP + 123_456;
      assert.strictEqual(availableRange(now).end, 2_000 * STEP);
    });

    test('starts on a whole step, 7 days back, leaving the lookback hour', function (assert) {
      const now = 2_000 * STEP + 123_456;
      const { start } = availableRange(now);

      assert.strictEqual(start % STEP, 0);
      assert.true(start >= now - 7 * DAY + HOUR);
      assert.true(start - STEP < now - 7 * DAY + HOUR);
    });
  });

  module('dayOf', function () {
    test('is the local calendar day, midnight to midnight', function (assert) {
      assert.deepEqual(dayOf(local(2026, 6, 15, 13, 37)), {
        start: local(2026, 6, 15),
        end: local(2026, 6, 16),
      });
    });

    test('holds its own start, not its end', function (assert) {
      assert.strictEqual(dayOf(local(2026, 6, 15)).start, local(2026, 6, 15));
      assert.strictEqual(dayOf(local(2026, 6, 16)).start, local(2026, 6, 16));
    });

    test('follows the calendar on daylight-saving days', function (assert) {
      // 23 or 25 hours where the clocks change, 24 elsewhere: always from one
      // local midnight to the next.
      for (const [month, day] of [
        [3, 29],
        [10, 25],
      ] as const) {
        const { start, end } = dayOf(local(2026, month, day, 12));

        assert.strictEqual(new Date(start).getHours(), 0);
        assert.strictEqual(new Date(end).getHours(), 0);
        assert.strictEqual(new Date(end).getDate(), day + 1);
        assert.true([23, 24, 25].includes((end - start) / HOUR));
      }
    });
  });

  test('shiftDays keeps the time of day', function (assert) {
    assert.strictEqual(
      shiftDays(local(2026, 6, 15, 13, 40), -2),
      local(2026, 6, 13, 13, 40)
    );
    assert.strictEqual(
      shiftDays(local(2026, 6, 30, 9), 1),
      local(2026, 7, 1, 9)
    );
  });

  test('reachablePart is the overlap of the day and what is available', function (assert) {
    const day = { start: 100, end: 200 };

    assert.deepEqual(reachablePart(day, { start: 0, end: 150 }), {
      start: 100,
      end: 150,
    });
    assert.deepEqual(reachablePart(day, { start: 120, end: 500 }), {
      start: 120,
      end: 200,
    });
  });

  test('clampToRange keeps a time within the range', function (assert) {
    const range = { start: 100, end: 200 };

    assert.strictEqual(clampToRange(50, range), 100);
    assert.strictEqual(clampToRange(150, range), 150);
    assert.strictEqual(clampToRange(250, range), 200);
  });

  test('fractionOf places a time along a range', function (assert) {
    const range = { start: 100, end: 200 };

    assert.strictEqual(fractionOf(100, range), 0);
    assert.strictEqual(fractionOf(125, range), 0.25);
    assert.strictEqual(fractionOf(200, range), 1);
  });

  test('dayRequest asks for the day and the hour before it', function (assert) {
    const day = dayOf(local(2026, 6, 15, 12));

    assert.deepEqual(dayRequest(day), {
      beforeMs: day.end,
      durationS: 25 * 60 * 60,
    });
  });

  module('readingAt', function () {
    test('reads the step holding the time', function (assert) {
      assert.deepEqual(readingAt(series(), 1_000 * STEP + 30_000), {
        timestamp: 1_000 * STEP,
        direction: 10,
        speed: 1,
        gusts: 5,
      });
    });

    test('walks back over steps without a direction or speed', function (assert) {
      // Step 2 has no speed, step 1 no direction: step 0 is the latest reading.
      assert.strictEqual(
        readingAt(series(), 1_002 * STEP)?.timestamp,
        1_000 * STEP
      );
    });

    test('takes the speed for missing gusts', function (assert) {
      assert.strictEqual(readingAt(series(), 1_003 * STEP)?.gusts, 4);
    });

    test('keeps the last reading past the end of the series', function (assert) {
      assert.strictEqual(
        readingAt(series(), 2_000 * STEP)?.timestamp,
        1_003 * STEP
      );
    });

    test('has nothing before the series starts, or without readings', function (assert) {
      assert.strictEqual(readingAt(series(), 999 * STEP), undefined);
      assert.strictEqual(
        readingAt(
          series({ directions: [null], speeds: [null], gusts: [null] }),
          1_000 * STEP
        ),
        undefined
      );
      assert.strictEqual(
        readingAt(
          series({ directions: [], speeds: [], gusts: [] }),
          1_000 * STEP
        ),
        undefined
      );
    });
  });
});
