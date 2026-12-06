import { concat } from '@ember/helper';
import { t } from 'ember-intl';
import { Card } from 'frontile/utilities';
import HelpSettingsLink from 'winds-mobi-client-web/components/help/settings-link';
import SettingsWindArrow from 'winds-mobi-client-web/components/settings/wind-arrow';
import type { ArrowStyle } from 'winds-mobi-client-web/utils/arrow-style';

interface ArrowSample {
  titleKey: string;
  descriptionKey: string;
  speed: number;
  gusts: number;
  isPeak: boolean;
  showGusts: boolean;
}

interface StyleLegend {
  style: ArrowStyle;
  // Barbs reach further from the station than arrows, so draw them bigger to
  // keep their feathers readable.
  sizeClass: string;
  samples: ArrowSample[];
}

// Every sample blows from the south-west, so only the feature it explains
// differs between neighbours.
const DIRECTION = 225;

// The station-type and gusts samples every style has, each explained in that
// style's own words.
function stationSamples(style: ArrowStyle): ArrowSample[] {
  return [
    { key: 'station', speed: 19, gusts: 19, isPeak: false, showGusts: false },
    { key: 'peak', speed: 19, gusts: 19, isPeak: true, showGusts: false },
    { key: 'gusts', speed: 19, gusts: 50, isPeak: false, showGusts: true },
  ].map(({ key, ...reading }) => ({
    ...reading,
    titleKey: `help.arrows.samples.${key}.title`,
    descriptionKey: `help.arrows.samples.${key}.${style}`,
  }));
}

// Speeds in km/h that round to 0, 5, 10, 25 and 50 knots.
const BARB_SPEED_SAMPLES: ArrowSample[] = [
  { key: 'calm', speed: 0 },
  { key: 'halfBarb', speed: 9 },
  { key: 'fullBarb', speed: 19 },
  { key: 'mixedBarbs', speed: 46 },
  { key: 'pennant', speed: 93 },
].map(({ key, speed }) => ({
  speed,
  gusts: speed,
  isPeak: false,
  showGusts: false,
  titleKey: `help.arrows.samples.${key}.title`,
  descriptionKey: `help.arrows.samples.${key}.description`,
}));

const LEGENDS: StyleLegend[] = [
  { style: 'modern', sizeClass: 'size-16', samples: stationSamples('modern') },
  {
    style: 'classic',
    sizeClass: 'size-16',
    samples: stationSamples('classic'),
  },
  {
    style: 'barbs',
    sizeClass: 'size-20',
    samples: [...stationSamples('barbs'), ...BARB_SPEED_SAMPLES],
  },
];

// What each part of a station arrow means, for every Arrow style, drawn with
// the same component the Settings previews and compact cards use.
<template>
  <div class="grid gap-4" data-test-help-arrow-legend>
    <ul class="grid list-disc gap-1 pl-5 text-sm leading-6 text-neutral-firm">
      <li>{{t "help.arrows.common.direction"}}</li>
      <li>{{t "help.arrows.common.colour"}}</li>
      <li>{{t "help.arrows.common.stale"}}</li>
      <li>
        {{t "help.arrows.common.size"}}
        <HelpSettingsLink @setting="settings.shrinkOldData.label" />.
      </li>
    </ul>

    <div class="grid items-start gap-3 md:grid-cols-3">
      {{#each LEGENDS as |legend|}}
        <Card
          @variant="soft"
          @density="compact"
          data-test-help-arrow-style={{legend.style}}
        >
          <h3 class="font-semibold text-neutral-bolder">
            {{t (concat "settings.arrowStyle.styles." legend.style)}}
          </h3>
          <p class="mt-1 text-sm leading-6 text-neutral-firm">
            {{t (concat "help.arrows.styles." legend.style)}}
          </p>
          <ul class="mt-3 grid gap-3">
            {{#each legend.samples as |sample|}}
              <li class="flex items-center gap-3">
                <SettingsWindArrow
                  class="shrink-0 {{legend.sizeClass}}"
                  @style={{legend.style}}
                  @direction={{DIRECTION}}
                  @speed={{sample.speed}}
                  @gusts={{sample.gusts}}
                  @isPeak={{sample.isPeak}}
                  @showGusts={{sample.showGusts}}
                />
                <p class="text-sm leading-5">
                  <span class="block font-medium text-neutral-bolder">
                    {{t sample.titleKey}}
                  </span>
                  <span class="block text-neutral-firm">
                    {{t sample.descriptionKey}}
                    {{#if sample.showGusts}}
                      {{t "help.arrows.turnOffIn"}}
                      <HelpSettingsLink
                        @setting="settings.showGustsOutline.label"
                      />.
                    {{/if}}
                  </span>
                </p>
              </li>
            {{/each}}
          </ul>
        </Card>
      {{/each}}
    </div>
  </div>
</template>
