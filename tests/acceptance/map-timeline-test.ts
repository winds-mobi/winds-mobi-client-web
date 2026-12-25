import { module, test } from 'qunit';
import {
  click,
  currentURL,
  find,
  triggerKeyEvent,
  visit,
  waitUntil,
} from '@ember/test-helpers';
import { setupApplicationTest } from 'winds-mobi-client-web/tests/helpers';
import {
  setupStubbedApi,
  stationsApi,
  type TimelineFixture,
} from 'winds-mobi-client-web/tests/helpers/stub-api';
import { hasWebGL } from 'winds-mobi-client-web/tests/helpers/webgl';
import { stationFixture } from 'winds-mobi-client-web/tests/helpers/station-fixture';
import {
  availableRange,
  dayOf,
  TIMELINE_STEP_MS,
} from 'winds-mobi-client-web/utils/timeline';

// The toggle and the markers need a real MapLibre map: see tests/helpers/webgl.ts.
const webGLAvailable = hasWebGL();

const STATION = stationFixture();
const MAP_URL = `/map?latitude=${STATION.latitude}&longitude=${STATION.longitude}&zoom=13`;

// A reading every step of today's timeline (and the lookback hour before it):
// the direction turns 10° a step, so each step draws a different arrow.
function todaysTimeline(): TimelineFixture {
  const start = dayOf(availableRange(Date.now()).end).start - 60 * 60 * 1000;
  const steps = Math.ceil((Date.now() - start) / TIMELINE_STEP_MS) + 1;

  return {
    start,
    interval: TIMELINE_STEP_MS,
    stations: {
      [STATION.id]: Array.from({ length: steps }, (_, index) => [
        (index * 10) % 360,
        12,
        20,
      ]),
    },
  };
}

// The rotation the station's arrow is drawn at (see utils/arrow-style.ts).
function arrowRotation(): string | undefined {
  const transform = find(
    `[data-station-id="${STATION.id}"] svg g`
  )?.getAttribute('transform');
  return /rotate\((-?[\d.]+)/.exec(transform ?? '')?.[1];
}

function directionAt(timeline: TimelineFixture, at: number): string {
  const index = Math.round((at - timeline.start) / TIMELINE_STEP_MS);
  const direction = timeline.stations[STATION.id]![index]![0];
  // The arrow points where the wind goes: drawn turned by 180°.
  return String(direction + 180);
}

module('Acceptance | map timeline', function (hooks) {
  setupApplicationTest(hooks);
  const api = setupStubbedApi(hooks);
  let timeline: TimelineFixture;

  hooks.beforeEach(function () {
    timeline = todaysTimeline();
    api.respond = stationsApi({ stations: [STATION], timeline });
  });

  test.if(
    'the toggle sits with the map controls, closed at first',
    webGLAvailable,
    async function (assert) {
      await visit(MAP_URL);

      assert.dom('[data-test-map-timeline-toggle]').exists();
      assert
        .dom('[data-test-map-timeline-toggle]')
        .hasAttribute('aria-pressed', 'false');
      assert.dom('[data-test-map-timeline]').doesNotExist();
      assert.false(
        api.calls.some((url) => url.includes('/stations/historic/')),
        'and loads no history until opened'
      );
    }
  );

  test.if(
    'it replays the stations on the map, step by step, and goes back to live data',
    webGLAvailable,
    async function (assert) {
      await visit(MAP_URL);
      await waitUntil(() => find(`[data-station-id="${STATION.id}"]`));
      const live = arrowRotation();

      await click('[data-test-map-timeline-toggle]');

      assert.dom('[data-test-map-timeline]').exists();
      assert
        .dom('[data-test-map-timeline-toggle]')
        .hasAttribute('aria-pressed', 'true');

      // Today, for the stations on the map, with the hour before it.
      const request = api.calls.find((url) =>
        url.includes('/stations/historic/')
      );
      assert.ok(request, 'it loads the day shown');
      const params = new URL(request!).searchParams;
      const day = dayOf(Date.now());
      assert.deepEqual(params.getAll('ids'), [STATION.id]);
      assert.strictEqual(params.get('before'), String(day.end / 1000));
      assert.strictEqual(params.get('interval'), '600');

      const at = availableRange(Date.now()).end;
      await waitUntil(() => arrowRotation() === directionAt(timeline, at));
      assert.strictEqual(arrowRotation(), directionAt(timeline, at), 'now');

      await triggerKeyEvent('[data-test-map-timeline]', 'keydown', 'ArrowLeft');
      assert.strictEqual(
        arrowRotation(),
        directionAt(timeline, at - TIMELINE_STEP_MS),
        '10 minutes earlier'
      );

      await triggerKeyEvent('[data-test-map-timeline]', 'keydown', 'Escape');
      assert.dom('[data-test-map-timeline]').doesNotExist();
      assert.strictEqual(arrowRotation(), live, 'back to the live reading');
    }
  );

  test.if(
    'while it is open, clicking a station opens no panel',
    webGLAvailable,
    async function (assert) {
      await visit(MAP_URL);
      await waitUntil(() => find(`[data-station-id="${STATION.id}"]`));
      await click('[data-test-map-timeline-toggle]');
      await waitUntil(() => arrowRotation() !== undefined);

      await click(`[data-station-id="${STATION.id}"]`);

      assert.dom('[data-test-station-panel]').doesNotExist();
      assert.strictEqual(
        new URL(currentURL(), 'https://winds.mobi').pathname,
        '/map'
      );
    }
  );

  test.if(
    'opening it closes the station panel',
    webGLAvailable,
    async function (assert) {
      await visit(
        `/map/${STATION.id}?latitude=${STATION.latitude}&longitude=${STATION.longitude}&zoom=13`
      );
      assert.dom('[data-test-station-panel]').exists();

      await click('[data-test-map-timeline-toggle]');

      assert.strictEqual(
        new URL(currentURL(), 'https://winds.mobi').pathname,
        '/map'
      );
      assert.dom('[data-test-station-panel]').doesNotExist();
      assert.dom('[data-test-map-timeline]').exists();
    }
  );
});
