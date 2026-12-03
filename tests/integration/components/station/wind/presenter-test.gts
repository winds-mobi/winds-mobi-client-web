import { module, test } from 'qunit';
import { render, type RenderingTestContext } from '@ember/test-helpers';
import type { Point } from 'highcharts';
import { Type } from '@warp-drive/core/types/symbols';
import { setupRenderingTest } from 'winds-mobi-client-web/tests/helpers';
import azimuthToCardinal from 'winds-mobi-client-web/helpers/azimuth-to-cardinal';
import windToColour from 'winds-mobi-client-web/helpers/wind-to-colour';
import { KM_H_PER_M_S } from 'winds-mobi-client-web/utils/highcharts-options';
import { BARB_SPACING_PX } from 'winds-mobi-client-web/utils/chart-series';
import type { History } from 'winds-mobi-client-web/services/store';
import StationWindPresenter from 'winds-mobi-client-web/components/station/wind/presenter';

interface WindPresenterTestContext extends RenderingTestContext {
  history: History[];
}

// Wind direction is a setting, off by default (app/services/settings.ts) --
// tests that exercise the Direction series turn it on explicitly.
function enableWindDirection(context: RenderingTestContext) {
  context.owner.lookup('service:settings').windDirectionHistoryEnabled = true;
}

// Highcharts' base `Point` type doesn't declare `direction`/`value` -- both
// are specific to the `windbarb` series type, not exposed in the base
// package's types.
interface WindbarbPointLike extends Point {
  direction: number;
  value: number;
}

