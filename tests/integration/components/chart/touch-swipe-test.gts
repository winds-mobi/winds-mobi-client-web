import { module, test } from 'qunit';
import {
  find,
  render,
  settled,
  type RenderingTestContext,
} from '@ember/test-helpers';
import { Type } from '@warp-drive/core/types/symbols';
import { setupRenderingTest } from 'winds-mobi-client-web/tests/helpers';
import type { History } from 'winds-mobi-client-web/services/store';
import StationWindPresenter from 'winds-mobi-client-web/components/station/wind/presenter';

interface Ctx extends RenderingTestContext {
  history: History[];
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function fiveDaysOfHistory(endTime: number): History[] {
  const history: Ctx['history'] = [];
  for (let t = endTime - 5 * DAY; t <= endTime; t += HOUR) {
    history.push({
      id: `holfuy-1829:${t}`,
      direction: 180,
      speed: 10,
      gusts: 12,
      temperature: 10,
      humidity: 50,
      rain: 0,
      timestamp: t,
      [Type]: 'history',
    });
  }
  return history;
}

// Issue #209: on a touch screen, sliding one finger sideways across the plot
// scrolls the wind/air charts back and forth in time, the same as dragging
// the scrollbar.
module('Integration | Chart | touch swipe', function (hooks) {
  setupRenderingTest(hooks);

  test('a one-finger horizontal swipe pans the visible time range', async function (this: Ctx, assert) {
    const history = fiveDaysOfHistory(Date.now());

    await render(
      <template>
        <div class="w-96">
          <StationWindPresenter @history={{history}} @stationId="holfuy-1829" />
        </div>
      </template>
    );

    const Highcharts = (await import('highcharts')).default;
    const chart = Highcharts.charts.findLast(
      (c) => c && c.series.some((s) => s.name === 'Wind')
    );
    const xAxis = chart?.xAxis[0];
    const before = xAxis?.getExtremes();

    const container = find('.highcharts-container');
    const plot = container?.getBoundingClientRect();
    assert.ok(chart && xAxis && before && container && plot, 'chart rendered');
    if (!chart || !xAxis || !before || !container || !plot) return;

    // The test container is rendered scaled down, so chart coordinates map
    // onto the screen through the container's on-screen size.
    const scale = plot.width / chart.chartWidth;
    const screenX = (fraction: number) =>
      plot.left + (chart.plotLeft + chart.plotWidth * fraction) * scale;
    const y = plot.top + (chart.plotTop + chart.plotHeight / 2) * scale;
    const touchAt = (x: number) =>
      new Touch({
        identifier: 1,
        target: container,
        clientX: x,
        clientY: y,
        pageX: x,
        pageY: y,
      });
    const startX = screenX(0.25);
    const endX = screenX(0.75);

    // Built as real `TouchEvent`s rather than through `triggerEvent`, which
    // passes `touches` as plain arrays -- Highcharts reads them as real
    // `TouchList`s.
    const touch = async (
      target: EventTarget,
      type: string,
      x: number,
      active: boolean
    ) => {
      const t = touchAt(x);
      target.dispatchEvent(
        new TouchEvent(type, {
          bubbles: true,
          cancelable: true,
          touches: active ? [t] : [],
          targetTouches: active ? [t] : [],
          changedTouches: [t],
        })
      );
      await settled();
    };

    await touch(container, 'touchstart', startX, true);
    for (const x of [startX + 20, (startX + endX) / 2, endX]) {
      await touch(container, 'touchmove', x, true);
    }
    await touch(document, 'touchend', endX, false);

    const after = xAxis.getExtremes();
    assert.ok(
      after.min < before.min && after.max < before.max,
      `swiping right moves the window back in time (min ${before.min} → ${after.min})`
    );
  });
});
