import {
  BOOLEAN_SETTING_DEFAULTS,
  BOOLEAN_SETTING_KEYS,
  type BooleanSettingKey,
  type default as SettingsService,
} from 'winds-mobi-client-web/services/settings';
import {
  ARROW_SIZES,
  DEFAULT_ARROW_SIZE,
  isArrowSize,
} from 'winds-mobi-client-web/utils/arrow-size';
import {
  ARROW_STYLES,
  DEFAULT_ARROW_STYLE,
  isArrowStyle,
} from 'winds-mobi-client-web/utils/arrow-style';
import {
  DEFAULT_DARK_THEME,
  DEFAULT_LIGHT_THEME,
  THEME_NAMES,
  isTheme,
} from 'winds-mobi-client-web/utils/color-scheme';
import {
  DEFAULT_STATION_PANEL_SIZE,
  STATION_PANEL_SIZES,
  isStationPanelSize,
} from 'winds-mobi-client-web/utils/station-panel-size';

// Settings set once from the URL (#263), e.g. `/map?arrowStyle=barbs&shrinkOldData=false`,
// so an embedded map or a shared link can carry a look. The application route
// writes them into the normal settings storage on boot and then drops them from
// the URL: the rest of the app reads settings exactly as it always does. Each
// param has the setting's own name; a value the setting doesn't accept is
// ignored.

export interface ChoiceSetting {
  options: readonly string[];
  defaultValue: string;
  // The setting's label and where its option labels live, in
  // translations/en-us.yaml.
  labelKey: string;
  translationPrefix: string;
  apply(settings: SettingsService, value: string): void;
}

export const CHOICE_SETTINGS = {
  lightTheme: {
    labelKey: 'embed.lightTheme',
    options: THEME_NAMES,
    defaultValue: DEFAULT_LIGHT_THEME,
    translationPrefix: 'settings.colorScheme.themes',
    apply: (settings, value) => {
      if (isTheme(value)) settings.setLightTheme(value);
    },
  },
  darkTheme: {
    labelKey: 'embed.darkTheme',
    options: THEME_NAMES,
    defaultValue: DEFAULT_DARK_THEME,
    translationPrefix: 'settings.colorScheme.themes',
    apply: (settings, value) => {
      if (isTheme(value)) settings.setDarkTheme(value);
    },
  },
  stationPanelSize: {
    labelKey: 'settings.stationPanelSize.label',
    options: STATION_PANEL_SIZES,
    defaultValue: DEFAULT_STATION_PANEL_SIZE,
    translationPrefix: 'settings.stationPanelSize.sizes',
    apply: (settings, value) => {
      if (isStationPanelSize(value)) settings.setStationPanelSize(value);
    },
  },
  arrowSize: {
    labelKey: 'settings.arrowSize.label',
    options: ARROW_SIZES,
    defaultValue: DEFAULT_ARROW_SIZE,
    translationPrefix: 'settings.arrowSize.sizes',
    apply: (settings, value) => {
      if (isArrowSize(value)) settings.setArrowSize(value);
    },
  },
  arrowStyle: {
    labelKey: 'settings.arrowStyle.label',
    options: ARROW_STYLES,
    defaultValue: DEFAULT_ARROW_STYLE,
    translationPrefix: 'settings.arrowStyle.styles',
    apply: (settings, value) => {
      if (isArrowStyle(value)) settings.setArrowStyle(value);
    },
  },
} as const satisfies Record<string, ChoiceSetting>;

export type ChoiceSettingKey = keyof typeof CHOICE_SETTINGS;

export const CHOICE_SETTING_KEYS = Object.keys(
  CHOICE_SETTINGS
) as ChoiceSettingKey[];

export type UrlSettingKey = BooleanSettingKey | ChoiceSettingKey;

// Every query param that sets a setting; the application controller declares
// them all, so they are known on every route.
export const URL_SETTING_PARAMS: readonly UrlSettingKey[] = [
  ...BOOLEAN_SETTING_KEYS,
  ...CHOICE_SETTING_KEYS,
];

export type UrlSettingValues = { [K in BooleanSettingKey]: boolean } & {
  [K in ChoiceSettingKey]: string;
};

export function defaultUrlSettingValues(): UrlSettingValues {
  const values = { ...BOOLEAN_SETTING_DEFAULTS } as Record<
    string,
    boolean | string
  >;
  for (const key of CHOICE_SETTING_KEYS) {
    values[key] = CHOICE_SETTINGS[key].defaultValue;
  }
  return values as UrlSettingValues;
}

function isBooleanSettingKey(key: string): key is BooleanSettingKey {
  return key in BOOLEAN_SETTING_DEFAULTS;
}

function isChoiceSettingKey(key: string): key is ChoiceSettingKey {
  return key in CHOICE_SETTINGS;
}

export function parseBooleanParam(value: unknown): boolean | undefined {
  if (value === true || value === 'true' || value === '1') return true;
  if (value === false || value === 'false' || value === '0') return false;
  return undefined;
}

// The setting params present in `queryParams`, whatever their value: these
// are the ones to drop from the URL once applied.
export function presentUrlSettings(
  queryParams: Record<string, unknown>
): UrlSettingKey[] {
  return URL_SETTING_PARAMS.filter(
    (key) => queryParams[key] !== undefined && queryParams[key] !== null
  );
}

// Writes every valid setting param into `settings`; invalid values are skipped.
export function applyUrlSettings(
  settings: SettingsService,
  queryParams: Record<string, unknown>
): void {
  for (const key of presentUrlSettings(queryParams)) {
    const value = queryParams[key];

    if (isBooleanSettingKey(key)) {
      const parsed = parseBooleanParam(value);
      if (parsed !== undefined) settings[key] = parsed;
    } else if (isChoiceSettingKey(key) && typeof value === 'string') {
      CHOICE_SETTINGS[key].apply(settings, value);
    }
  }
}

// The params that reproduce `values`, leaving out every setting at its
// default so the URL stays short (a framed app starts from the defaults).
export function urlSettingParams(
  values: UrlSettingValues
): Record<string, string> {
  const params: Record<string, string> = {};
  for (const key of BOOLEAN_SETTING_KEYS) {
    if (values[key] !== BOOLEAN_SETTING_DEFAULTS[key]) {
      params[key] = String(values[key]);
    }
  }
  for (const key of CHOICE_SETTING_KEYS) {
    if (values[key] !== CHOICE_SETTINGS[key].defaultValue) {
      params[key] = values[key];
    }
  }
  return params;
}
