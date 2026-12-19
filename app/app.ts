import '@warp-drive/ember/install';
import Application from '@ember/application';
import compatModules from '@embroider/virtual/compat-modules';
import Resolver from 'ember-resolver';
import loadInitializers from 'ember-load-initializers';
import config from 'winds-mobi-client-web/config/environment';
import './styles/app.css';
import './theme';
import '@glint/ember-tsc/types';
import { setBuildURLConfig } from '@warp-drive/utilities/json-api';

// The API's base URL. Defaults to production. The development deploy sets
// VITE_API_URL=https://development.winds.mobi/api/2.3; for a local
// winds-mobi-api, put e.g. `VITE_API_URL=http://localhost:8001/api/2.3` in
// `.env.development.local`.
const apiUrl = new URL(
  (import.meta.env['VITE_API_URL'] as string | undefined) ||
    'https://winds.mobi/api/2.3'
);

setBuildURLConfig({
  host: apiUrl.origin,
  namespace: apiUrl.pathname.replace(/^\/+|\/+$/g, ''),
});

export default class App extends Application {
  modulePrefix = config.modulePrefix;
  podModulePrefix = config.podModulePrefix;
  Resolver = Resolver.withModules(compatModules);
}

loadInitializers(App, config.modulePrefix, compatModules);
