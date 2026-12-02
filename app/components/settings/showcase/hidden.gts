import type { TOC } from '@ember/component/template-only';
import Eye from 'ember-phosphor-icons/components/ph-eye';
import { Card } from 'frontile/utilities';

export interface SettingsShowcaseHiddenSignature {
  Args: {
    enabled: boolean;
  };
  Element: HTMLDivElement;
}

// A mini station-header mock: the hide button appears next to the name exactly
// as it does on a real station panel (see app/components/station/index.gts),
// only when enabled.
const SettingsShowcaseHidden: TOC<SettingsShowcaseHiddenSignature> = <template>
  <Card
    @variant="soft"
    @density="compact"
    class="flex items-center justify-between gap-2"
    ...attributes
  >
    <span class="text-sm font-semibold text-neutral-bolder">SLF-PMA2</span>
    {{#if @enabled}}
      <Eye @size={{20}} @weight="regular" class="text-neutral-firm" />
    {{/if}}
  </Card>
</template>;

export default SettingsShowcaseHidden;
