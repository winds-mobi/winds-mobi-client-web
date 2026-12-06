import Component from '@glimmer/component';
import { service } from '@ember/service';
import { pageTitle } from 'ember-page-title';
import type SettingsController from 'winds-mobi-client-web/controllers/settings';
import revealSetting from 'winds-mobi-client-web/modifiers/reveal-setting';
import { t } from 'ember-intl';
import { Alert } from 'frontile/status';
import { Divider } from 'frontile/utilities';
import StationSectionCard from 'winds-mobi-client-web/components/station/section-card';
import SettingsRow from 'winds-mobi-client-web/components/settings/row';
import SettingsShowcaseFavicon from 'winds-mobi-client-web/components/settings/showcase/favicon';
import SettingsShowcaseGusts from 'winds-mobi-client-web/components/settings/showcase/gusts';
import SettingsShowcaseShrink from 'winds-mobi-client-web/components/settings/showcase/shrink';
import SettingsShowcaseCompactList from 'winds-mobi-client-web/components/settings/showcase/compact-list';
import SettingsShowcaseIconLabels from 'winds-mobi-client-web/components/settings/showcase/icon-labels';
import SettingsShowcaseWindDirection from 'winds-mobi-client-web/components/settings/showcase/wind-direction';
import SettingsShowcaseHidden from 'winds-mobi-client-web/components/settings/showcase/hidden';
import SettingsHiddenStations from 'winds-mobi-client-web/components/settings/hidden-stations';
import SettingsStationPanelSize from 'winds-mobi-client-web/components/settings/station-panel-size';
import SettingsColorScheme from 'winds-mobi-client-web/components/settings/color-scheme';
import SettingsArrowSize from 'winds-mobi-client-web/components/settings/arrow-size';
import SettingsArrowStyle from 'winds-mobi-client-web/components/settings/arrow-style';
import {
  BETA_FEATURE_KEYS,
  type default as SettingsService,
} from 'winds-mobi-client-web/services/settings';

interface SettingsTemplateSignature {
  Args: {
    model: unknown;
    controller: SettingsController;
  };
}

export default class SettingsTemplate extends Component<SettingsTemplateSignature> {
  @service declare settings: SettingsService;

  get hasBetaFeatures(): boolean {
    return BETA_FEATURE_KEYS.length > 0;
  }

  get showsHiddenStations(): boolean {
    return this.settings.betaFeatureOn('hiddenStationsFeatureEnabled');
  }

  <template>
    {{pageTitle (t "settings.title")}}

    <section
      class="min-h-0 flex-1 overflow-y-auto bg-neutral-muted dark:bg-surface-canvas"
    >
      <div
        class="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
      >
        <p class="max-w-2xl text-sm leading-6 text-neutral-firm">
          {{t "settings.intro"}}
        </p>

        {{! Each preference is its own card so the box itself makes the
          grouping obvious — no separator styling needed between them. }}
        <div class="grid gap-3 sm:gap-4">
          <StationSectionCard
            @title={{t "settings.colorScheme.label"}}
            {{revealSetting @controller.section "colorScheme"}}
            @titleClass="sr-only"
          >
            <SettingsColorScheme />
          </StationSectionCard>

          <StationSectionCard
            @title={{t "settings.stationPanelSize.label"}}
            {{revealSetting @controller.section "stationPanelSize"}}
            @titleClass="sr-only"
          >
            <SettingsStationPanelSize />
          </StationSectionCard>

          <StationSectionCard
            @title={{t "settings.arrowSize.label"}}
            {{revealSetting @controller.section "arrowSize"}}
            @titleClass="sr-only"
          >
            <SettingsArrowSize />
          </StationSectionCard>

          <StationSectionCard
            @title={{t "settings.arrowStyle.label"}}
            {{revealSetting @controller.section "arrowStyle"}}
            @titleClass="sr-only"
          >
            <SettingsArrowStyle />
          </StationSectionCard>

          <StationSectionCard
            @title={{t "settings.faviconFollowsStation.label"}}
            {{revealSetting @controller.section "faviconFollowsStation"}}
            @titleClass="sr-only"
          >
            <SettingsRow
              @settings={{this.settings}}
              @name="faviconFollowsStation"
            >
              <SettingsShowcaseFavicon
                @enabled={{this.settings.faviconFollowsStation}}
              />
            </SettingsRow>
          </StationSectionCard>

