import { useStyles, registerCustomStyles, tv } from '@frontile/theme';

const components = useStyles();

// App-wide overrides of Frontile's default theme (see Frontile's
// docs/theming/component-styles.md).
registerCustomStyles({
  // Popovers (dropdown menus, select/autocomplete lists) float over the map
  // and the white station panel. The stock hairline border on a white
  // surface barely separates them from either, so give them a firmer edge
  // and a shadow that lifts them off the page.
  //
  // The cast: registerCustomStyles is typed as Partial<typeof components>,
  // which pins each slot to its default class string as a literal type, so
  // any override at all -- including Frontile's own documented extend
  // pattern -- fails to typecheck without it (josemarluedke/frontile#684,
  // fixed by #688; drop the cast once that ships).
  popover: tv({
    extend: components.popover,
    base: 'border-slate-300 shadow-lg',
  }) as unknown as typeof components.popover,
});
