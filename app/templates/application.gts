import Component from '@glimmer/component';
import { service } from '@ember/service';
import { pageTitle } from 'ember-page-title';
import { t } from 'ember-intl';
import Navbar from 'winds-mobi-client-web/components/navbar';
import { PortalTarget } from 'frontile/overlays';
import rememberUrl from 'winds-mobi-client-web/modifiers/remember-url';
import activateRefresh from 'winds-mobi-client-web/modifiers/activate-refresh';
import type RefreshService from 'winds-mobi-client-web/services/refresh';
import applyColorScheme from 'winds-mobi-client-web/modifiers/apply-color-scheme';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import type ApplicationController from 'winds-mobi-client-web/controllers/application';

interface ApplicationTemplateSignature {
  Args: {
    model: unknown;
    controller: ApplicationController;
  };
}

export default class ApplicationTemplate extends Component<ApplicationTemplateSignature> {
  @service declare settings: SettingsService;
  @service declare refresh: RefreshService;

  <template>
    {{pageTitle (t "application.name")}}

    <div
      class="flex min-h-0 flex-1 flex-col overflow-hidden bg-neutral-muted dark:bg-surface-canvas"
      {{rememberUrl}}
      {{! Here rather than in the navbar, so data also refreshes in an embedded
        map without the menu. }}
      {{activateRefresh this.refresh}}
      {{applyColorScheme this.settings.lightTheme this.settings.darkTheme}}
    >
      {{! An embedded map can leave the menu out (menu=false, #263): the
        map and the station panel only. }}
      {{#if @controller.showsMenu}}
        <Navbar />
      {{/if}}
      <PortalTarget class="z-[2001]" />

      <main class="min-h-0 flex flex-1 flex-col">
        {{outlet}}
      </main>
    </div>
  </template>
}
