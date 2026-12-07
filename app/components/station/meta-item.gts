import type { TOC } from '@ember/component/template-only';
import type { IconComponent } from 'winds-mobi-client-web/utils/icon-component';

export interface StationMetaItemSignature {
  Args: {
    icon?: IconComponent;
    label: string;
  };
  Blocks: {
    default: [];
  };
  Element: HTMLElement;
}

const StationMetaItem: TOC<StationMetaItemSignature> = <template>
  {{! A readout: a theme can set it in its own face (see the theme tokens
    in app/theme.ts). }}
  <div
    class="flex items-center gap-1.5 font-[family-name:var(--font-readout)] [font-size-adjust:var(--readout-adjust,none)]"
  >
    <dt class="sr-only">{{@label}}</dt>
    <dd class="m-0 inline-flex items-center gap-1.5" ...attributes>
      {{#if @icon}}
        <@icon
          @size={{14}}
          class="text-[color:var(--readout-icon,var(--color-neutral-firm))]"
        />
      {{/if}}
      {{yield}}
    </dd>
  </div>
</template>;

export default StationMetaItem;
