import type { TOC } from '@ember/component/template-only';
import { Card } from 'frontile/utilities';
export interface StationSectionCardSignature {
  Args: {
    title: string;
    titleClass?: string;
  };
  Blocks: {
    default: [];
  };
  Element: HTMLDivElement;
}

const StationSectionCard: TOC<StationSectionCardSignature> = <template>
  <Card @density="compact" class="flex h-full flex-col" ...attributes>
    <p
      class="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-firm md:text-xs md:tracking-[0.14em]
        {{@titleClass}}"
    >
      {{@title}}
    </p>

    <div class="mt-2 flex-1 md:mt-3">
      {{yield}}
    </div>
  </Card>
</template>;

export default StationSectionCard;
