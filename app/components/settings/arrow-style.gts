import Component from '@glimmer/component';
import { service } from '@ember/service';
import { concat } from '@ember/helper';
import { guidFor } from '@ember/object/internals';
import { t } from 'ember-intl';
import { SegmentedControl } from 'frontile/buttons';
import { FormDescription, Label } from 'frontile/forms';
import SettingsWindArrow from 'winds-mobi-client-web/components/settings/wind-arrow';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import {
  ARROW_STYLES,
  type ArrowStyle,
} from 'winds-mobi-client-web/utils/arrow-style';
import { Card } from 'frontile/utilities';

export interface SettingsArrowStyleSignature {
  Element: HTMLDivElement;
}

// A range of readings from no wind to storm (in knots for the wind barbs:
// 0, 5, 10, 15, 25 and 55), mixing ordinary and mountain stations and gusts in
// the same or a higher colour band, so every variation a style draws
// differently shows at least once.
const SAMPLES = [
  { direction: 200, speed: 0, gusts: 0, isPeak: false },
  { direction: 160, speed: 9, gusts: 20, isPeak: true },
  { direction: 240, speed: 19, gusts: 19, isPeak: false },
  { direction: 135, speed: 28, gusts: 50, isPeak: false },
  { direction: 290, speed: 46, gusts: 48, isPeak: true },
  { direction: 220, speed: 102, gusts: 120, isPeak: false },
];

// How station arrows are drawn (#221): Frontile's SegmentedControl with one
// item per style, beside a few sample readings drawn in the chosen style.
export default class SettingsArrowStyle extends Component<SettingsArrowStyleSignature> {
  @service declare settings: SettingsService;

  labelId = `${guidFor(this)}-label`;
  descriptionId = `${guidFor(this)}-description`;

  styles = ARROW_STYLES;
  samples = SAMPLES;

  select = (style: ArrowStyle): void => {
    this.settings.setArrowStyle(style);
  };

  <template>
    <div
      class="grid grid-cols-[minmax(0,1fr)] items-start gap-3 sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-center sm:gap-4"
      ...attributes
    >
      <div class="flex min-w-0 flex-col gap-2">
        <div>
          <Label id={{this.labelId}}>
            {{t "settings.arrowStyle.label"}}
          </Label>
          <FormDescription @id={{this.descriptionId}}>
            {{t "settings.arrowStyle.description"}}
          </FormDescription>
        </div>

        {{! Scrolls sideways when the items don't fit, e.g. in a wide theme font
        on a phone, instead of widening the page. }}
        <div class="overflow-x-auto">
          <SegmentedControl
            @value={{this.settings.arrowStyle}}
            @onChange={{this.select}}
            @isFullWidth={{true}}
            class="min-w-max"
            aria-labelledby={{this.labelId}}
            aria-describedby={{this.descriptionId}}
            data-test-setting="arrowStyle"
            as |Ctl|
          >
            {{#each this.styles as |style|}}
              <Ctl.Item @value={{style}} data-test-arrow-style={{style}}>
                {{t (concat "settings.arrowStyle.styles." style)}}
              </Ctl.Item>
            {{/each}}
          </SegmentedControl>
        </div>
      </div>

      {{! A visual aid only: the control carries the setting. }}
      <Card
        @variant="soft"
        @density="compact"
        class="grid grid-cols-3 place-items-center gap-1"
        aria-hidden="true"
        data-test-arrow-style-preview
      >
        {{#each this.samples as |sample|}}
          <SettingsWindArrow
            class="h-14 w-14"
            @direction={{sample.direction}}
            @speed={{sample.speed}}
            @gusts={{sample.gusts}}
            @isPeak={{sample.isPeak}}
            @showGusts={{this.settings.showGustsOutline}}
          />
        {{/each}}
      </Card>
    </div>
  </template>
}
