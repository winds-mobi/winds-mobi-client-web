import { module, test } from 'qunit';
import { clearRender, find, render } from '@ember/test-helpers';
import { Drawer } from 'frontile/overlays';
import { setupRenderingTest } from 'winds-mobi-client-web/tests/helpers';
import { stationPanelExtent } from 'winds-mobi-client-web/utils/station-panel-size';

// The station panel as a bottom sheet takes its height from app.css's
// `.drawer--vertical-*` override (#217), and the map's padding from
// `stationPanelExtent`, which mirrors it. This renders a real bottom Drawer at
// each size so the two can't drift apart.
module('Integration | station panel bottom-sheet sizes', function (hooks) {
  setupRenderingTest(hooks);

  test('each size is a distinct height, matching the map padding arithmetic', async function (assert) {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
    const heights: number[] = [];
    const noop = () => {};

    for (const size of sizes) {
      await render(
        <template>
          <Drawer
            @isOpen={{true}}
            @onClose={{noop}}
            @placement="bottom"
            @size={{size}}
            @disableTransitions={{true}}
            data-test-sheet
          />
        </template>
      );

      // getComputedStyle resolves min()/clamp() and svh to px, unaffected by
      // the test container's zoom. The test browser has no toolbars, so svh
      // is the window's height.
      const sheet = find('[data-test-sheet]') as HTMLElement;
      const height = parseFloat(getComputedStyle(sheet).maxHeight);
      heights.push(height);

      assert.true(
        Math.abs(height - stationPanelExtent(size, window.innerHeight, false)) <
          1,
        `${size}: the CSS height (${height}px) matches stationPanelExtent`
      );

      await clearRender();
    }

    for (let i = 1; i < sizes.length; i++) {
      assert.true(
        heights[i]! > heights[i - 1]!,
        `${sizes[i]} (${heights[i]}px) is taller than ${sizes[i - 1]} (${heights[i - 1]}px)`
      );
    }
  });
});
