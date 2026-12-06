import Controller from '@ember/controller';
import { tracked } from '@glimmer/tracking';

export default class SettingsController extends Controller {
  queryParams = ['section'];

  // The setting to scroll to and highlight, e.g. "showGustsOutline", for
  // links from elsewhere (Help) that point at one setting.
  @tracked section: string | null = null;
}

declare module '@ember/controller' {
  interface Registry {
    settings: SettingsController;
  }
}
