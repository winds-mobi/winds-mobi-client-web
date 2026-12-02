import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { Dropdown } from 'frontile/collections';
import { t } from 'ember-intl';
import DotsThreeOutlineVertical from 'ember-phosphor-icons/components/ph-dots-three-outline-vertical';
import Eye from 'ember-phosphor-icons/components/ph-eye';
import EyeSlash from 'ember-phosphor-icons/components/ph-eye-slash';
import Heart from 'ember-phosphor-icons/components/ph-heart';
import type FavoritesService from 'winds-mobi-client-web/services/favorites';
import type HiddenStationsService from 'winds-mobi-client-web/services/hidden-stations';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import type { Station } from 'winds-mobi-client-web/services/store.js';

export interface StationActionsMenuSignature {
  Args: {
    // Optional so callers can render this unconditionally while a station is
    // still loading -- rendering nothing then is this component's own call,
    // not something the caller should have to guard against first.
    station?: Station;
  };
  Element: null;
}

// Every per-station action (favourite, hide) behind one menu button, wherever a
// station is shown. A bare icon in the bottom sheet's header sits right under
// its drag handle, where a thumb reaching to pull the sheet down lands on it
// instead (#208); a menu item needs a second, deliberate tap.
export default class StationActionsMenu extends Component<StationActionsMenuSignature> {
  @service declare favorites: FavoritesService;
  @service('hidden-stations') declare hiddenStations: HiddenStationsService;
  @service declare settings: SettingsService;

  get isFavorite(): boolean {
    return (
      this.args.station !== undefined &&
      this.favorites.has(this.args.station.id)
    );
  }

  get isHidden(): boolean {
    return (
      this.args.station !== undefined &&
      this.hiddenStations.has(this.args.station.id)
    );
  }

  // Hiding is a beta feature (see app/services/settings.ts).
  get canHide(): boolean {
    return this.settings.betaFeatureOn('hiddenStationsFeatureEnabled');
  }

  @action
  handleAction(key: string) {
    const station = this.args.station;

    if (!station) {
      return;
    }

    if (key === 'favorite') {
      this.favorites.toggle(station.id);
    } else if (key === 'hide') {
      this.hiddenStations.toggle(station.id);
    }
  }

  <template>
    {{#if @station}}
      <Dropdown @placement="bottom-end" as |d|>
        <d.Trigger
          aria-label={{t "station.actions.label"}}
          data-test-station-actions
          @variant="plain"
          @size="xs"
        >
          {{! size-5! forces the icon past Frontile's own Button base class
          (its [&_svg]:size-[1em] rule scales icons to the button's own
          font-size), which otherwise silently overrides @size entirely --
          CSS width/height always beats an SVG's own presentation
          attributes, regardless of specificity. }}
          <DotsThreeOutlineVertical
            @size={{20}}
            @weight="fill"
            class="size-5! text-slate-700"
          />
        </d.Trigger>

        {{! The menu portals into the closest parent portal -- inside the
        station panel that is the map's overlay slot, which is
        pointer-events-none so the map stays clickable around the panel.
        Without pointer-events-auto a real tap on an item falls through to
        the map underneath, and hovering never highlights an item (synthetic
        test clicks don't hit-test, so they still reach the item). It goes
        on as a plain class: Menu forwards its attributes to the Listbox, but
        not its @class arg (josemarluedke/frontile#685). }}
        <d.Menu
          @onAction={{this.handleAction}}
          class="pointer-events-auto"
          as |Item|
        >
          <Item @key="favorite" data-test-station-favorite>
            {{! The label names the action a tap takes; the heart is filled
            red once the station is a favourite, the app's usual favourite
            marker. }}
            <:start>
              <Heart
                @weight={{if this.isFavorite "fill" "regular"}}
                class="size-4 {{if this.isFavorite 'text-rose-500'}}"
              />
            </:start>
            <:default>
              {{if
                this.isFavorite
                (t "station.favorite.remove")
                (t "station.favorite.add")
              }}
            </:default>
          </Item>
          {{#if this.canHide}}
            <Item @key="hide" data-test-station-hide>
              <:start>
                {{#if this.isHidden}}
                  <Eye class="size-4" />
                {{else}}
                  <EyeSlash class="size-4" />
                {{/if}}
              </:start>
              <:default>
                {{if
                  this.isHidden
                  (t "station.hide.remove")
                  (t "station.hide.add")
                }}
              </:default>
            </Item>
          {{/if}}
        </d.Menu>
      </Dropdown>
    {{/if}}
  </template>
}
