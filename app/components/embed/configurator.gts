import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { concat, fn } from '@ember/helper';
import { htmlSafe, type SafeString } from '@ember/template';
import { trackedObject } from '@ember/reactive/collections';
import { t } from 'ember-intl';
import { task, timeout } from 'ember-concurrency';
import { modifier } from 'ember-modifier';
import { Button, SegmentedControl } from 'frontile/buttons';
import { Alert } from 'frontile/status';
import { Divider } from 'frontile/utilities';
import { Input, NativeSelect, Switch } from 'frontile/forms';
import StationSectionCard from 'winds-mobi-client-web/components/station/section-card';
import {
  BETA_FEATURE_KEYS,
  BOOLEAN_SETTING_DEFAULTS,
  BOOLEAN_SETTING_KEYS,
} from 'winds-mobi-client-web/services/settings';
import {
  DEFAULT_MAP_LAT,
  DEFAULT_MAP_LNG,
  DEFAULT_MAP_ZOOM,
} from 'winds-mobi-client-web/utils/map-view';
import {
  CHOICE_SETTINGS,
  CHOICE_SETTING_KEYS,
  defaultUrlSettingValues,
  urlSettingParams,
  type ChoiceSettingKey,
} from 'winds-mobi-client-web/utils/url-settings';
import type { BooleanSettingKey } from 'winds-mobi-client-web/services/settings';

const WIDTH_UNITS = ['%', 'px'] as const;
type WidthUnit = (typeof WIDTH_UNITS)[number];

const DEFAULT_WIDTH = { '%': 100, px: 800 } as const;
const DEFAULT_HEIGHT = 500;

