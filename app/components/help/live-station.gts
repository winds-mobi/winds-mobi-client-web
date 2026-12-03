import Component from '@glimmer/component';
import { cached } from '@glimmer/tracking';
import { service } from '@ember/service';
import { Request } from '@warp-drive/ember';
import { t } from 'ember-intl';
import { Alert } from 'frontile/status';
import { Card } from 'frontile/utilities';
import { findRecord } from 'winds-mobi-client-web/builders/station';
import type {
  Station,
  StoreService,
} from 'winds-mobi-client-web/services/store.js';
import StationAir from 'winds-mobi-client-web/components/station/air';
import StationActionsMenu from 'winds-mobi-client-web/components/station/actions-menu';
import StationHeader from 'winds-mobi-client-web/components/station/header';
import StationMeta from 'winds-mobi-client-web/components/station/meta';
import StationSummary from 'winds-mobi-client-web/components/station/summary';
import StationWind from 'winds-mobi-client-web/components/station/wind';

export interface HelpLiveStationSignature {
  Args: {
    stationId: string;
  };
  Blocks: {
    default: [];
  };
  Element: null;
}

export default class HelpLiveStation extends Component<HelpLiveStationSignature> {
  @service declare store: StoreService;

  @cached
  get stationRequest() {
    return this.store.request<{ data: Station }>(
      findRecord<Station>('station', this.args.stationId)
    );
  }

  <template>
    <Request
      @request={{this.stationRequest}}
      @autorefresh="invalid"
      @autorefreshBehavior="refresh"
    >
      <:content as |result|>
        <div class="grid gap-4">
          <Card @density="compact">
            <div class="flex min-w-0 items-start justify-between gap-2">
              <StationHeader @station={{result.data}} />
              <div class="shrink-0">
                <StationActionsMenu @station={{result.data}} />
              </div>
            </div>
            <StationMeta @station={{result.data}} class="mt-1.5" />
          </Card>

          <div
            class="rounded-xl border border-neutral-subtle bg-neutral-subtle p-3"
          >
            <div class="grid gap-4">
              <StationSummary @station={{result.data}} />
              <StationWind @stationId={{result.data.id}} />
              <StationAir @stationId={{result.data.id}} />
            </div>
          </div>
        </div>
      </:content>

      <:loading>
        <Alert @status="neutral" @title={{t "help.liveStation.loading"}} />
      </:loading>

      <:error>
        <Alert @status="danger" @title={{t "help.liveStation.requestError"}} />
      </:error>
    </Request>
  </template>
}
