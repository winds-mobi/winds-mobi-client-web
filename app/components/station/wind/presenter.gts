import Component from '@glimmer/component';
import { service } from '@ember/service';
import { cached, tracked } from '@glimmer/tracking';
import type { IntlService } from 'ember-intl';
import TimeSeries, {
  type TimeSeriesSeries,
} from 'winds-mobi-client-web/components/chart/time-series';
import azimuthToCardinal from 'winds-mobi-client-web/helpers/azimuth-to-cardinal';
import { windColourZones } from 'winds-mobi-client-web/helpers/wind-to-colour';
import type { History } from 'winds-mobi-client-web/services/store.js';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import {
  defaultYAxis,
  seriesFor,
  windbarbSeriesFor,
  KM_H_PER_M_S,
} from 'winds-mobi-client-web/utils/highcharts-options';
import {
  barbSlotFor,
  firstPerSlot,
} from 'winds-mobi-client-web/utils/chart-series';

// Axes are matched by id when the chart updates, so turning the wind
// direction setting on or off adds or removes the Direction axis itself rather
// than reshaping whichever axis sits at the same index (issue #250).
const WIND_AXIS_ID = 'wind';
const DIRECTION_AXIS_ID = 'direction';

// What the chart's `render` event reads its zoom from.
interface RenderedChart {
  xAxis: { min?: number | null; max?: number | null; len: number }[];
}

export interface StationWindContentSignature {
  Args: {
    history: History[];
    stationId: string;
  };
  Blocks: {
    default: [];
  };
  Element: null;
}

export default class StationWindContent extends Component<StationWindContentSignature> {
  @service declare intl: IntlService;
  @service declare settings: SettingsService;

  zones = windColourZones();

  // How wide a slot of time gets one direction barb, from the chart's
  // current zoom (see `reportZoom`). Unset until the chart first renders,
  // which draws a barb for every reading.
  @tracked barbSlot?: number;

  // Highcharts' `render` event, after every draw: pans, zooms, resizes and
  // data updates alike. Only a different slot size is written back.
  reportZoom = (chart: RenderedChart) => {
    const axis = chart.xAxis[0];

    if (!axis || axis.min == null || axis.max == null || !axis.len) {
      return;
    }

    const slot = barbSlotFor((axis.max - axis.min) / axis.len);

    if (slot !== this.barbSlot) {
      this.barbSlot = slot;
    }
  };

  // The Direction windbarb series, its dedicated axis, and the extra
  // Highcharts module it needs are all skipped entirely while this setting is
  // off, not just hidden -- a visitor who hasn't turned it on pays no extra
  // computation, network, or axis bookkeeping for it.
  get windDirectionEnabled() {
    return this.settings.windDirectionHistoryEnabled;
  }

  // Same zones as Wind/Gusts (this.zones), converted to windbarb's own
  // m/s `value` unit. @cached for the same reason as chartData below --
  // without it, Glimmer's render pipeline would see a new array on every
  // autotracked read and re-run the chart-update modifier mid-render (see
  // wind-direction/graph.gts's identical comment on this).
  @cached
  get windbarbZones() {
    return this.zones.map((zone) => ({
      ...zone,
      value: zone.value === undefined ? undefined : zone.value / KM_H_PER_M_S,
    }));
  }

  @cached
  get chartData() {
    const speed = seriesFor(this.args.history, 'speed');
    const gusts = seriesFor(this.args.history, 'gusts');
    const windDirectionEnabled = this.windDirectionEnabled;

    const series: TimeSeriesSeries[] = [
      {
        name: 'Wind',
        data: speed,
        fillOpacity: 0.16,
        tooltip: {
          valueSuffix: 'km/h',
        },
        type: 'area',
        yAxis: WIND_AXIS_ID,
        zoneAxis: 'y',
        zones: this.zones,
      },
      {
        name: 'Gusts',
        data: gusts,
        dashStyle: 'ShortDash',
        dataGrouping: {
          approximation: 'high',
        },
        lineWidth: 2.5,
        tooltip: {
          valueSuffix: 'km/h',
        },
        yAxis: WIND_AXIS_ID,
        zoneAxis: 'y',
        zones: this.zones,
      },
    ];

    if (windDirectionEnabled) {
      const readings = windbarbSeriesFor(this.args.history);
      const direction = this.barbSlot
        ? firstPerSlot(readings, this.barbSlot)
        : readings;
      const intl = this.intl;

      series.push({
        name: 'Direction',
        data: direction,
        type: 'windbarb',
        yAxis: DIRECTION_AXIS_ID,
        // Positive, not windbarb's own default (-20): the Direction axis below is
        // pinned to the very top of the chart, so windbarb's usual "anchor
        // to the axis's bottom edge, then nudge up by 20px" default would
        // push the arrows up into (or past) the chart's own top margin.
        // Nudging down instead keeps them just inside the visible area,
        // with a bit of breathing room above them.
        yOffset: 18,
        // Thinned out by `barbSlot` instead of Highcharts' data grouping,
        // which can only average barbs and would coarsen the Wind/Gusts lines
        // with them: an axis groups every series by the widest
        // `groupPixelWidth` any of them sets, grouping enabled or not, and
        // windbarb's own default is 30px. 0 leaves the lines' width as is.
        dataGrouping: {
          enabled: false,
          groupPixelWidth: 0,
        },
        // `zoneAxis: 'value'`: a windbarb point has a `value` and a
        // `direction`, no `y`, and zones match on `point[zoneAxis]`.
        zoneAxis: 'value',
        zones: this.windbarbZones,
        tooltip: {
          pointFormatter(this: {
            direction: number;
            series: { name: string };
          }) {
            return `${this.series.name}: ${azimuthToCardinal(
              this.direction
            )} ${intl.t('format.azimuth', { azimuth: this.direction })}<br/>`;
          },
        },
      });
    }

    return series;
  }

  @cached
  get chartOptions() {
    if (!this.windDirectionEnabled) {
      return {
        yAxis: defaultYAxis({
          id: WIND_AXIS_ID,
          labels: { format: '{value:.0f} km/h' },
        }),
      };
    }

    const reportZoom = this.reportZoom;

    return {
      chart: {
        events: {
          render(this: RenderedChart) {
            reportZoom(this);
          },
        },
      },
      // Two axes, not one, but only one takes up real space: the Direction
      // series needs its own axis (DIRECTION_AXIS_ID) so its m/s-ish `value` field
      // never feeds into the Wind/Gusts axis's km/h auto-scaling, but
      // giving it `height: '0%'` means it contributes no reserved band of
      // its own -- the Wind/Gusts axis (WIND_AXIS_ID, what `defaultYAxis`
      // already returns, spanning the full height) draws underneath, so
      // the arrows overlay the top of that graph rather than sitting in a
      // separate strip above it. windbarb doesn't plot a real value
      // against the Direction axis either way (see buildWindbarbData's comment on
      // `value` driving the barb's shape, not a y-position) -- it only
      // anchors to the axis's own pixel position, which `top: '0%'` pins
      // to the chart's top edge.
      yAxis: [
        {
          id: DIRECTION_AXIS_ID,
          top: '0%',
          height: '0%',
          gridLineWidth: 0,
          title: { text: null },
          labels: { enabled: false },
        },
        defaultYAxis({
          id: WIND_AXIS_ID,
          labels: { format: '{value:.0f} km/h' },
        }),
      ],
    };
  }

  <template>
    <TimeSeries
      @stationId={{@stationId}}
      @chartOptions={{this.chartOptions}}
      @chartData={{this.chartData}}
      @needsWindbarb={{this.windDirectionEnabled}}
    />
  </template>
}
