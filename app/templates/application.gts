import Component from '@glimmer/component';
import { service } from '@ember/service';
import { pageTitle } from 'ember-page-title';
import { t } from 'ember-intl';
import Navbar from 'winds-mobi-client-web/components/navbar';
import { PortalTarget } from 'frontile/overlays';
import rememberUrl from 'winds-mobi-client-web/modifiers/remember-url';
import applyColorScheme from 'winds-mobi-client-web/modifiers/apply-color-scheme';
import type SettingsService from 'winds-mobi-client-web/services/settings';

export default class ApplicationTemplate extends Component {
  @service declare settings: SettingsService;

  <template>
    {{pageTitle (t "application.name")}}

    <div
      class="flex min-h-0 flex-1 flex-col overflow-hidden bg-neutral-muted dark:bg-surface-canvas"
      {{rememberUrl}}
      {{applyColorScheme this.settings.lightTheme this.settings.darkTheme}}
    >
      <Navbar />
      <PortalTarget class="z-[2001]" />

      <main class="min-h-0 flex flex-1 flex-col">
        {{outlet}}
      </main>
    </div>
  </template>
}
