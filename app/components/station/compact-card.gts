import Component from '@glimmer/component';
import { service } from '@ember/service';
import { formatNumber } from 'ember-intl';
import { t } from 'ember-intl';
import { Card } from 'frontile/utilities';
import Mountains from 'ember-phosphor-icons/components/ph-mountains';
import { windToTextClass } from 'winds-mobi-client-web/helpers/wind-to-colour';
import SettingsWindArrow from 'winds-mobi-client-web/components/settings/wind-arrow';
import StationLink from './link';
import StationMetaItem from './meta-item';
import StationUpdatedMeta from './updated-meta';
import StationWindDirectionThumbnail from './wind-direction-thumbnail';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import type { Station } from 'winds-mobi-client-web/services/store.js';

export interface StationCompactCardSignature {
  Args: {
    station: Station;
  };
  Blocks: {
    default: [];
  };
  Element: HTMLDivElement;
}

export default class StationCompactCard extends Component<StationCompactCardSignature> {
  @service declare settings: SettingsService;

  <template>
    <Card
      @density="compact"
      ...attributes
      class="flex aspect-[3/2] min-h-0 flex-col gap-1 overflow-hidden"
      data-test-nearby-station-card-compact={{@station.id}}
    >
      <div class="flex min-w-0 items-center justify-between gap-2">
        <StationLink
          @station={{@station}}
          class="min-w-0 flex-1 truncate text-sm font-semibold text-neutral-bolder underline decoration-transparent underline-offset-3 transition hover:decoration-neutral-soft"
        />

        <dl class="m-0 shrink-0">
          <StationMetaItem
            @icon={{if @station.isPeak Mountains}}
            @label={{t "station.meta.altitude"}}
            class="text-xs text-neutral-firm"
          >
            <span>{{formatNumber @station.altitude maximumFractionDigits=0}}
              m</span>
          </StationMetaItem>
        </dl>

        <dl class="m-0 shrink-0">
          <StationUpdatedMeta
            @timestamp={{@station.last.timestamp}}
            @isCompact={{true}}
          />
        </dl>
      </div>

      <div class="flex min-h-0 flex-1 gap-3">
        <div
          class="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-1"
        >
          <SettingsWindArrow
            class="aspect-square h-2/3 max-h-2/3 max-w-2/3"
            @direction={{@station.last.direction}}
            @speed={{@station.last.speed}}
            @gusts={{@station.last.gusts}}
            @isPeak={{@station.isPeak}}
            @showGusts={{this.settings.showGustsOutline}}
          />

          <dl class="m-0 flex items-baseline gap-1">
            <dt class="sr-only">{{t "wind.speed"}}</dt>
            <dd
              class="m-0 text-lg font-semibold leading-none
                {{windToTextClass @station.last.speed}}"
            >
              {{formatNumber @station.last.speed format="integer"}}
            </dd>

            <span aria-hidden="true" class="text-neutral-firm">–</span>

            <dt class="sr-only">{{t "wind.gusts"}}</dt>
            <dd
              class="m-0 text-sm font-semibold leading-none
                {{windToTextClass @station.last.gusts}}"
            >
              {{formatNumber @station.last.gusts format="integer"}}
            </dd>

            <dd class="m-0 text-xs text-neutral-firm">km/h</dd>
          </dl>
        </div>

        <div class="flex min-h-0 min-w-0 flex-1 items-center justify-center">
          <StationWindDirectionThumbnail
            @stationId={{@station.id}}
            class="aspect-square h-full max-h-full max-w-full"
          />
        </div>
      </div>
    </Card>
  </template>
}
