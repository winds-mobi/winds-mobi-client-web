import { useStyles, registerCustomStyles, tv } from '@frontile/theme';

const components = useStyles();

// App-wide overrides of Frontile's default theme (see Frontile's
// docs/theming/component-styles.md).
//
// These are the same for every look. Where a look needs more than Frontile's
// own tokens give it (a glow, a gradient fill, uppercase lettering), a class
// reads one of this app's theme tokens with the stock value as its fallback:
// `var(--fill-active, none)`, or the very Frontile token it stands in for (a
// font with no fallback inherits, as stock). Light and Dark set none of them,
// so they look exactly as stock; a look only sets variables (see
// app/styles/themes/eighties.css). No component knows any look by name.
registerCustomStyles({
  // Popovers (dropdown menus, select/autocomplete lists) float over the map
  // and the white station panel. The stock hairline border on a white
  // surface barely separates them from either, so give them a firmer edge
  // and a shadow that lifts them off the page.
  popover: tv({
    extend: components.popover,
    base: 'border-[color:var(--popover-edge,var(--color-neutral-soft))] shadow-lg [filter:var(--glow-active,none)]',
  }),

  // A solid button can be filled with a gradient and glow, an outline one
  // can glow, and any button's lettering can be uppercase.
  button: tv({
    extend: components.button,
    base: '[text-transform:var(--control-case,none)]',
    variants: {
      variant: {
        solid:
          'bg-[image:var(--fill-accent,none)] [filter:var(--glow-active,none)]',
        outline: '[filter:var(--glow-control,none)]',
      },
    },
  }),

  // The selected item's indicator can be a gradient that glows, the track
  // can have an edge, and the lettering can be uppercase.
  segmentedControl: tv({
    extend: components.segmentedControl,
    slots: {
      base: 'ring-1 ring-[color:var(--control-edge,transparent)]',
      indicator:
        'bg-[image:var(--fill-active,none)] [filter:var(--glow-active,none)]',
      item: 'font-[family-name:var(--font-control)] [text-transform:var(--control-case,none)]',
    },
    variants: {
      color: {
        // The selected label's ink on a neutral indicator (the stock one is
        // `neutral-bolder`), for a theme whose indicator is a fill
        neutral: {
          item: 'data-[selected=true]:text-[color:var(--control-active-ink,var(--color-neutral-bolder))]',
        },
      },
    },
  }),

  // The navbar's tabs, like the segmented control.
  tabs: tv({
    extend: components.tabs,
    slots: {
      indicator:
        'bg-[image:var(--fill-active,none)] [filter:var(--glow-active,none)]',
      tab: 'font-[family-name:var(--font-control)] [text-transform:var(--control-case,none)]',
    },
  }),

  // A resting outline card (every section card) can have an edge of its
  // own; Frontile's stock one is `border-neutral-muted`.
  card: tv({
    extend: components.card,
    compoundVariants: [
      {
        variant: 'outline',
        isSelected: false,
        class: 'border-[color:var(--card-edge,var(--color-neutral-muted))]',
      },
    ],
  }),

  // Text fields (the navbar search) and selects (Appearance) can have an
  // edge and ink of their own.
  input: tv({
    extend: components.input,
    slots: {
      input:
        'border-[color:var(--field-edge,var(--color-neutral-soft))] text-[color:var(--field-ink,var(--color-neutral-strong))]',
    },
  }),
  autocomplete: tv({
    extend: components.autocomplete,
    slots: {
      input:
        'border-[color:var(--field-edge,var(--color-neutral-soft))] text-[color:var(--field-ink,var(--color-neutral-strong))]',
    },
  }),
  nativeSelect: tv({
    extend: components.nativeSelect,
    slots: {
      input:
        'border-[color:var(--field-edge,var(--color-neutral-soft))] text-[color:var(--field-ink,var(--color-neutral-strong))]',
    },
  }),
});
