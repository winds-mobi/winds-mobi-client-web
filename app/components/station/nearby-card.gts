import type { TOC } from '@ember/component/template-only';
import { Card } from 'frontile/utilities';
import StationActionsMenu from './actions-menu';
import StationHeader from './header';
import StationMeta from './meta';
import StationSummary from './summary';
import type { Station } from 'winds-mobi-client-web/services/store.js';

export interface StationNearbyCardSignature {
  Args: {
    station: Station;
  };
  Blocks: {
    default: [];
  };
  Element: null;
}

const StationNearbyCard: TOC<StationNearbyCardSignature> = <template>
  <Card data-test-nearby-station-card class="overflow-hidden">
    <div class="mb-4">
      <div class="flex min-w-0 items-start justify-between gap-2">
        <h2 class="min-w-0 font-bold text-neutral-bolder">
          <StationHeader @station={{@station}} />
        </h2>
        <div class="shrink-0">
          <StationActionsMenu @station={{@station}} />
        </div>
      </div>
      <StationMeta @station={{@station}} class="mt-1.5" />
    </div>

    <StationSummary @station={{@station}} />
  </Card>
</template>;

export default StationNearbyCard;
