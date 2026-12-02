import { useStyles, registerCustomStyles, tv } from '@frontile/theme';

const components = useStyles();

// App-wide overrides of Frontile's default theme (see Frontile's
// docs/theming/component-styles.md).
registerCustomStyles({
  // Popovers (dropdown menus, select/autocomplete lists) float over the map
  // and the white station panel. The stock hairline border on a white
  // surface barely separates them from either, so give them a firmer edge
  // and a shadow that lifts them off the page.
  popover: tv({
    extend: components.popover,
    base: 'border-neutral-soft shadow-lg',
  }),
});
