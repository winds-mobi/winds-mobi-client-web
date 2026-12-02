import Component from '@glimmer/component';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import { concat } from '@ember/helper';
import { htmlSafe, type SafeString } from '@ember/template';
import { guidFor } from '@ember/object/internals';
import { t } from 'ember-intl';
import { FormDescription, Label } from 'frontile/forms';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import type PanelPlacementService from 'winds-mobi-client-web/services/panel-placement';
import {
  STATION_PANEL_SIZES,
  stationPanelExtent,
} from 'winds-mobi-client-web/utils/station-panel-size';

export interface SettingsStationPanelSizeSignature {
  Element: HTMLDivElement;
}

// The station panel's size (#213): one slider step per Frontile Drawer size,
// from more map to more detail, with a sketch of this screen showing how much
// of it the panel covers at the chosen size. Frontile has no slider component,
// so this is the native range input.
export default class SettingsStationPanelSize extends Component<SettingsStationPanelSizeSignature> {
  @service declare settings: SettingsService;
  @service('panel-placement') declare panelPlacement: PanelPlacementService;

  inputId = `${guidFor(this)}-input`;
  descriptionId = `${guidFor(this)}-description`;

  sizes = STATION_PANEL_SIZES;
  maxStep = STATION_PANEL_SIZES.length - 1;

  get step(): number {
    return STATION_PANEL_SIZES.indexOf(this.settings.stationPanelSize);
  }

  isCurrent = (size: string): boolean =>
    size === this.settings.stationPanelSize;

  update = (event: Event): void => {
    const size =
      STATION_PANEL_SIZES[Number((event.target as HTMLInputElement).value)];

    if (size) {
      this.settings.setStationPanelSize(size);
    }
  };

  // The sketch keeps this window's proportions and shades the share of it the
  // panel would cover, along the axis it grows on: the same clamped size the
  // panel itself gets (see utils/station-panel-size.ts).
  get previewStyle(): SafeString {
    return htmlSafe(
      `aspect-ratio: ${window.innerWidth} / ${window.innerHeight};`
    );
  }

  get panelStyle(): SafeString {
    const isSidePanel = this.panelPlacement.isSidePanel;
    const viewport = isSidePanel ? window.innerWidth : window.innerHeight;
    const share =
      (stationPanelExtent(
        this.settings.stationPanelSize,
        viewport,
        isSidePanel
      ) /
        viewport) *
      100;

    return htmlSafe(
      isSidePanel
        ? `top: 0; bottom: 0; left: 0; width: ${share}%;`
        : `left: 0; right: 0; bottom: 0; height: ${share}%;`
    );
  }

  <template>
    <div
      class="grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-center sm:gap-4"
      ...attributes
    >
      <div class="flex flex-col gap-2">
        <div>
          {{! Frontile's own label and description, so this row reads like the
          switch rows below it. }}
          <Label @for={{this.inputId}}>
            {{t "settings.stationPanelSize.label"}}
          </Label>
          <FormDescription @id={{this.descriptionId}}>
            {{t "settings.stationPanelSize.description"}}
          </FormDescription>
        </div>

        <div>
          <input
            id={{this.inputId}}
            type="range"
            min="0"
            max={{this.maxStep}}
            step="1"
            value={{this.step}}
            aria-describedby={{this.descriptionId}}
            aria-valuetext={{t
              (concat
                "settings.stationPanelSize.sizes."
                this.settings.stationPanelSize
              )
            }}
            data-test-setting="stationPanelSize"
            class="w-full cursor-pointer accent-slate-700"
            {{on "input" this.update}}
          />
          {{! One label per step, spread like the slider's own stops. }}
          <div
            class="flex justify-between text-xs text-slate-500"
            aria-hidden="true"
          >
            {{#each this.sizes as |size|}}
              <span
                class="w-8 text-center
                  {{if (this.isCurrent size) 'font-semibold text-slate-900'}}"
              >{{t (concat "settings.stationPanelSize.sizes." size)}}</span>
            {{/each}}
          </div>
          <div class="mt-1 flex justify-between text-xs text-slate-500">
            <span>{{t "settings.stationPanelSize.moreMap"}}</span>
            <span>{{t "settings.stationPanelSize.moreDetail"}}</span>
          </div>
        </div>
      </div>

      <figure class="flex flex-col items-center gap-1">
        <div
          class="relative w-full max-w-56 overflow-hidden rounded-md border border-slate-300 bg-sky-100"
          style={{this.previewStyle}}
          data-test-station-panel-size-preview
        >
          <div
            class="absolute rounded-sm border border-slate-300 bg-white"
            style={{this.panelStyle}}
          ></div>
        </div>
        <figcaption class="text-[10px] text-slate-500">
          {{t "settings.stationPanelSize.preview"}}
        </figcaption>
      </figure>
    </div>
  </template>
}
