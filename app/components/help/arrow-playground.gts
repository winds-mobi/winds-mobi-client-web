import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import { concat } from '@ember/helper';
import { on } from '@ember/modifier';
import { guidFor } from '@ember/object/internals';
import { t, type IntlService } from 'ember-intl';
import { SegmentedControl } from 'frontile/buttons';
import { Label, Switch } from 'frontile/forms';
import { Card } from 'frontile/utilities';
import azimuthToCardinal from 'winds-mobi-client-web/helpers/azimuth-to-cardinal';
import HelpSettingsLink from 'winds-mobi-client-web/components/help/settings-link';
import SettingsWindArrow from 'winds-mobi-client-web/components/settings/wind-arrow';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import {
  ARROW_STYLES,
  barbFeathers,
  type ArrowStyle,
} from 'winds-mobi-client-web/utils/arrow-style';
import {
  colourForWindReading,
  scaleForReadingAge,
} from 'winds-mobi-client-web/utils/station-arrow';

export interface HelpArrowPlaygroundSignature {
  Element: HTMLDivElement;
}

const MINUTE = 60 * 1000;
const KMH_PER_KNOT = 1.852;

// The reading ages the age slider steps through: the shrink happens within
// the first 30 minutes, and the last step is past the day after which a
// reading turns grey.
const AGE_STEPS_MINUTES = [0, 5, 10, 15, 20, 30, 60, 180, 2 * 24 * 60];

const STALE_AGE_MINUTES = 24 * 60;

function inputValue(event: Event): number {
  return Number((event.target as HTMLInputElement).value);
}

// An arrow visitors can play with: every property of a station's reading and
// every display setting that changes how it's drawn has a control, and the
// legend beside it explains what the arrow shows right now. The controls are
// local to this page and never change the visitor's own settings.
export default class HelpArrowPlayground extends Component<HelpArrowPlaygroundSignature> {
  @service declare settings: SettingsService;
  @service declare intl: IntlService;

  id = guidFor(this);
  styles = ARROW_STYLES;
  ageStepMax = AGE_STEPS_MINUTES.length - 1;

  // Unset until the visitor picks one here; until then each of these shows
  // the visitor's own setting.
  @tracked styleChoice?: ArrowStyle;
  @tracked highlightGustsChoice?: boolean;
  @tracked shrinkOldDataChoice?: boolean;
  @tracked direction = 225;
  @tracked speed = 19;
  @tracked gustsInput = 32;
  @tracked isPeak = false;
  @tracked ageStep = 0;

  get style(): ArrowStyle {
    return this.styleChoice ?? this.settings.arrowStyle;
  }

  get highlightGusts(): boolean {
    return this.highlightGustsChoice ?? this.settings.showGustsOutline;
  }

  get shrinkOldData(): boolean {
    return this.shrinkOldDataChoice ?? this.settings.shrinkOldData;
  }

  // Each slider only matters to the arrow while its setting is on.
  get gustsSliderDisabled(): boolean {
    return !this.highlightGusts;
  }

  get ageSliderDisabled(): boolean {
    return !this.shrinkOldData;
  }

  // Gusts are never weaker than the average wind.
  get gusts(): number {
    return Math.max(this.gustsInput, this.speed);
  }

  get ageMinutes(): number {
    return AGE_STEPS_MINUTES[this.ageStep] ?? 0;
  }

  get isStale(): boolean {
    return this.ageMinutes > STALE_AGE_MINUTES;
  }

  get timestamp(): number {
    return Date.now() - this.ageMinutes * MINUTE;
  }

  get ageLabel(): string {
    const minutes = this.ageMinutes;
    if (minutes === 0) {
      return this.intl.t('help.arrows.playground.age.now');
    }
    if (this.isStale) {
      return this.intl.t('help.arrows.playground.age.stale');
    }
    if (minutes < 60) {
      return this.intl.t('help.arrows.playground.age.minutes', { minutes });
    }
    return this.intl.t('help.arrows.playground.age.hours', {
      hours: Math.round(minutes / 60),
    });
  }

  get scale(): number {
    return this.shrinkOldData ? scaleForReadingAge(this.timestamp) : 1;
  }

