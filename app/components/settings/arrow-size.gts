import Component from '@glimmer/component';
import { service } from '@ember/service';
import { concat } from '@ember/helper';
import { htmlSafe, type SafeString } from '@ember/template';
import { guidFor } from '@ember/object/internals';
import { t } from 'ember-intl';
import { SegmentedControl } from 'frontile/buttons';
import { FormDescription, Label } from 'frontile/forms';
import SettingsWindArrow from 'winds-mobi-client-web/components/settings/wind-arrow';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import {
  ARROW_SIZES,
  arrowSizeMultiplier,
  type ArrowSize,
} from 'winds-mobi-client-web/utils/arrow-size';
import {
  ARROW_SCALE,
  BASE_MARKER_SIZE,
  scaleForZoom,
} from 'winds-mobi-client-web/utils/station-arrow';
import { DEFAULT_MAP_ZOOM } from 'winds-mobi-client-web/utils/map-view';
import { Card } from 'frontile/utilities';

export interface SettingsArrowSizeSignature {
  Element: HTMLDivElement;
}

// The station arrow size on the map (#219): Frontile's SegmentedControl with
// one item per size, smallest to largest, beside a fresh station arrow drawn at
// the size it has on the map at the default zoom.
export default class SettingsArrowSize extends Component<SettingsArrowSizeSignature> {
  @service declare settings: SettingsService;

  labelId = `${guidFor(this)}-label`;
  descriptionId = `${guidFor(this)}-description`;

  sizes = ARROW_SIZES;

  select = (size: ArrowSize): void => {
    this.settings.setArrowSize(size);
  };

  // The marker's on-map box for a fresh reading at the default zoom, with the
  // chosen multiplier: the same factors `markerScale` in map/station-marker.gts
  // multiplies (minus reading age, which the preview's sample doesn't have).
  get arrowStyle(): SafeString {
    const size =
      BASE_MARKER_SIZE *
      ARROW_SCALE *
      arrowSizeMultiplier(this.settings.arrowSize) *
      scaleForZoom(DEFAULT_MAP_ZOOM);

    return htmlSafe(`width: ${size}px; height: ${size}px;`);
  }

  <template>
    <div
      class="grid grid-cols-[minmax(0,1fr)] items-start gap-3 sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-center sm:gap-4"
      ...attributes
    >
      <div class="flex min-w-0 flex-col gap-2">
        <div>
          <Label id={{this.labelId}}>
            {{t "settings.arrowSize.label"}}
          </Label>
          <FormDescription @id={{this.descriptionId}}>
            {{t "settings.arrowSize.description"}}
          </FormDescription>
        </div>

        {{! Scrolls sideways when the items don't fit, e.g. in a wide theme font
        on a phone, instead of widening the page. }}
        <div class="overflow-x-auto">
          <SegmentedControl
            @value={{this.settings.arrowSize}}
            @onChange={{this.select}}
            @isFullWidth={{true}}
            class="min-w-max"
            aria-labelledby={{this.labelId}}
            aria-describedby={{this.descriptionId}}
            data-test-setting="arrowSize"
            as |Ctl|
          >
            {{#each this.sizes as |size|}}
              <Ctl.Item @value={{size}} data-test-arrow-size={{size}}>
                {{t (concat "settings.arrowSize.sizes." size)}}
              </Ctl.Item>
            {{/each}}
          </SegmentedControl>
        </div>
      </div>

      {{! A visual aid only: the control carries the setting. Tall
      enough for the largest step, so the card doesn't jump as it changes. }}
      <Card
        @variant="soft"
        @density="compact"
        class="flex h-28 items-center justify-center"
        aria-hidden="true"
        data-test-arrow-size-preview
      >
        <SettingsWindArrow
          style={{this.arrowStyle}}
          @direction={{135}}
          @speed={{15}}
          @gusts={{40}}
          @showGusts={{this.settings.showGustsOutline}}
        />
      </Card>
    </div>
  </template>
}
