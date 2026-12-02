import Component from '@glimmer/component';
import { service } from '@ember/service';
import { concat } from '@ember/helper';
import { guidFor } from '@ember/object/internals';
import { t } from 'ember-intl';
import { SegmentedControl } from 'frontile/buttons';
import { FormDescription, Label } from 'frontile/forms';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import {
  COLOR_SCHEMES,
  type ColorScheme,
} from 'winds-mobi-client-web/utils/color-scheme';

export interface SettingsColorSchemeSignature {
  Element: HTMLDivElement;
}

// Light, dark, or following the browser (#223): Frontile's SegmentedControl,
// one item per scheme. The page itself is the preview.
export default class SettingsColorScheme extends Component<SettingsColorSchemeSignature> {
  @service declare settings: SettingsService;

  labelId = `${guidFor(this)}-label`;
  descriptionId = `${guidFor(this)}-description`;

  schemes = COLOR_SCHEMES;

  select = (scheme: ColorScheme): void => {
    this.settings.setColorScheme(scheme);
  };

  <template>
    <div class="flex flex-col gap-2" ...attributes>
      <div>
        <Label id={{this.labelId}}>
          {{t "settings.colorScheme.label"}}
        </Label>
        <FormDescription @id={{this.descriptionId}}>
          {{t "settings.colorScheme.description"}}
        </FormDescription>
      </div>

      <SegmentedControl
        @value={{this.settings.colorScheme}}
        @onChange={{this.select}}
        @isFullWidth={{true}}
        class="sm:max-w-md"
        aria-labelledby={{this.labelId}}
        aria-describedby={{this.descriptionId}}
        data-test-setting="colorScheme"
        as |Ctl|
      >
        {{#each this.schemes as |scheme|}}
          <Ctl.Item @value={{scheme}} data-test-color-scheme={{scheme}}>
            {{t (concat "settings.colorScheme.schemes." scheme)}}
          </Ctl.Item>
        {{/each}}
      </SegmentedControl>
    </div>
  </template>
}
