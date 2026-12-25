import Service from '@ember/service';
import { trackedInLocalStorage } from 'ember-tracked-local-storage';
import {
  DEFAULT_DARK_THEME,
  DEFAULT_LIGHT_THEME,
  isTheme,
  type Theme,
} from 'winds-mobi-client-web/utils/color-scheme';
import {
  DEFAULT_ARROW_STYLE,
  isArrowStyle,
  type ArrowStyle,
} from 'winds-mobi-client-web/utils/arrow-style';
import {
  DEFAULT_ARROW_SIZE,
  isArrowSize,
  type ArrowSize,
} from 'winds-mobi-client-web/utils/arrow-size';
import {
  DEFAULT_STATION_PANEL_SIZE,
  isStationPanelSize,
  type StationPanelSize,
} from 'winds-mobi-client-web/utils/station-panel-size';

// The boolean preferences and their defaults, named so the settings UI can
// drive each one through a single generic row (read `settings[key]`, write
// `settings[key] = value`) and a matching `settings.<key>.{label,description}`
// translation, and so a URL can set each one (utils/url-settings.ts). Add a
// boolean preference here and as a field below.
export const BOOLEAN_SETTING_DEFAULTS = {
  faviconFollowsStation: true,
  showGustsOutline: true,
  shrinkOldData: true,
  nearbyCompactList: false,
  favoritesCompactList: false,
  useIconLabels: false,
  windDirectionHistoryEnabled: false,
  hiddenStationsFeatureEnabled: false,
  betaFeaturesEnabled: false,
} as const satisfies Record<string, boolean>;

export type BooleanSettingKey = keyof typeof BOOLEAN_SETTING_DEFAULTS;

export const BOOLEAN_SETTING_KEYS = Object.keys(
  BOOLEAN_SETTING_DEFAULTS
) as BooleanSettingKey[];

// User-facing display preferences, persisted in the browser so they survive
// reloads and stay device-local. Each property is reactive (tracked) and
// mirrored to localStorage by ember-tracked-local-storage's
// `trackedInLocalStorage`; consumers read `settings.<name>` directly and
// re-render when it changes. The stored value is omitted while it equals
// `defaultValue`, so defaults can evolve later. ember-tracked-local-storage
// ships no TypeScript types (plain JS + JSDoc), so these fields type-check as
// `any` — acceptable here since this project has no glint/tsc gate wired up
// (see CLAUDE.md). Reset in tests via the real `service:tracked-local-storage`
// (`.clear()`/`.removeItem()`), never raw `window.localStorage` — the service
// owns an in-memory reactive cell per key that a direct `localStorage` write
// would leave stale.
export default class SettingsService extends Service {
  // Render the selected station's wind arrow as the browser-tab favicon.
  @trackedInLocalStorage({
    keyName: 'settings.faviconFollowsStation',
    defaultValue: BOOLEAN_SETTING_DEFAULTS.faviconFollowsStation,
  })
  faviconFollowsStation!: boolean;

  // Draw the gusts-coloured outline around wind arrows on the map.
  @trackedInLocalStorage({
    keyName: 'settings.showGustsOutline',
    defaultValue: BOOLEAN_SETTING_DEFAULTS.showGustsOutline,
  })
  showGustsOutline!: boolean;

  // Shrink each wind arrow as its reading ages, so fresh stations stand out and
  // stale ones recede (never below half size).
  @trackedInLocalStorage({
    keyName: 'settings.shrinkOldData',
    defaultValue: BOOLEAN_SETTING_DEFAULTS.shrinkOldData,
  })
  shrinkOldData!: boolean;

  // Show the /nearby stations list as dense rows instead of full cards, so
  // more stations fit on screen without scrolling (#64).
  @trackedInLocalStorage({
    keyName: 'settings.nearbyCompactList',
    defaultValue: BOOLEAN_SETTING_DEFAULTS.nearbyCompactList,
  })
  nearbyCompactList!: boolean;

  // Show the /favorites stations list as dense rows instead of full cards,
  // mirroring nearbyCompactList.
  @trackedInLocalStorage({
    keyName: 'settings.favoritesCompactList',
    defaultValue: BOOLEAN_SETTING_DEFAULTS.favoritesCompactList,
  })
  favoritesCompactList!: boolean;

  // Replace the Now/Last hour cards' text labels with small icons, so each
  // value shrinks to fit its content instead of stretching full width.
  @trackedInLocalStorage({
    keyName: 'settings.useIconLabels',
    defaultValue: BOOLEAN_SETTING_DEFAULTS.useIconLabels,
  })
  useIconLabels!: boolean;

  // Wind direction arrows on the wind history chart
  // (app/components/station/wind/presenter.gts).
  @trackedInLocalStorage({
    keyName: 'settings.windDirectionHistoryEnabled',
    defaultValue: BOOLEAN_SETTING_DEFAULTS.windDirectionHistoryEnabled,
  })
  windDirectionHistoryEnabled!: boolean;

  // How big the station panel is (#213): one of the Drawer's own sizes, from
  // more map (`xs`) to more detail (`full`). Read through `stationPanelSize`,
  // which falls back to the default for anything this app doesn't offer.
  @trackedInLocalStorage({
    keyName: 'settings.stationPanelSize',
    defaultValue: DEFAULT_STATION_PANEL_SIZE,
  })
  storedStationPanelSize!: unknown;