  get scalePercent(): number {
    return Math.round(this.scale * 100);
  }

  get from(): string {
    return azimuthToCardinal(this.direction) ?? '';
  }

  get to(): string {
    return azimuthToCardinal((this.direction + 180) % 360) ?? '';
  }

  // Which translation group describes this station's shape: a mountain
  // ("peak") station or one on flatter ground.
  get stationKind(): 'peak' | 'station' {
    return this.isPeak ? 'peak' : 'station';
  }

  get isBarbs(): boolean {
    return this.style === 'barbs';
  }

  get colour(): string {
    return colourForWindReading(this.speed, this.timestamp);
  }

  get gustsColour(): string {
    return colourForWindReading(this.gusts, this.timestamp);
  }

  // Which of the gusts explanations applies, in the order the arrow decides.
  get gustsCase(): 'off' | 'stale' | 'same' | 'filled' {
    if (!this.highlightGusts) {
      return 'off';
    }
    if (this.isStale) {
      return 'stale';
    }
    return this.gustsColour === this.colour ? 'same' : 'filled';
  }

  get gustsFillCentre(): boolean {
    return this.gustsCase === 'filled';
  }

  get knots(): number {
    return Math.round((this.speed / KMH_PER_KNOT) * 10) / 10;
  }

  get roundedKnots(): number {
    const { pennants, barbs, half } = barbFeathers(this.speed);
    return pennants * 50 + barbs * 10 + (half ? 5 : 0);
  }

  // The feathers drawn, spelled out ("1 flag, 2 long feathers and a short
  // feather"), or a bare line below 5 knots.
  get feathersText(): string {
    const { pennants, barbs, half } = barbFeathers(this.speed);
    const parts: string[] = [];
    if (pennants) {
      parts.push(
        this.intl.t('help.arrows.playground.feathers.pennants', {
          count: pennants,
        })
      );
    }
    if (barbs) {
      parts.push(
        this.intl.t('help.arrows.playground.feathers.barbs', { count: barbs })
      );
    }
    if (half) {
      parts.push(this.intl.t('help.arrows.playground.feathers.half'));
    }
    if (parts.length === 0) {
      return this.intl.t('help.arrows.playground.feathers.none');
    }
    return new Intl.ListFormat(this.intl.primaryLocale, {
      type: 'conjunction',
    }).format(parts);
  }

  get sizeCase(): 'off' | 'fresh' | 'shrunk' {
    if (!this.shrinkOldData) {
      return 'off';
    }
    return this.scale === 1 ? 'fresh' : 'shrunk';
  }

  selectStyle = (style: ArrowStyle): void => {
    this.styleChoice = style;
  };

  setDirection = (event: Event): void => {
    this.direction = inputValue(event);
  };

  setSpeed = (event: Event): void => {
    this.speed = inputValue(event);
  };

  setGusts = (event: Event): void => {
    this.gustsInput = inputValue(event);
  };

  setAge = (event: Event): void => {
    this.ageStep = inputValue(event);
  };

  setPeak = (value: boolean): void => {
    this.isPeak = value;
  };

  setHighlightGusts = (value: boolean): void => {
    this.highlightGustsChoice = value;
  };

  setShrinkOldData = (value: boolean): void => {
    this.shrinkOldDataChoice = value;
  };

  <template>
    <div
      class="grid grid-cols-1 items-start gap-4 lg:grid-cols-2"
      data-test-help-arrow-playground
      ...attributes
    >
      <Card @variant="soft" @density="compact" class="grid min-w-0 gap-4">
        <div
          class="grid h-56 place-items-center rounded-lg bg-surface-canvas ring-1 ring-neutral-subtle"
        >
          <SettingsWindArrow
            class="size-44"
            data-test-playground-arrow
            @style={{this.style}}
            @direction={{this.direction}}
            @speed={{this.speed}}
            @gusts={{this.gusts}}
            @isPeak={{this.isPeak}}
            @timestamp={{this.timestamp}}
            @scale={{this.scale}}
            @showGusts={{this.highlightGusts}}
          />
        </div>

