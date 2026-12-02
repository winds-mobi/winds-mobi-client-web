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
  // Buttons: Frontile rounds every size to a full pill and draws the neutral
  // outline in near-black. Here they get a rounded-rectangle shape matching
  // the inputs and cards, and the neutral outline becomes a hairline on the
  // input surface, so the navbar's icon buttons sit beside the search field
  // as quiet tiles rather than black rings.
  button: tv({
    extend: components.button,
    variants: {
      size: {
        xs: 'rounded-md',
        sm: 'rounded-md',
        md: 'rounded-lg',
        lg: 'rounded-lg',
        xl: 'rounded-xl',
        '2xl': 'rounded-xl',
      },
      isInGroup: {
        true: 'first-of-type:rounded-s-lg last-of-type:rounded-e-lg',
      },
    },
    compoundVariants: [
      {
        variant: 'outline',
        color: 'neutral',
        class:
          'border-neutral-soft bg-surface-input text-neutral-strong shadow-xs hover:border-neutral-mild hover:bg-neutral-subtle hover:text-neutral-bolder active:border-neutral-mild active:bg-neutral-muted active:text-neutral-bolder',
      },
    ],
  }) as unknown as typeof components.button,

  // Segmented controls (Settings) follow the same shape as the buttons.
  segmentedControl: tv({
    extend: components.segmentedControl,
    slots: {
      base: 'rounded-lg',
      indicator: 'rounded-md',
      item: 'rounded-md',
    },
  }) as unknown as typeof components.segmentedControl,

  popover: tv({
    extend: components.popover,
    base: 'border-slate-300 shadow-lg',
  }) as unknown as typeof components.popover,
});