          <StationSectionCard
            @title={{t "settings.showGustsOutline.label"}}
            {{revealSetting @controller.section "showGustsOutline"}}
            @titleClass="sr-only"
          >
            <SettingsRow @settings={{this.settings}} @name="showGustsOutline">
              <SettingsShowcaseGusts
                @enabled={{this.settings.showGustsOutline}}
              />
            </SettingsRow>
          </StationSectionCard>

          <StationSectionCard
            @title={{t "settings.shrinkOldData.label"}}
            {{revealSetting @controller.section "shrinkOldData"}}
            @titleClass="sr-only"
          >
            <SettingsRow @settings={{this.settings}} @name="shrinkOldData">
              <SettingsShowcaseShrink
                @enabled={{this.settings.shrinkOldData}}
              />
            </SettingsRow>
          </StationSectionCard>

          <StationSectionCard
            @title={{t "settings.nearbyCompactList.label"}}
            {{revealSetting @controller.section "nearbyCompactList"}}
            @titleClass="sr-only"
          >
            <SettingsRow @settings={{this.settings}} @name="nearbyCompactList">
              <SettingsShowcaseCompactList
                @enabled={{this.settings.nearbyCompactList}}
              />
            </SettingsRow>
          </StationSectionCard>

          <StationSectionCard
            @title={{t "settings.favoritesCompactList.label"}}
            {{revealSetting @controller.section "favoritesCompactList"}}
            @titleClass="sr-only"
          >
            <SettingsRow
              @settings={{this.settings}}
              @name="favoritesCompactList"
            >
              <SettingsShowcaseCompactList
                @enabled={{this.settings.favoritesCompactList}}
              />
            </SettingsRow>
          </StationSectionCard>

          <StationSectionCard
            @title={{t "settings.useIconLabels.label"}}
            {{revealSetting @controller.section "useIconLabels"}}
            @titleClass="sr-only"
          >
            <SettingsRow @settings={{this.settings}} @name="useIconLabels">
              <SettingsShowcaseIconLabels
                @enabled={{this.settings.useIconLabels}}
              />
            </SettingsRow>
          </StationSectionCard>

          <StationSectionCard
            @title={{t "settings.windDirectionHistoryEnabled.label"}}
            {{revealSetting @controller.section "windDirectionHistoryEnabled"}}
            @titleClass="sr-only"
          >
            <SettingsRow
              @settings={{this.settings}}
              @name="windDirectionHistoryEnabled"
            >
              <SettingsShowcaseWindDirection />
            </SettingsRow>
          </StationSectionCard>

          {{! Every beta feature lives in this one card, marked as beta by
            the master toggle's warning Alert: the master toggle always sits above the
            individual beta features it reveals, so the toggle that causes
            them to appear is never below its own effects. Add a new beta
            feature's own toggle here, inside this same card, rather than as
            a separate top-level StationSectionCard. }}
          <StationSectionCard
            @title={{t "settings.betaFeaturesEnabled.groupLabel"}}
            {{revealSetting @controller.section "betaFeaturesEnabled"}}
            @titleClass="sr-only"
          >
            <div class="flex flex-col gap-3">
              <SettingsRow
                @settings={{this.settings}}
                @name="betaFeaturesEnabled"
              >
                <Alert
                  @status="warning"
                  @title={{t "settings.betaFeaturesEnabled.warning"}}
                />
              </SettingsRow>

              {{! One row per entry in BETA_FEATURE_KEYS; once that list is
                empty, the note says nothing is in beta instead. }}
              {{#if this.settings.betaFeaturesEnabled}}
                <Divider />
                {{#if this.hasBetaFeatures}}
                  <SettingsRow
                    @settings={{this.settings}}
                    @name="hiddenStationsFeatureEnabled"
                  >
                    <SettingsShowcaseHidden
                      @enabled={{this.settings.hiddenStationsFeatureEnabled}}
                    />
                  </SettingsRow>
                {{else}}
                  <p
                    class="text-sm text-neutral-firm"
                    data-test-beta-features-empty
                  >
                    {{t "settings.betaFeaturesEnabled.empty"}}
                  </p>
                {{/if}}
              {{/if}}
            </div>
          </StationSectionCard>

          {{#if this.showsHiddenStations}}
            <SettingsHiddenStations />
          {{/if}}
        </div>
      </div>
    </section>
  </template>
}
