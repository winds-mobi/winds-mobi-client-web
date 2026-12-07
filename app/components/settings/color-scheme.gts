import Component from '@glimmer/component';
import { service } from '@ember/service';
import { concat } from '@ember/helper';
import { guidFor } from '@ember/object/internals';
import { t } from 'ember-intl';
import { FormDescription, Label, NativeSelect } from 'frontile/forms';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import { THEME_NAMES, isTheme } from 'winds-mobi-client-web/utils/color-scheme';

export interface SettingsColorSchemeSignature {
  Element: HTMLDivElement;
}

// Appearance (#223; utils/color-scheme.ts): the look for light mode and the
// one for dark mode, each a Frontile NativeSelect offering every look, so the
// list can grow and phones get their own picker. The page itself is the
// preview.
export default class SettingsColorScheme extends Component<SettingsColorSchemeSignature> {
  @service declare settings: SettingsService;

  labelId = `${guidFor(this)}-label`;
  descriptionId = `${guidFor(this)}-description`;

  themes = THEME_NAMES;

  selectLight = (key: string | null): void => {
    if (isTheme(key)) {
      this.settings.setLightTheme(key);
    }
  };

  selectDark = (key: string | null): void => {
    if (isTheme(key)) {
      this.settings.setDarkTheme(key);
    }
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

      <div
        class="grid gap-3 sm:grid-cols-2"
        role="group"
        aria-labelledby={{this.labelId}}
        aria-describedby={{this.descriptionId}}
      >
        <NativeSelect
          @label={{t "settings.colorScheme.lightMode"}}
          @selectedKey={{this.settings.lightTheme}}
          @onSelectionChange={{this.selectLight}}
          data-test-setting="lightTheme"
          as |l|
        >
          {{#each this.themes as |theme|}}
            <l.Item @key={{theme}}>
              {{t (concat "settings.colorScheme.themes." theme)}}
            </l.Item>
          {{/each}}
        </NativeSelect>

        <NativeSelect
          @label={{t "settings.colorScheme.darkMode"}}
          @selectedKey={{this.settings.darkTheme}}
          @onSelectionChange={{this.selectDark}}
          data-test-setting="darkTheme"
          as |l|
        >
          {{#each this.themes as |theme|}}
            <l.Item @key={{theme}}>
              {{t (concat "settings.colorScheme.themes." theme)}}
            </l.Item>
          {{/each}}
        </NativeSelect>
      </div>
    </div>
  </template>
}
