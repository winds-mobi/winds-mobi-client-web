import Route from '@ember/routing/route';
import { type Registry as Services, service } from '@ember/service';
import { formats } from 'winds-mobi-client-web/ember-intl';
import translationsForEnUs from 'virtual:ember-intl/translations/en-us';
import type NearbyLocationService from 'winds-mobi-client-web/services/nearby-location';
import { removeRetiredStorageKeys } from 'winds-mobi-client-web/utils/retired-storage-keys';
import type Transition from '@ember/routing/transition';
import type RouterService from '@ember/routing/router-service';
import type ApplicationController from 'winds-mobi-client-web/controllers/application';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import {
  applyUrlSettings,
  presentUrlSettings,
} from 'winds-mobi-client-web/utils/url-settings';
import { isFramed } from 'winds-mobi-client-web/utils/embed';

export default class ApplicationRoute extends Route {
  @service declare intl: Services['intl'];
  @service('nearby-location') declare nearbyLocation: NearbyLocationService;
  @service('tracked-local-storage')
  declare trackedLocalStorage: Services['tracked-local-storage'];
  @service declare settings: SettingsService;
  @service declare router: RouterService;

  override async beforeModel(transition: Transition) {
    await super.beforeModel(transition);

    // Inside an iframe (an embedded map, or the /embed page's own preview,
    // which shares this origin's storage with the visitor's own tab) every
    // stored value gets its own `embed.` prefix, so it never overwrites the
    // visitor's own settings or last URL. The embedding page's URL is the
    // whole look: start from the defaults, then apply the URL's settings.
    if (isFramed()) {
      this.trackedLocalStorage.setGlobalPrefix('embed', 'embed');
      this.settings.resetToDefaults();
    }

    removeRetiredStorageKeys(this.trackedLocalStorage);

    this.intl.addTranslations('en-us', translationsForEnUs);
    this.intl.setFormats(formats);
    this.intl.setLocale(['en-us']);

    // Not awaited: nothing needs the result synchronously (every consumer
    // derives from the service's tracked state, and isCheckingPermission
    // already models "not known yet"), and awaiting it here means the whole
    // app waits behind a cold GPS fix -- up to the 15s timeout in
    // utils/location.ts -- before anything renders.
    void this.nearbyLocation.syncPermissionState();

    // Settings in the URL (utils/url-settings.ts) are stored once here;
    // setupController then drops them from the URL.
    if (transition.to) {
      applyUrlSettings(this.settings, transition.to.queryParams);
    }
  }

  override setupController(
    controller: ApplicationController,
    model: unknown,
    transition: Transition
  ): void {
    super.setupController(controller, model, transition);

    // Dropped once the boot transition has settled, with a query-param-only
    // replace: redirecting from beforeModel instead would run beforeModel
    // again, and in a frame that resets the settings just applied. Setting
    // the controller's params here doesn't reach the URL.
    const present = presentUrlSettings(controller);
    if (present.length > 0) {
      const cleared = Object.fromEntries(present.map((key) => [key, null]));
      void transition
        .followRedirects()
        .then(() => this.router.replaceWith({ queryParams: cleared }));
    }
  }
}