function positiveNumber(value: string, fallback: number): number {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function numberOr(value: string, fallback: number): number {
  const number = Number(value);
  return value.trim() !== '' && Number.isFinite(number) ? number : fallback;
}

function escapeAttribute(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;');
}

// Keeps the preview <iframe> in `onFrame` while it's mounted, so "Use the
// preview's view" can read where the visitor panned it to.
const registerFrame = modifier(
  (
    element: HTMLIFrameElement,
    [onFrame]: [(frame?: HTMLIFrameElement) => void]
  ) => {
    onFrame(element);
    return () => onFrame(undefined);
  }
);

// The /embed page (#263): pick a map view, an optional station, whether the
// menu shows, the iframe's size and any setting, and get a live preview and
// an <iframe> snippet to paste into another site. Everything the snippet
// carries is a plain URL of this app: map view and station as usual, settings
// as one-off params (utils/url-settings.ts) and `menu=false`. The size goes
// into the iframe's own `style` in plain CSS, since the embedding site may not
// use Tailwind.
export default class EmbedConfigurator extends Component {
  // The beta master toggle and the features it reveals get their own card,
  // as on the Settings page; every other preference is listed here.
  booleanKeys = BOOLEAN_SETTING_KEYS.filter(
    (key) =>
      key !== 'betaFeaturesEnabled' &&
      !(BETA_FEATURE_KEYS as readonly string[]).includes(key)
  );
  betaFeatureKeys = BETA_FEATURE_KEYS;
  choiceRows = CHOICE_SETTING_KEYS.map((key) => ({
    key,
    ...CHOICE_SETTINGS[key],
  }));
  widthUnits = WIDTH_UNITS;

  settingValues = trackedObject(defaultUrlSettingValues());

  @tracked longitude = String(DEFAULT_MAP_LNG);
  @tracked latitude = String(DEFAULT_MAP_LAT);
  @tracked zoom = String(DEFAULT_MAP_ZOOM);
  @tracked stationId = '';
  @tracked site = '';
  @tracked showMenu = false;
  @tracked width = String(DEFAULT_WIDTH['%']);
  @tracked widthUnit: WidthUnit = '%';
  @tracked height = String(DEFAULT_HEIGHT);
  @tracked previewFrame?: HTMLIFrameElement;

  get path(): string {
    const stationId = this.stationId.trim();
    return stationId ? `/map/${encodeURIComponent(stationId)}` : '/map';
  }

  get queryString(): string {
    const params = new URLSearchParams({
      longitude: String(numberOr(this.longitude, DEFAULT_MAP_LNG)),
      latitude: String(numberOr(this.latitude, DEFAULT_MAP_LAT)),
      zoom: String(numberOr(this.zoom, DEFAULT_MAP_ZOOM)),
      ...urlSettingParams(this.settingValues),
    });
    if (!this.showMenu) {
      params.set('menu', 'false');
    }
    return params.toString();
  }

  // The preview leaves `site` out, so trying the configurator never counts
  // as calls from the club's website.
  get src(): string {
    return `${window.location.origin}${this.path}?${this.queryString}`;
  }

  get snippetSrc(): string {
    const site = this.site.trim();
    if (!site) return this.src;

    const params = new URLSearchParams(this.queryString);
    params.set('site', site);
    return `${window.location.origin}${this.path}?${params.toString()}`;
  }

  get frameStyle(): string {
    const width = positiveNumber(this.width, DEFAULT_WIDTH[this.widthUnit]);
    const height = positiveNumber(this.height, DEFAULT_HEIGHT);
    return `width: ${width}${this.widthUnit}; max-width: 100%; height: ${height}px; border: 0;`;
  }

  get safeFrameStyle(): SafeString {
    return htmlSafe(this.frameStyle);
  }

  get snippet(): string {
    return `<iframe src="${escapeAttribute(this.snippetSrc)}" style="${this.frameStyle}" title="winds.mobi" loading="lazy"></iframe>`;
  }

  booleanValue = (key: BooleanSettingKey): boolean => this.settingValues[key];

  choiceValue = (key: ChoiceSettingKey): string => this.settingValues[key];

  setBoolean = (key: BooleanSettingKey, value: boolean): void => {
    this.settingValues[key] = value;

    // Beta features only work while beta is on, so turning it off drops them
    // from the snippet too.
    if (key === 'betaFeaturesEnabled' && !value) {
      for (const feature of BETA_FEATURE_KEYS) {
        this.settingValues[feature] = BOOLEAN_SETTING_DEFAULTS[feature];
      }
    }
  };

  setChoice = (key: ChoiceSettingKey, value: string | null): void => {
    if (
      value &&
      (CHOICE_SETTINGS[key].options as readonly string[]).includes(value)
    ) {
      this.settingValues[key] = value;
    }
  };

  setLongitude = (value: string): void => {
    this.longitude = value;
  };

  setLatitude = (value: string): void => {
    this.latitude = value;
  };

  setZoom = (value: string): void => {
    this.zoom = value;
  };

  setStationId = (value: string): void => {
    this.stationId = value;
  };

  setSite = (value: string): void => {
    this.site = value;
  };

  setShowMenu = (value: boolean): void => {
    this.showMenu = value;
  };

  setWidth = (value: string): void => {
    this.width = value;
  };

  setWidthUnit = (unit: string): void => {
    if (unit === '%' || unit === 'px') {
      this.widthUnit = unit;
      this.width = String(DEFAULT_WIDTH[unit]);
    }
  };

  setHeight = (value: string): void => {
    this.height = value;
  };

  setPreviewFrame = (frame?: HTMLIFrameElement): void => {
    this.previewFrame = frame;
  };

  // Copies where the visitor panned and zoomed the preview, and the station
  // open in it, into the form: the preview is this same app, so its URL says.
  usePreviewView = (): void => {
    const location = this.previewFrame?.contentWindow?.location;
    if (!location) return;

    const params = new URLSearchParams(location.search);
    const longitude = Number(params.get('longitude') ?? DEFAULT_MAP_LNG);
    const latitude = Number(params.get('latitude') ?? DEFAULT_MAP_LAT);
    const zoom = Number(params.get('zoom') ?? DEFAULT_MAP_ZOOM);

    this.longitude = String(Math.round(longitude * 10_000) / 10_000);
    this.latitude = String(Math.round(latitude * 10_000) / 10_000);
    this.zoom = String(Math.round(zoom * 100) / 100);

    const station = /^\/map\/([^/]+)/.exec(location.pathname)?.[1];
    this.stationId = station ? decodeURIComponent(station) : '';
  };

  copySnippet = task({ restartable: true }, async () => {
    await navigator.clipboard.writeText(this.snippet);
    await timeout(2000);
  });

  copy = (): void => {
    void this.copySnippet.perform();
  };

  <template>
    <div
      class="grid gap-4 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start"
    >
      <div class="grid gap-3 sm:gap-4">
        <StationSectionCard @title={{t "embed.site.title"}}>
          <Input
            @label={{t "embed.site.label"}}
            @description={{t "embed.site.description"}}
            @type="url"
            @value={{this.site}}
            @onInput={{this.setSite}}
            placeholder="https://your-club.example"
            data-test-embed-site
          />
        </StationSectionCard>

        <StationSectionCard @title={{t "embed.map.title"}}>
          <div class="grid gap-3">
            <div class="grid grid-cols-3 gap-2">
              <Input
                @label={{t "embed.map.latitude"}}
                @type="number"
                @value={{this.latitude}}
                @onInput={{this.setLatitude}}
                data-test-embed-latitude
              />
              <Input
                @label={{t "embed.map.longitude"}}
                @type="number"
                @value={{this.longitude}}
                @onInput={{this.setLongitude}}
                data-test-embed-longitude
              />
              <Input
                @label={{t "embed.map.zoom"}}
                @type="number"
                @value={{this.zoom}}
                @onInput={{this.setZoom}}
                data-test-embed-zoom
              />
            </div>
            <Input
              @label={{t "embed.map.station"}}
              @value={{this.stationId}}
              @onInput={{this.setStationId}}
              data-test-embed-station
            />
            <div>
              <Button
                @variant="outline"
                @size="sm"
                @onPress={{this.usePreviewView}}
                data-test-embed-use-preview-view
              >
                {{t "embed.map.usePreviewView"}}
              </Button>
            </div>
          </div>
        </StationSectionCard>

        <StationSectionCard @title={{t "embed.layout.title"}}>
          <div class="grid gap-3">
            <Switch
              @label={{t "embed.layout.showMenu.label"}}
              @description={{t "embed.layout.showMenu.description"}}
              @isSelected={{this.showMenu}}
              @onChange={{this.setShowMenu}}
              data-test-embed-show-menu
            />
            <div class="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
              <Input
                @label={{t "embed.layout.width"}}
                @type="number"
                @value={{this.width}}
                @onInput={{this.setWidth}}
                data-test-embed-width
              />
              <SegmentedControl
                @value={{this.widthUnit}}
                @onChange={{this.setWidthUnit}}
                aria-label={{t "embed.layout.widthUnit"}}
                data-test-embed-width-unit
                as |Ctl|
              >
                {{#each this.widthUnits as |unit|}}
                  <Ctl.Item @value={{unit}}>{{unit}}</Ctl.Item>
                {{/each}}
              </SegmentedControl>
            </div>
            <Input
              @label={{t "embed.layout.height"}}
              @type="number"
              @value={{this.height}}
              @onInput={{this.setHeight}}
              data-test-embed-height
            />
          </div>
        </StationSectionCard>

        <StationSectionCard @title={{t "embed.settings.title"}}>
          <div class="grid gap-3">
            <p class="text-sm text-neutral-firm">
              {{t "embed.settings.description"}}
            </p>
            {{#each this.choiceRows as |row|}}
              <NativeSelect
                @label={{t row.labelKey}}
                @selectedKey={{this.choiceValue row.key}}
                @onSelectionChange={{fn this.setChoice row.key}}
                data-test-embed-setting={{row.key}}
                as |l|
              >
                {{#each row.options as |option|}}
                  <l.Item @key={{option}}>
                    {{t (concat row.translationPrefix "." option)}}
                  </l.Item>
                {{/each}}
              </NativeSelect>
            {{/each}}
            {{#each this.booleanKeys as |key|}}
              <Switch
                @label={{t (concat "settings." key ".label")}}
                @isSelected={{this.booleanValue key}}
                @onChange={{fn this.setBoolean key}}
                data-test-embed-setting={{key}}
              />
            {{/each}}
          </div>
        </StationSectionCard>

        <StationSectionCard
          @title={{t "settings.betaFeaturesEnabled.groupLabel"}}
        >
          <div class="grid gap-3">
            <Switch
              @label={{t "settings.betaFeaturesEnabled.label"}}
              @description={{t "settings.betaFeaturesEnabled.description"}}
              @isSelected={{this.booleanValue "betaFeaturesEnabled"}}
              @onChange={{fn this.setBoolean "betaFeaturesEnabled"}}
              data-test-embed-setting="betaFeaturesEnabled"
            />
            <Alert
              @status="warning"
              @title={{t "settings.betaFeaturesEnabled.warning"}}
            />
            {{#if (this.booleanValue "betaFeaturesEnabled")}}
              <Divider />
              {{#each this.betaFeatureKeys as |key|}}
                <Switch
                  @label={{t (concat "settings." key ".label")}}
                  @isSelected={{this.booleanValue key}}
                  @onChange={{fn this.setBoolean key}}
                  data-test-embed-setting={{key}}
                />
              {{else}}
                <p class="text-sm text-neutral-firm">
                  {{t "settings.betaFeaturesEnabled.empty"}}
                </p>
              {{/each}}
            {{/if}}
          </div>
        </StationSectionCard>
      </div>

      <div class="grid gap-3 sm:gap-4 lg:sticky lg:top-4">
        <StationSectionCard @title={{t "embed.preview.title"}}>
          <iframe
            src={{this.src}}
            style={{this.safeFrameStyle}}
            title={{t "embed.preview.frameTitle"}}
            class="block bg-surface-canvas"
            data-test-embed-preview
            {{registerFrame this.setPreviewFrame}}
          ></iframe>
        </StationSectionCard>

        <StationSectionCard @title={{t "embed.code.title"}}>
          <div class="grid gap-2">
            <p class="text-sm text-neutral-firm">
              {{t "embed.code.description"}}
            </p>
            <pre
              class="overflow-x-auto whitespace-pre-wrap break-all rounded-sm bg-neutral-muted p-3 text-xs text-neutral-bolder"
              data-test-embed-snippet
            >{{this.snippet}}</pre>
            <div>
              <Button
                @color="primary"
                @size="sm"
                @onPress={{this.copy}}
                data-test-embed-copy
              >
                {{#if this.copySnippet.isRunning}}
                  {{t "embed.code.copied"}}
                {{else}}
                  {{t "embed.code.copy"}}
                {{/if}}
              </Button>
            </div>
          </div>
        </StationSectionCard>
      </div>
    </div>
  </template>
}
