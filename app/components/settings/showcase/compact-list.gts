import type { TOC } from '@ember/component/template-only';
import { array } from '@ember/helper';
import { Card } from 'frontile/utilities';

export interface SettingsShowcaseCompactListSignature {
  Args: {
    enabled: boolean;
  };
  Element: HTMLDivElement;
}

// A schematic (not real station data) comparing one big landscape card
// against a 2x2 grid of the same card shrunk down, mirroring the big/small
// toggle shared by /nearby and /favorites (a name+time header, then a stat
// pair and a round thumbnail) without rendering real stations. Whichever
// size matches the current preference is highlighted; the other stays dim.
const SettingsShowcaseCompactList: TOC<SettingsShowcaseCompactListSignature> =
  <template>
    <Card
      @variant="soft"
      @density="compact"
      class="flex items-center justify-center gap-3"
      ...attributes
    >
      <div
        class="flex aspect-[3/2] w-28 flex-col justify-between rounded-md bg-surface-card p-2 ring-1 ring-neutral-subtle transition
          {{if @enabled 'opacity-40' 'opacity-100'}}"
      >
        <div class="flex items-start justify-between gap-1">
          <div class="h-2 w-2/3 rounded-full bg-neutral-soft"></div>
          <div class="h-1.5 w-3 rounded-full bg-neutral-soft"></div>
        </div>
        <div class="flex items-end justify-between gap-1">
          <div class="flex flex-col gap-1">
            <div class="h-1.5 w-6 rounded-full bg-neutral-soft"></div>
            <div class="h-1.5 w-6 rounded-full bg-neutral-soft"></div>
          </div>
          <div class="size-5 rounded-full bg-neutral-soft"></div>
        </div>
      </div>

      <div
        class="grid grid-cols-2 gap-1 transition
          {{if @enabled 'opacity-100' 'opacity-40'}}"
      >
        {{#each (array 1 2 3 4)}}
          <div
            class="flex aspect-[3/2] w-13 flex-col justify-between rounded bg-surface-card p-1 ring-1 ring-neutral-subtle"
          >
            <div class="flex items-start justify-between gap-0.5">
              <div class="h-1 w-2/3 rounded-full bg-neutral-soft"></div>
              <div class="h-1 w-1.5 rounded-full bg-neutral-soft"></div>
            </div>
            <div class="flex items-end justify-between gap-0.5">
              <div class="h-1 w-3 rounded-full bg-neutral-soft"></div>
              <div class="size-2.5 rounded-full bg-neutral-soft"></div>
            </div>
          </div>
        {{/each}}
      </div>
    </Card>
  </template>;

export default SettingsShowcaseCompactList;