// The wind/gusts series data itself is built by seriesFor (unit tested in
// tests/unit/utils/chart-series-test.ts). Drawing it is Highcharts'
// responsibility, not ours, so these tests only check that the component
// accepts `@history` and renders without error.
module('Integration | Component | station/wind/presenter', function (hooks) {
  setupRenderingTest(hooks);

  test('it renders the chart for recent history', async function (this: WindPresenterTestContext, assert) {
    const now = Date.now();

    const history: WindPresenterTestContext['history'] = [
      {
        id: 'history-1',
        direction: 180,
        speed: 10,
        gusts: 14,
        temperature: 6,
        humidity: 60,
        rain: 0,
        timestamp: now - 30 * 60 * 1000,
        [Type]: 'history',
      },
      {
        id: 'history-2',
        direction: 225,
        speed: 16,
        gusts: 22,
        temperature: 7,
        humidity: 58,
        rain: 0,
        timestamp: now - 5 * 60 * 1000,
        [Type]: 'history',
      },
    ];

    await render(
      <template>
        <StationWindPresenter @history={{history}} @stationId="holfuy-1829" />
      </template>
    );

    assert.dom('.highcharts-container').exists();
  });

  test('it renders the chart when there is no history', async function (this: WindPresenterTestContext, assert) {
    const history: WindPresenterTestContext['history'] = [];

    await render(
      <template>
        <StationWindPresenter @history={{history}} @stationId="holfuy-1829" />
      </template>
    );

    assert.dom('.highcharts-container').exists();
  });

  // Unlike the render-without-error checks above, this reads real Highcharts
  // state to confirm *our* data-flow contract: that a Direction series
  // reaches the chart with one windbarb point per history row, each with
  // the reading's own direction. See CLAUDE.md's Testing section on why
  // this is testing us, not Highcharts.
  test('it does not include a Direction series while the setting is off (the default)', async function (this: WindPresenterTestContext, assert) {
    const history: WindPresenterTestContext['history'] = [
      {
        id: 'history-1',
        direction: 180,
        speed: 10,
        gusts: 14,
        temperature: 6,
        humidity: 60,
        rain: 0,
        timestamp: Date.now(),
        [Type]: 'history',
      },
    ];

    await render(
      <template>
        <StationWindPresenter @history={{history}} @stationId="holfuy-1829" />
      </template>
    );

    const Highcharts = (await import('highcharts')).default;
    const chart = Highcharts.charts.findLast((c) =>
      c?.series.some((s) => s.name === 'Wind')
    );

    assert.false(
      chart?.series.some((s) => s.name === 'Direction'),
      'no Direction series, and no windbarb module was loaded, for a default render'
    );
  });

  test('it feeds a windbarb point per reading to a Direction series', async function (this: WindPresenterTestContext, assert) {
    enableWindDirection(this);

    const now = Date.now();

    const history: WindPresenterTestContext['history'] = [
      {
        id: 'history-1',
        direction: 180,
        speed: 10,
        gusts: 14,
        temperature: 6,
        humidity: 60,
        rain: 0,
        timestamp: now - 30 * 60 * 1000,
        [Type]: 'history',
      },
      {
        id: 'history-2',
        direction: 225,
        speed: 16,
        gusts: 22,
        temperature: 7,
        humidity: 58,
        rain: 0,
        timestamp: now - 5 * 60 * 1000,
        [Type]: 'history',
      },
    ];

    await render(
      <template>
        <StationWindPresenter @history={{history}} @stationId="holfuy-1829" />
      </template>
    );

    const Highcharts = (await import('highcharts')).default;
    const chart = Highcharts.charts.findLast((c) =>
      c?.series.some((s) => s.name === 'Direction')
    );
    const series = chart?.series.find((s) => s.name === 'Direction');

    assert.deepEqual(
      (series?.data as WindbarbPointLike[] | undefined)?.map(
        (p) => p.direction
      ),
      [180, 225]
    );
  });

  // A day of readings a minute apart, dense enough that at the default 6h
  // zoom on a narrow chart the lines group and the barbs thin out.
  function denseHistory(): History[] {
    const now = Math.floor(Date.now() / (60 * 1000)) * 60 * 1000;

    return Array.from({ length: 1440 }, (_, i) => ({
      id: `history-${i}`,
      direction: (i * 37) % 360,
      speed: 10 + (i % 7),
      gusts: 15 + (i % 11),
      temperature: 6,
      humidity: 60,
      rain: 0,
      // Oldest first, as app/handlers/history.ts delivers them.
      timestamp: now - (1440 - i) * 60 * 1000,
      [Type]: 'history' as const,
    }));
  }

  async function renderNarrowChart(history: History[]) {
    await render(
      <template>
        <div class="w-64"><StationWindPresenter
            @history={{history}}
            @stationId="holfuy-1829"
          /></div>
      </template>
    );

    const Highcharts = (await import('highcharts')).default;
    const chart = Highcharts.charts.findLast((c) =>
      c?.series.some((s) => s.name === 'Wind')
    )!;

    return (name: string) => chart.series.find((s) => s.name === name);
  }

  function groupingOf(series: unknown) {
    return (series as { currentDataGrouping?: { totalRange: number } })
      .currentDataGrouping?.totalRange;
  }

  test('the Direction barbs leave the Wind and Gusts grouping as it is without them', async function (this: WindPresenterTestContext, assert) {
    const history = denseHistory();
    const without = await renderNarrowChart(history);
    const withoutBarbs = [
      groupingOf(without('Wind')),
      groupingOf(without('Gusts')),
    ];

    enableWindDirection(this);
    const withBarbs = await renderNarrowChart(history);

    assert.ok(withBarbs('Direction'), 'the barbs are on');
    assert.ok(withoutBarbs[0], 'the lines group at this zoom');
    assert.deepEqual(
      [groupingOf(withBarbs('Wind')), groupingOf(withBarbs('Gusts'))],
      withoutBarbs
    );
  });

  test('the Direction barbs thin out to real readings, about BARB_SPACING_PX apart', async function (this: WindPresenterTestContext, assert) {
    enableWindDirection(this);

    const history = denseHistory();
    const series = await renderNarrowChart(history);
    const direction = series('Direction')!;
    const axis = direction.xAxis;
    const visible = (direction.points as WindbarbPointLike[]).filter(
      (point) => point.x >= axis.min! && point.x <= axis.max!
    );
    const readingsInView = history.filter(
      (reading) =>
        reading.timestamp >= axis.min! && reading.timestamp <= axis.max!
    );

    assert.true(
      visible.length > 1 && visible.length < readingsInView.length,
      `the barbs thin out (${visible.length} of ${readingsInView.length} readings in view)`
    );
    assert.true(
      visible.length <= axis.len / (BARB_SPACING_PX / 1.6) + 1,
      `${visible.length} barbs across ${axis.len}px are about ${BARB_SPACING_PX}px apart`
    );

    for (const point of visible) {
      const reading = history.find(
        (candidate) => candidate.timestamp === point.x
      );

      assert.deepEqual(
        reading && { value: point.value, direction: point.direction },
        reading && {
          value: reading.gusts / KM_H_PER_M_S,
          direction: reading.direction,
        },
        `the barb at ${point.x} is a reading, at its own time`
      );
    }
  });

  test('a Direction barb colours and labels itself from its own reading', async function (this: WindPresenterTestContext, assert) {
    enableWindDirection(this);

    const series = await renderNarrowChart(denseHistory());
    const direction = series('Direction')!;
    const point = direction.points.at(-1) as WindbarbPointLike;
    const tooltip = (
      direction as unknown as {
        tooltipOptions: { pointFormatter: (this: unknown) => string };
      }
    ).tooltipOptions.pointFormatter.call(point);

    assert.strictEqual(
      point.color,
      windToColour(point.value * KM_H_PER_M_S),
      "the barb's colour matches its gust"
    );
    assert.true(
      tooltip.includes(azimuthToCardinal(point.direction)!) &&
        tooltip.includes(`${point.direction}°`),
      `tooltip "${tooltip}" shows the reading's direction`
    );
  });
});
