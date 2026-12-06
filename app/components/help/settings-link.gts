import type { TOC } from '@ember/component/template-only';
import { hash } from '@ember/helper';
import { LinkTo } from '@ember/routing';
import { t } from 'ember-intl';

export interface HelpSettingsLinkSignature {
  Args: {
    // The setting to open Settings at, by its name on SettingsService (e.g.
    // "showGustsOutline"): Settings scrolls to its card and highlights it.
    section: string;
  };
  Element: HTMLAnchorElement;
}

// "Settings", linking to one setting on the Settings page. Every mention of
// Settings in Help goes through this, so each one is clickable.
const HelpSettingsLink: TOC<HelpSettingsLinkSignature> = <template>
  <LinkTo
    @route="settings"
    @query={{hash section=@section}}
    class="font-medium text-neutral-bolder underline underline-offset-2"
    data-test-help-settings-link={{@section}}
    ...attributes
  >{{t "navigation.settings"}}</LinkTo>
</template>;

export default HelpSettingsLink;
