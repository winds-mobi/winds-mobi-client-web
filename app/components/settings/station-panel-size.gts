import Component from '@glimmer/component';
import { service } from '@ember/service';
import { concat } from '@ember/helper';
import { htmlSafe, type SafeString } from '@ember/template';
import { guidFor } from '@ember/object/internals';
import { t } from 'ember-intl';
import { SegmentedControl } from 'frontile/buttons';
import { FormDescription, Label } from 'frontile/forms';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import type PanelPlacementService from 'winds-mobi-client-web/services/panel-placement';
import {
  STATION_PANEL_SIZES,
  stationPanelExtent,
  type StationPanelSize,
} from 'winds-mobi-client-web/utils/station-panel-size';

export interface SettingsStationPanelSizeSignature {
  Element: HTMLDivElement;
}

// The station panel's size (#213): Frontile's SegmentedControl with one item
// per Drawer size, smallest to largest, beside a sketch of this screen showing
// how much of it the panel covers at the chosen size.
export default class SettingsStationPanelSize extends Component<SettingsStationPanelSizeSignature> {
  @service declare settings: SettingsService;
  @service('panel-placement') declare panelPlacement: PanelPlacementService;

  labelId = `${guidFor(this)}-label`;
  descriptionId = `${guidFor(this)}-description`;

  sizes = STATION_PANEL_SIZES;

  select = (size: StationPanelSize): void => {
    this.settings.setStationPanelSize(size);
  };

  // The sketch keeps this window's proportions at a small fixed height (its
  // width follows from the aspect ratio) and shades the share of it the panel
  // would cover, along the axis it grows on: the same size the panel itself
  // gets (see utils/station-panel-size.ts).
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
      class="grid grid-cols-[minmax(0,1fr)] items-start gap-3 sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-center sm:gap-4"
      ...attributes
    >
      <div class="flex min-w-0 flex-col gap-2">
        <div>
          {{! Frontile's own label and description, so this row reads like the
          switch rows below it. }}
          <Label id={{this.labelId}}>
            {{t "settings.stationPanelSize.label"}}
          </Label>
          <FormDescription @id={{this.descriptionId}}>
            {{t "settings.stationPanelSize.description"}}
          </FormDescription>
        </div>

        {{! Scrolls sideways when the items don't fit, e.g. in a wide theme font
        on a phone, instead of widening the page. }}
        <div class="overflow-x-auto">
          <SegmentedControl
            @value={{this.settings.stationPanelSize}}
            @onChange={{this.select}}
            @isFullWidth={{true}}
            class="min-w-max"
            aria-labelledby={{this.labelId}}
            aria-describedby={{this.descriptionId}}
            data-test-setting="stationPanelSize"
            as |Ctl|
          >
            {{#each this.sizes as |size|}}
              <Ctl.Item @value={{size}} data-test-station-panel-size={{size}}>
                {{t (concat "settings.stationPanelSize.sizes." size)}}
              </Ctl.Item>
            {{/each}}
          </SegmentedControl>
        </div>
      </div>

      {{! A visual aid only: the control carries the setting. }}
      <div class="flex justify-center" aria-hidden="true">
        <div
          class="relative h-28 max-w-full overflow-hidden rounded-md border border-neutral-soft bg-sky-100"
          style={{this.previewStyle}}
          data-test-station-panel-size-preview
        >
          <div
            class="absolute rounded-sm border border-neutral-soft bg-surface-card"
            style={{this.panelStyle}}
          ></div>
        </div>
      </div>
    </div>
  </template>
}
