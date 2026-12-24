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

const apiUrl = new URL(config.apiUrl);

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
