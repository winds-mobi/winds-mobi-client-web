import type { TOC } from '@ember/component/template-only';
import { LinkTo } from '@ember/routing';
import { t } from 'ember-intl';

export interface HelpSettingsLinkSignature {
  Args: {
    // Translation key of the setting's own label on the Settings page, so the
    // link names it exactly as Settings does.
    setting: string;
  };
  Element: HTMLAnchorElement;
}

// "Settings → <setting>", linking to the Settings page. Every mention of
// Settings in Help goes through this, so each one is clickable.
const HelpSettingsLink: TOC<HelpSettingsLinkSignature> = <template>
  <LinkTo
    @route="settings"
    class="font-medium text-neutral-bolder underline underline-offset-2"
    data-test-help-settings-link
    ...attributes
  >{{t "navigation.settings"}} → {{t @setting}}</LinkTo>
</template>;

export default HelpSettingsLink;