  get stationPanelSize(): StationPanelSize {
    return isStationPanelSize(this.storedStationPanelSize)
      ? this.storedStationPanelSize
      : DEFAULT_STATION_PANEL_SIZE;
  }

  setStationPanelSize(size: StationPanelSize): void {
    this.storedStationPanelSize = size;
  }

  // How big the station arrows on the map are (#219), as one more multiplier
  // on top of reading age and map zoom (see utils/arrow-size.ts). Read through
  // `arrowSize`, which falls back to the default for anything this app
  // doesn't offer.
  @trackedInLocalStorage({
    keyName: 'settings.arrowSize',
    defaultValue: DEFAULT_ARROW_SIZE,
  })
  storedArrowSize!: unknown;

  get arrowSize(): ArrowSize {
    return isArrowSize(this.storedArrowSize)
      ? this.storedArrowSize
      : DEFAULT_ARROW_SIZE;
  }

  setArrowSize(size: ArrowSize): void {
    this.storedArrowSize = size;
  }

  // How station arrows are drawn everywhere (#221; see utils/arrow-style.ts).
  // Read through `arrowStyle`, which falls back to the default for anything
  // this app doesn't offer.
  @trackedInLocalStorage({
    keyName: 'settings.arrowStyle',
    defaultValue: DEFAULT_ARROW_STYLE,
  })
  storedArrowStyle!: unknown;

  get arrowStyle(): ArrowStyle {
    return isArrowStyle(this.storedArrowStyle)
      ? this.storedArrowStyle
      : DEFAULT_ARROW_STYLE;
  }

  setArrowStyle(style: ArrowStyle): void {
    this.storedArrowStyle = style;
  }

  // Appearance (#223): the look worn while the device is in light mode and
  // the one in dark mode, any look for either (utils/color-scheme.ts; applied
  // by the apply-color-scheme modifier on the application template). Read
  // through `lightTheme` / `darkTheme`, which fall back to Light and Dark for
  // anything this app doesn't offer.
  @trackedInLocalStorage({
    keyName: 'settings.lightTheme',
    defaultValue: DEFAULT_LIGHT_THEME,
  })
  storedLightTheme!: unknown;

  get lightTheme(): Theme {
    return isTheme(this.storedLightTheme)
      ? this.storedLightTheme
      : DEFAULT_LIGHT_THEME;
  }

  setLightTheme(theme: Theme): void {
    this.storedLightTheme = theme;
  }

  @trackedInLocalStorage({
    keyName: 'settings.darkTheme',
    defaultValue: DEFAULT_DARK_THEME,
  })
  storedDarkTheme!: unknown;

  get darkTheme(): Theme {
    return isTheme(this.storedDarkTheme)
      ? this.storedDarkTheme
      : DEFAULT_DARK_THEME;
  }

  setDarkTheme(theme: Theme): void {
    this.storedDarkTheme = theme;
  }

  // Beta feature: hiding a station (app/components/station/actions-menu.gts)
  // removes it from the map and the nearby list (#167), so a less useful
  // station overlapping a better one doesn't have to be seen at all. Hidden
  // stations are listed at the bottom of Settings and on the Hidden page
  // (app/templates/hidden.gts). Defaults off, so opting in takes two
  // deliberate steps (betaFeaturesEnabled, then this).
  @trackedInLocalStorage({
    keyName: 'settings.hiddenStationsFeatureEnabled',
    defaultValue: BOOLEAN_SETTING_DEFAULTS.hiddenStationsFeatureEnabled,
  })
  hiddenStationsFeatureEnabled!: boolean;

  // Early access to in-development features. Off by default; turning it on
  // reveals each individual beta feature's own toggle below it (see
  // app/templates/settings.gts for the warning shown alongside this toggle).
  @trackedInLocalStorage({
    keyName: 'settings.betaFeaturesEnabled',
    defaultValue: BOOLEAN_SETTING_DEFAULTS.betaFeaturesEnabled,
  })
  betaFeaturesEnabled!: boolean;

  // A beta feature is on only while beta features are enabled *and* its own
  // toggle is: turning beta off switches every beta feature off with it
  // (hidden stations then show again), whatever its own toggle still holds.
  betaFeatureOn(feature: BetaFeatureKey): boolean {
    return this.betaFeaturesEnabled && this[feature];
  }

  // Every preference back to its default. Each field drops its stored value
  // while it equals the default, so this leaves no settings in storage.
  resetToDefaults(): void {
    for (const key of BOOLEAN_SETTING_KEYS) {
      this[key] = BOOLEAN_SETTING_DEFAULTS[key];
    }
    this.setStationPanelSize(DEFAULT_STATION_PANEL_SIZE);
    this.setArrowSize(DEFAULT_ARROW_SIZE);
    this.setArrowStyle(DEFAULT_ARROW_STYLE);
    this.setLightTheme(DEFAULT_LIGHT_THEME);
    this.setDarkTheme(DEFAULT_DARK_THEME);
  }
}

// Every feature currently in beta, by its own toggle. Settings shows each one's
// row while this lists any, and a "nothing in beta" note once it's empty --
// keep it in step with the beta rows in app/templates/settings.gts.
export const BETA_FEATURE_KEYS = ['hiddenStationsFeatureEnabled'] as const;

export type BetaFeatureKey = (typeof BETA_FEATURE_KEYS)[number];

declare module '@ember/service' {
  interface Registry {
    settings: SettingsService;
  }
}