        <div class="grid gap-2">
          <Label id="{{this.id}}-style">
            {{t "settings.arrowStyle.label"}}
          </Label>
          <SegmentedControl
            @value={{this.style}}
            @onChange={{this.selectStyle}}
            @isFullWidth={{true}}
            @size="sm"
            aria-labelledby="{{this.id}}-style"
            data-test-playground="style"
            as |Ctl|
          >
            {{#each this.styles as |style|}}
              <Ctl.Item @value={{style}} data-test-playground-style={{style}}>
                {{t (concat "settings.arrowStyle.styles." style)}}
              </Ctl.Item>
            {{/each}}
          </SegmentedControl>
        </div>

        <div class="grid gap-3">
          <Switch
            data-test-playground="peak"
            @isSelected={{this.isPeak}}
            @onChange={{this.setPeak}}
            @label={{t "help.arrows.playground.controls.peak"}}
          />
          <Switch
            data-test-playground="highlightGusts"
            @isSelected={{this.highlightGusts}}
            @onChange={{this.setHighlightGusts}}
            @label={{t "settings.showGustsOutline.label"}}
          />
          <Switch
            data-test-playground="shrinkOldData"
            @isSelected={{this.shrinkOldData}}
            @onChange={{this.setShrinkOldData}}
            @label={{t "settings.shrinkOldData.label"}}
          />
        </div>

        <div class="grid gap-1">
          <div class="flex items-baseline justify-between gap-2">
            <Label for="{{this.id}}-direction">
              {{t "help.arrows.playground.controls.direction"}}
            </Label>
            <span class="text-sm tabular-nums text-neutral-firm">
              {{this.from}}
              ·
              {{this.direction}}°
            </span>
          </div>
          <input
            id="{{this.id}}-direction"
            type="range"
            min="0"
            max="355"
            step="5"
            value={{this.direction}}
            class="w-full accent-primary disabled:cursor-not-allowed disabled:opacity-40"
            data-test-playground="direction"
            {{on "input" this.setDirection}}
          />
        </div>

        <div class="grid gap-1">
          <div class="flex items-baseline justify-between gap-2">
            <Label for="{{this.id}}-speed">
              {{t "help.arrows.playground.controls.speed"}}
            </Label>
            <span class="text-sm tabular-nums text-neutral-firm">
              {{this.speed}}
              km/h
            </span>
          </div>
          <input
            id="{{this.id}}-speed"
            type="range"
            min="0"
            max="120"
            step="1"
            value={{this.speed}}
            class="w-full accent-primary disabled:cursor-not-allowed disabled:opacity-40"
            data-test-playground="speed"
            {{on "input" this.setSpeed}}
          />
        </div>

        <div class="grid gap-1">
          <div
            class="flex items-baseline justify-between gap-2
              {{if this.gustsSliderDisabled 'opacity-40'}}"
          >
            <Label for="{{this.id}}-gusts">
              {{t "help.arrows.playground.controls.gusts"}}
            </Label>
            <span class="text-sm tabular-nums text-neutral-firm">
              {{this.gusts}}
              km/h
            </span>
          </div>
          <input
            id="{{this.id}}-gusts"
            type="range"
            min="0"
            max="150"
            step="1"
            value={{this.gusts}}
            class="w-full accent-primary disabled:cursor-not-allowed disabled:opacity-40"
            disabled={{this.gustsSliderDisabled}}
            data-test-playground="gusts"
            {{on "input" this.setGusts}}
          />
        </div>

        <div class="grid gap-1">
          <div
            class="flex items-baseline justify-between gap-2
              {{if this.ageSliderDisabled 'opacity-40'}}"
          >
            <Label for="{{this.id}}-age">
              {{t "help.arrows.playground.controls.age"}}
            </Label>
            <span class="text-sm tabular-nums text-neutral-firm">
              {{this.ageLabel}}
            </span>
          </div>
          <input
            id="{{this.id}}-age"
            type="range"
            min="0"
            max={{this.ageStepMax}}
            step="1"
            value={{this.ageStep}}
            class="w-full accent-primary disabled:cursor-not-allowed disabled:opacity-40"
            disabled={{this.ageSliderDisabled}}
            data-test-playground="age"
            {{on "input" this.setAge}}
          />
        </div>

      </Card>

      <dl
        class="grid gap-3 text-sm leading-6 text-neutral-strong"
        data-test-playground-legend
      >
        <Card @variant="soft" @density="compact">
          <dt class="font-semibold text-neutral-bolder">
            {{t "help.arrows.playground.legend.direction"}}
          </dt>
          <dd data-test-playground-explain="direction">
            {{#if this.isBarbs}}
              {{t
                "help.arrows.playground.explain.direction.barbs"
                from=this.from
                degrees=this.direction
              }}
            {{else}}
              {{t
                "help.arrows.playground.explain.direction.arrows"
                from=this.from
                to=this.to
                degrees=this.direction
              }}
            {{/if}}
          </dd>
        </Card>

        <Card @variant="soft" @density="compact">
          <dt class="font-semibold text-neutral-bolder">
            {{t "help.arrows.playground.legend.colour"}}
          </dt>
          <dd
            class="flex items-start gap-2"
            data-test-playground-explain="colour"
          >
            <svg
              aria-hidden="true"
              class="mt-1.5 size-3 shrink-0"
              viewBox="0 0 12 12"
            ><circle
                cx="6"
                cy="6"
                r="5.5"
                fill={{this.colour}}
                stroke="rgb(0 0 0 / 0.1)"
              /></svg>
            <span>
              {{#if this.isStale}}
                {{t "help.arrows.playground.explain.colour.stale"}}
              {{else}}
                {{t
                  "help.arrows.playground.explain.colour.fresh"
                  speed=this.speed
                }}
              {{/if}}
            </span>
          </dd>
        </Card>

        <Card @variant="soft" @density="compact">
          <dt class="font-semibold text-neutral-bolder">
            {{t "help.arrows.playground.legend.shape"}}
          </dt>
          <dd data-test-playground-explain="shape">
            {{t
              (concat
                "help.arrows.playground.explain."
                this.stationKind
                "."
                this.style
              )
            }}
            {{t "help.arrows.playground.setIn"}}
            <HelpSettingsLink @section="arrowStyle" />.
          </dd>
        </Card>

        <Card @variant="soft" @density="compact">
          <dt class="font-semibold text-neutral-bolder">
            {{t "help.arrows.playground.legend.gusts"}}
          </dt>
          <dd
            class="flex items-start gap-2"
            data-test-playground-explain="gusts"
          >
            {{#if this.gustsFillCentre}}
              <svg
                aria-hidden="true"
                class="mt-1.5 size-3 shrink-0"
                viewBox="0 0 12 12"
              ><circle
                  cx="6"
                  cy="6"
                  r="5.5"
                  fill={{this.gustsColour}}
                  stroke="rgb(0 0 0 / 0.1)"
                /></svg>
            {{/if}}
            <span>
              {{t
                (concat
                  "help.arrows.playground.explain.gusts."
                  this.gustsCase
                  (if this.isBarbs "Barbs" "")
                )
                gusts=this.gusts
              }}
              {{t "help.arrows.playground.setIn"}}
              <HelpSettingsLink @section="showGustsOutline" />.
            </span>
          </dd>
        </Card>

        {{#if this.isBarbs}}
          <Card @variant="soft" @density="compact">
            <dt class="font-semibold text-neutral-bolder">
              {{t "help.arrows.playground.legend.feathers"}}
            </dt>
            <dd data-test-playground-explain="feathers">
              {{t
                "help.arrows.playground.explain.feathers"
                speed=this.speed
                knots=this.knots
                rounded=this.roundedKnots
                feathers=this.feathersText
              }}
            </dd>
          </Card>
        {{/if}}

        <Card @variant="soft" @density="compact">
          <dt class="font-semibold text-neutral-bolder">
            {{t "help.arrows.playground.legend.size"}}
          </dt>
          <dd data-test-playground-explain="size">
            {{t
              (concat "help.arrows.playground.explain.size." this.sizeCase)
              percent=this.scalePercent
            }}
            {{t "help.arrows.playground.explain.size.zoom"}}
            {{t "help.arrows.playground.setIn"}}
            <HelpSettingsLink @section="shrinkOldData" />.
          </dd>
        </Card>
      </dl>
    </div>
  </template>
}
