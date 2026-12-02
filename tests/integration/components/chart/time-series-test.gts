import { module, test } from 'qunit';
import { find, render, type RenderingTestContext } from '@ember/test-helpers';
import { setupRenderingTest } from 'winds-mobi-client-web/tests/helpers';
import type { TimeSeriesPoint } from 'winds-mobi-client-web/utils/chart-series';
import ChartTimeSeries from 'winds-mobi-client-web/components/chart/time-series';

interface TimeSeriesTestContext extends RenderingTestContext {
  chartData: { name: string; data: TimeSeriesPoint[] }[];
}

// This is the shared chart shell every station history chart (wind, air)
// renders through. Drawing/configuring is Highcharts' responsibility, not
// ours, so these tests only check that the component accepts @chartData and
// renders without error.
module('Integration | Component | chart/time-series', function (hooks) {
  setupRenderingTest(hooks);

  test('it renders with series data', async function (this: TimeSeriesTestContext, assert) {
    const now = Date.now();

    const chartData: TimeSeriesTestContext['chartData'] = [
      {
        name: 'Wind',
        data: [
          [now - 30 * 60 * 1000, 10],
          [now - 5 * 60 * 1000, 16],
        ],
      },
    ];

    await render(
      <template>
        <ChartTimeSeries @chartData={{chartData}} @stationId="holfuy-1829" />
      </template>
    );

    assert.dom('.highcharts-container').exists();
  });

  test('it renders with no series data', async function (this: TimeSeriesTestContext, assert) {
    const chartData: TimeSeriesTestContext['chartData'] = [];

    await render(
      <template>
        <ChartTimeSeries @chartData={{chartData}} @stationId="holfuy-1829" />
      </template>
    );

    assert.dom('.highcharts-container').exists();
  });

  // Highcharts 13 auto-follows the OS/browser's prefers-color-scheme by
  // default (`palette.colorScheme` defaults to `'light dark'`), which would
  // otherwise silently switch this chart to a dark palette on a device set
  // to dark mode. `defaultChartOptions` pins `palette.colorScheme` to
  // `'light'`, which Highcharts reflects as an inline `color-scheme: light`
  // style on its own wrapper (`.highcharts-container`) -- reading that
  // confirms our option actually reached and took effect on the real chart,
  // not just that we passed it.
  // The chart takes its light or dark palette from the page (the Appearance
  // setting's Frontile theme class), not only from the device preference.
  test('it follows the colour scheme of the page around it', async function (this: TimeSeriesTestContext, assert) {
    const chartData: TimeSeriesTestContext['chartData'] = [
      { name: 'Wind', data: [[Date.now(), 10]] },
    ];

    await render(
      <template>
        <div class="dark">
          <ChartTimeSeries @chartData={{chartData}} @stationId="holfuy-1829" />
        </div>
      </template>
    );

    assert.strictEqual(
      getComputedStyle(find('.highcharts-container')!).colorScheme,
      'dark'
    );
  });
});
