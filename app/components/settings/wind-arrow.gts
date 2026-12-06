import Component from '@glimmer/component';
import { service } from '@ember/service';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import { colourForWindReading } from 'winds-mobi-client-web/utils/station-arrow';
import {
  drawingTransform,
  stationDrawing,
  type ArrowStyle,
} from 'winds-mobi-client-web/utils/arrow-style';

export interface SettingsWindArrowSignature {
  Args: {
    direction: number;
    speed: number;
    gusts: number;
    // When true, and the gusts fall in a different wind band than the average,
    // the hub is recoloured with the gusts colour — mirroring the on-map marker.
    showGusts: boolean;
    // When the reading was taken (epoch ms), so one older than a day is drawn
    // grey like on the map. Defaults to now.
    timestamp?: number;
    // Whole-arrow scale, mirroring the on-map age shrink. Defaults to full size.
    scale?: number;
    // A mountain (peak) station, drawn with the style's peak shape.
    isPeak?: boolean;
    // Draw in this style instead of the visitor's Arrow style setting, for
    // the style picker's own samples.
    style?: ArrowStyle;
  };
  Element: SVGSVGElement;
}

// Presentational copy of the on-map station arrow, used for the Settings
// previews and the compact cards. It mirrors [map/station-marker.gts] through
// the same drawing (utils/arrow-style.ts) in the visitor's Arrow style. The
// reading counts as fresh unless `@timestamp` says otherwise.
export default class SettingsWindArrow extends Component<SettingsWindArrowSignature> {
  @service declare settings: SettingsService;

  get drawing() {
    return stationDrawing({
      style: this.args.style ?? this.settings.arrowStyle,
      isPeak: this.args.isPeak ?? false,
      speed: this.args.speed,
      colour: this.markerColor,
      gustsColour: this.showGustsHub ? this.gustsColor : undefined,
    });
  }

  get timestamp() {
    return this.args.timestamp ?? Date.now();
  }

  get markerColor() {
    return colourForWindReading(this.args.speed, this.timestamp);
  }

  get gustsColor() {
    return colourForWindReading(this.args.gusts, this.timestamp);
  }

  get showGustsHub() {
    return this.args.showGusts && this.gustsColor !== this.markerColor;
  }

  // Rotate to the wind direction and, when scaled, shrink about the same hub
  // centre so the arrow gets smaller in place — mirroring the on-map marker.
  get markerTransform() {
    const rotate = drawingTransform(this.drawing, this.args.direction);
    const scale = this.args.scale ?? 1;
    if (scale === 1) {
      return rotate;
    }

    const [cx = 0, cy = 0] = this.drawing.rotationCentre.split(' ').map(Number);
    return `${rotate} translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})`;
  }

  <template>
    <svg
      aria-hidden="true"
      class="overflow-visible"
      viewBox={{this.drawing.viewBox}}
      ...attributes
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
  </template>
}
