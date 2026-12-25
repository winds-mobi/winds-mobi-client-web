import { module, test } from 'qunit';
import {
  click,
  find,
  findAll,
  render,
  triggerEvent,
  triggerKeyEvent,
} from '@ember/test-helpers';
import { setupRenderingTest } from 'winds-mobi-client-web/tests/helpers';
import MapTimelineBar from 'winds-mobi-client-web/components/map/timeline-bar';
import {
  availableRange,
  dayOf,
  TIMELINE_STEP_MS,
} from 'winds-mobi-client-web/utils/timeline';

// Local times, so the tests hold in any time zone. "Now" is 15 June 2026 at
// 14:03: the timeline reaches 14:00 that day, and back to 8 June.
function local(day: number, hours = 0, minutes = 0) {
  return new Date(2026, 5, day, hours, minutes).getTime();
}

const AVAILABLE = availableRange(local(15, 14, 3));
const noop = () => {};

interface Calls {
  change: number[];
  changeDay: number[];
  close: number;
}

async function renderBar(at: number, calls?: Calls) {
  const day = dayOf(at);
  const onChange = (value: number) => calls?.change.push(value);
  const onChangeDay = (days: number) => calls?.changeDay.push(days);
  const onClose = () => calls && calls.close++;

  await render(
    <template>
      <MapTimelineBar
        @at={{at}}
        @available={{AVAILABLE}}
        @day={{day}}
        @isLoading={{false}}
        @onChange={{onChange}}
        @onChangeDay={{onChangeDay}}
        @onClose={{onClose}}
      />
      <input aria-label="Another field" data-test-other-field type="text" />
    </template>
  );
}

function newCalls(): Calls {
  return { change: [], changeDay: [], close: 0 };
}

module('Integration | Component | map/timeline-bar', function (hooks) {
  setupRenderingTest(hooks);

  test('it shows the day and the time shown', async function (assert) {
    await renderBar(local(14, 9, 30));

    assert.dom('[data-test-map-timeline-time]').includesText('09:30');
    assert.dom('[data-test-map-timeline-time]').includesText('14');
    assert.dom('[data-test-map-timeline-time]').doesNotIncludeText('now');
  });

  test('it says when the time shown is now', async function (assert) {
    await renderBar(AVAILABLE.end);

    assert.dom('[data-test-map-timeline-time]').includesText('14:00');
    assert.dom('[data-test-map-timeline-time]').includesText('now');
  });

  test('today: no next day, and a stopper where the data ends', async function (assert) {
    await renderBar(AVAILABLE.end);

    assert.dom('[data-test-map-timeline-next-day]').isDisabled();
    assert.dom('[data-test-map-timeline-previous-day]').isNotDisabled();
    assert.strictEqual(findAll('[data-test-map-timeline-stopper]').length, 1);
  });

  test('a whole day in the middle: both ways open, no stopper', async function (assert) {
    await renderBar(local(12, 12));

    assert.dom('[data-test-map-timeline-next-day]').isNotDisabled();
    assert.dom('[data-test-map-timeline-previous-day]').isNotDisabled();
    assert.strictEqual(findAll('[data-test-map-timeline-stopper]').length, 0);
  });

  test('the oldest day: no previous day', async function (assert) {
    await renderBar(dayOf(AVAILABLE.start).end - TIMELINE_STEP_MS);

    assert.dom('[data-test-map-timeline-previous-day]').isDisabled();
  });

  test('a tick every hour, all 25 of them, from 0 to 24', async function (assert) {
    await renderBar(local(12, 12));

    const ticks = findAll('[data-test-map-timeline-tick]');
    assert.strictEqual(ticks.length, 25);
    assert.strictEqual(ticks[0]?.textContent?.trim(), '0');
    assert.strictEqual(ticks[24]?.textContent?.trim(), '24');
  });

  test('the day buttons and close report back', async function (assert) {
    const calls = newCalls();
    await renderBar(local(12, 12), calls);

    await click('[data-test-map-timeline-previous-day]');
    await click('[data-test-map-timeline-next-day]');
    await click('[data-test-map-timeline-close]');

    assert.deepEqual(calls.changeDay, [-1, 1]);
    assert.strictEqual(calls.close, 1);
  });

  test('the slider reports the time along the day', async function (assert) {
    const calls = newCalls();
    await renderBar(local(12, 12), calls);

    const slider = find('[data-test-map-timeline-slider]') as HTMLInputElement;
    slider.value = '250';
    await triggerEvent(slider, 'input');

    assert.deepEqual(calls.change, [local(12, 6)]);
  });

  test('arrows step by 10 minutes, with Shift by an hour; Escape closes', async function (assert) {
    const calls = newCalls();
    const at = local(12, 12);
    await renderBar(at, calls);

    await triggerKeyEvent('[data-test-map-timeline]', 'keydown', 'ArrowLeft');
    await triggerKeyEvent('[data-test-map-timeline]', 'keydown', 'ArrowRight', {
      shiftKey: true,
    });
    await triggerKeyEvent('[data-test-map-timeline]', 'keydown', 'Escape');

    assert.deepEqual(calls.change, [
      at - TIMELINE_STEP_MS,
      at + 6 * TIMELINE_STEP_MS,
    ]);
    assert.strictEqual(calls.close, 1);
  });

  test('keys typed into a text field are left alone', async function (assert) {
    const calls = newCalls();
    await renderBar(local(12, 12), calls);

    await triggerKeyEvent('[data-test-other-field]', 'keydown', 'ArrowLeft');
    await triggerKeyEvent('[data-test-other-field]', 'keydown', 'Escape');

    assert.deepEqual(calls.change, []);
    assert.strictEqual(calls.close, 0);
  });

  test('keys with a modifier are left alone', async function (assert) {
    const calls = newCalls();
    await renderBar(local(12, 12), calls);

    await triggerKeyEvent('[data-test-map-timeline]', 'keydown', 'ArrowLeft', {
      metaKey: true,
    });

    assert.deepEqual(calls.change, []);
  });

  test('it renders without calls wired up', async function (assert) {
    await render(
      <template>
        <MapTimelineBar
          @at={{AVAILABLE.end}}
          @available={{AVAILABLE}}
          @day={{dayOf AVAILABLE.end}}
          @isLoading={{true}}
          @onChange={{noop}}
          @onChangeDay={{noop}}
          @onClose={{noop}}
        />
      </template>
    );

    assert.dom('[data-test-map-timeline-time]').hasClass('animate-pulse');
  });
});
