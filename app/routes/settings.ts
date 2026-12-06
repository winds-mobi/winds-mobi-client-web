import Route from '@ember/routing/route';
import type SettingsController from 'winds-mobi-client-web/controllers/settings';

export default class SettingsRoute extends Route {
  // Query params stick to their controller, so without this the Settings tab
  // would reopen on the last linked setting, highlighted again.
  resetController(controller: SettingsController, isExiting: boolean): void {
    if (isExiting) {
      controller.section = null;
    }
  }
}
