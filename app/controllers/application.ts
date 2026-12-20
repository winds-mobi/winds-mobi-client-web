import Controller from '@ember/controller';
import { tracked } from '@glimmer/tracking';
import { URL_SETTING_PARAMS } from 'winds-mobi-client-web/utils/url-settings';

export default class ApplicationController extends Controller {
  // Query params known on every route:
  // - every setting (utils/url-settings.ts): the application route applies
  //   them once on boot and drops them from the URL;
  // - `menu=false` hides the navbar for an embedded map (#263). It stays in
  //   the URL, so it survives opening a station and isn't stored;
  // - `site` names the website an embedded map is on; every API request
  //   carries it (handlers/api-client.ts). It also stays in the URL.
  queryParams = [...URL_SETTING_PARAMS, 'menu', 'site'];

  @tracked menu: string | null = null;
  @tracked site: string | null = null;

  // One field per setting param, null while absent.
  [key: string]: unknown;

  get showsMenu(): boolean {
    return this.menu !== 'false';
  }
}

declare module '@ember/controller' {
  interface Registry {
    application: ApplicationController;
  }
}
