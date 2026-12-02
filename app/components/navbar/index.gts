import Component from '@glimmer/component';
import { service } from '@ember/service';
import activateRefresh from 'winds-mobi-client-web/modifiers/activate-refresh';
import type RefreshService from 'winds-mobi-client-web/services/refresh';
import NavbarLogo from './logo';
import NavbarSearch from './search';
import NavbarLocateControl from './locate-control';
import NavbarRefreshControl from './refresh-control';

export interface NavbarSignature {
  Args: Record<string, never>;
  Element: null;
}

export default class Navbar extends Component<NavbarSignature> {
  @service declare refresh: RefreshService;

  <template>
    {{! The top bar's content; the bar itself is AppLayout's Navbar (see
    templates/application.gts). }}
    <div
      class="flex h-16 w-full items-center gap-2 px-2.5 md:gap-3"
      {{activateRefresh this.refresh}}
    >
      <NavbarLogo />

      <div class="flex-1"></div>

      <NavbarSearch data-test-navbar-search="navbar" />

      <NavbarLocateControl />
      <NavbarRefreshControl />
    </div>
  </template>
}
