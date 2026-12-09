import Component from '@glimmer/component';
import { service } from '@ember/service';
import { htmlSafe } from '@ember/template';
import selectMapMarker from 'winds-mobi-client-web/modifiers/select-map-marker';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import { arrowSizeMultiplier } from 'winds-mobi-client-web/utils/arrow-size';
import {
  ARROW_SCALE,
  BASE_MARKER_SIZE,
  colourForWindReading,
  scaleForReadingAge,
  scaleForZoom,
} from 'winds-mobi-client-web/utils/station-arrow';
import {
  drawingTransform,
  stationDrawing,
} from 'winds-mobi-client-web/utils/arrow-style';
import type { Station } from 'winds-mobi-client-web/services/store';
import type { MarkerReading } from 'winds-mobi-client-web/utils/timeline';

export interface MapStationMarkerSignature {
  Args: {
    isSelected?: boolean;
    // The moment the map shows, when the map timeline replays the past (epoch
    // ms): readings age relative to it. The present when absent.
    now?: number;
    // The reading to draw, when the map timeline replays the past. The
    // station's latest reading when absent.
    reading?: MarkerReading;
    station: Station;
    zoom: number;
  };
  Element: HTMLDivElement;
}

// Purely presentational -- the ring/disc and the arrow inside it. Clicking is
// handled by the MapLibre marker itself (see `map/index.gts`'s `<marker.on
// @event="click" ...>`), not by anything in this component: MapLibre's own
// `Marker` element continuously repositions itself via CSS `transform`
// during every pan/zoom/momentum-settle, and a second, independently
// clickable element layered on top would give mobile browsers a second
// thing that can be moving mid-tap -- a known trigger for a touch's
// synthesized click getting silently dropped (a target that moves between
// touchstart and touchend reads as a scroll/pan, not a tap). The marker's
// own click is reliable and carries the selection instead. This does mean
// no keyboard Enter/Space activation -- MapLibre's marker only wires those
// keys to toggling a popup, not a generic click.
export default class MapStationMarker extends Component<MapStationMarkerSignature> {
  @service declare settings: SettingsService;

  get reading(): MarkerReading {
    return this.args.reading ?? this.args.station.last;
  }

  get markerColor() {
    const { speed, timestamp } = this.reading;
    return colourForWindReading(speed, timestamp, this.args.now);
  }

  get gustsColor() {
    const { gusts, timestamp } = this.reading;
    return colourForWindReading(gusts, timestamp, this.args.now);
  }

  // Fill the hub with the gusts colour only when the preference is on and the
  // gusts fall in a different wind band than the average (different displayed
  // colour) — so the hub adds information instead of repeating the body colour.
  get showGustsHub() {
    return (
      this.settings.showGustsOutline && this.gustsColor !== this.markerColor
    );
  }

  // The marker in the chosen Arrow style (#221): its viewBox and layers, back
  // to front (see utils/arrow-style.ts).
  get drawing() {
    const { station } = this.args;
    return stationDrawing({
      style: this.settings.arrowStyle,
      isPeak: station.isPeak,
      speed: this.reading.speed,
      colour: this.markerColor,
      gustsColour: this.showGustsHub ? this.gustsColor : undefined,
    });
  }

  // ARROW_SCALE is a flat overall-size multiplier (see its comment in
  // station-arrow.ts). On top of that: the visitor's Arrow size setting
  // (#219); a shrink by reading age when that preference is on; and always a
  // step by map zoom so markers don't dwarf the map when zoomed out to see a
  // whole region. All of them multiply together, so an old reading at a low
  // zoom with a small Arrow size shrinks further still.
  // Recomputed each refresh cycle as new readings replace the record, so no
  // timer is needed — the data only changes on refresh anyway; the zoom
  // factor is recomputed whenever the routed zoom (settled after a pan/zoom
  // gesture) changes.
  get markerScale() {
    const ageScale = this.settings.shrinkOldData
      ? scaleForReadingAge(this.reading.timestamp, this.args.now)
      : 1;

    return (
      ARROW_SCALE *
      arrowSizeMultiplier(this.settings.arrowSize) *
      ageScale *
      scaleForZoom(this.args.zoom)
    );
  }

  // The actual rendered box (px) for both the ring and the arrow together —
  // see `sizeStyle` below for why this drives real `width`/`height` rather
  // than a `transform: scale(...)`.
  get markerSizePx() {
    return BASE_MARKER_SIZE * this.markerScale;
  }

  // Rotate to the wind direction about the station's point.
  get markerTransform() {
    return drawingTransform(this.drawing, this.reading.direction);
  }

  // Sets the div's real `width`/`height` (`markerSizePx` above) rather than
  // a `transform: scale(...)`, so the ring (the outer `.maplibregl-marker`
  // element, which shrink-wraps to this div's own layout box) tracks the
  // arrow's size instead of staying a fixed size around a shrunk arrow -- a
  // `transform` only affects an element's own painted/hit-test region, never
  // the layout box an ancestor uses to size itself around it. This also
  // keeps the marker's real clickable area (the outer element, see
  // `STATION_MARKER_OPTIONS` in map/index.gts) matching its current visual size,
  // so neighbouring markers' click areas don't overlap more than their
  // visible arrows do at a shrunk zoom level. The svg fills this box
  // (`h-full w-full`), and MapLibre's own `anchor: 'center'` recentring is
  // percentage-based, so it stays correct as the box resizes.
  get sizeStyle() {
    const size = this.markerSizePx;
    return htmlSafe(`width: ${size}px; height: ${size}px;`);
  }

  // `cursor-pointer` and `rounded-full` live on the MapLibre marker element
  // itself (`STATION_MARKER_OPTIONS` in map/index.gts, a static shape), and the
  // selected-state ring lives there too, toggled by the `selectMapMarker`
  // modifier below (reactive, so it can't be a static `className` -- see the
  // modifier's own comment). Size comes entirely from `sizeStyle` above
  // (real `width`/`height`), so this only carries classes that don't vary
  // with scale; `transition-[width,height]` keeps resizes smooth (Tailwind's
  // `transition` utility covers `transform`, not `width`/`height`). `p-1`
  // gives the arrow a small fixed gap from the ring's edge (Tailwind's
  // preflight sets `box-sizing: border-box` app-wide, so this padding carves
  // into `sizeStyle`'s box rather than growing past it) -- being a fixed px
  // amount rather than a percentage, that gap becomes proportionally bigger
  // the smaller a marker shrinks.
  markerClass =
    'flex items-center justify-center p-1 transition-[width,height]';

  <template>
    {{! template-lint-disable no-inline-styles }}
    <div
      data-selected={{if @isSelected "true"}}
      data-station-id={{@station.id}}
      data-test-map-station-marker
      class={{this.markerClass}}
      style={{this.sizeStyle}}
      {{selectMapMarker @isSelected}}
    >
      {{! template-lint-enable no-inline-styles }}
      <svg
        aria-hidden="true"
        class="h-full w-full"
        viewBox={{this.drawing.viewBox}}
      >
        <g transform={{this.markerTransform}}>
          {{#each this.drawing.layers as |layer|}}
            <path
              d={{layer.d}}
              fill={{layer.fill}}
              paint-order="stroke"
              stroke={{layer.stroke}}
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width={{layer.strokeWidth}}
            />
          {{/each}}
        </g>
      </svg>
    </div>
  </template>
}
