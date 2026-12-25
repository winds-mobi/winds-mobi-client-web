import Component from '@glimmer/component';
import { LinkTo } from '@ember/routing';
import { pageTitle } from 'ember-page-title';
import { t } from 'ember-intl';
import { Accordion } from 'frontile/disclosure';
import { ExternalLink } from 'frontile/navigation';
import HelpArrowPlayground from 'winds-mobi-client-web/components/help/arrow-playground';
import HelpChangelog from 'winds-mobi-client-web/components/help/changelog';
import HelpLiveStation from 'winds-mobi-client-web/components/help/live-station';
import MapLegend from 'winds-mobi-client-web/components/map/legend';
import StationSectionCard from 'winds-mobi-client-web/components/station/section-card';
import { readingFreshnessLegendBands } from 'winds-mobi-client-web/utils/reading-freshness';
import { windLegendBands } from 'winds-mobi-client-web/helpers/wind-to-colour';
import { Card } from 'frontile/utilities';

interface HelpTemplateSignature {
  Args: {
    model: unknown;
  };
}

// Every provider with stations on winds.mobi, by the name station pages show, linking to its site
const PROVIDERS = [
  { name: 'aviationweather.gov', url: 'https://aviationweather.gov' },
  { name: 'burnair.ch', url: 'https://www.burnair.ch' },
  { name: 'ffvl.fr', url: 'https://www.balisemeteo.com' },
  { name: 'fluggruppe-aletsch.ch', url: 'https://www.fluggruppe-aletsch.ch' },
  {
    name: 'gxaircom.net',
    url: 'http://www.gxaircom.net/gxaircom/stationstable.php',
  },
  { name: 'holfuy.com', url: 'https://holfuy.com' },
  { name: 'iweathar.co.za', url: 'https://iweathar.co.za' },
  { name: 'kachelmannwetter.com', url: 'https://kachelmannwetter.com' },
  { name: 'meteoswiss.ch', url: 'https://www.meteoswiss.admin.ch' },
  { name: 'openwindmap.org', url: 'https://www.openwindmap.org' },
  {
    name: 'pdcs.ch',
    url: 'https://www.pdcs.ch/fluggebiet/gurnigel/wasserscheide/',
  },
  { name: 'pgsonda.cz', url: 'https://pgsonda.cz' },
  { name: 'slf.ch', url: 'https://www.slf.ch' },
  { name: 'thunerwetter.ch', url: 'http://www.thunerwetter.ch/wind.html' },
  { name: 'weather.gc.ca', url: 'https://weather.gc.ca' },
  { name: 'windball.ch', url: 'https://www.windball.ch' },
  { name: 'windline.ch', url: 'https://www.windline.ch' },
  { name: 'windspots.org', url: 'https://www.windspots.org' },
  { name: 'yvbeach.com', url: 'https://www.yvbeach.com/yvmeteo.htm' },
];

export default class HelpTemplate extends Component<HelpTemplateSignature> {
  providers = PROVIDERS;

  legendBands = windLegendBands();
  freshnessLegendBands = readingFreshnessLegendBands();

  <template>
    {{pageTitle (t "help.title")}}

    <section
      class="min-h-0 flex-1 overflow-y-auto bg-neutral-muted dark:bg-surface-canvas"
    >
      <div
        class="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
      >
        <StationSectionCard @title={{t "help.title"}} @titleClass="sr-only">
          <div class="grid gap-3">
            <p class="max-w-3xl text-sm leading-6 text-neutral-firm">
              {{t "help.intro"}}
            </p>
            <dl
              class="grid gap-3 text-sm text-neutral-strong sm:grid-cols-2 lg:grid-cols-3"
            >
              <Card @variant="soft" @density="compact">
                <dt class="font-semibold text-neutral-bolder">
                  <LinkTo
                    @route="map"
                    class="underline underline-offset-2"
                    data-test-help-section-link="map"
                  >{{t "navigation.map"}}</LinkTo>
                </dt>
                <dd class="mt-1">{{t "help.sections.mapDescription"}}</dd>
              </Card>
              <Card @variant="soft" @density="compact">
                <dt class="font-semibold text-neutral-bolder">
                  <LinkTo
                    @route="nearby"
                    class="underline underline-offset-2"
                    data-test-help-section-link="nearby"
                  >{{t "navigation.nearby"}}</LinkTo>
                </dt>
                <dd class="mt-1">{{t "help.sections.nearbyDescription"}}</dd>
              </Card>
              <Card @variant="soft" @density="compact">
                <dt class="font-semibold text-neutral-bolder">
                  <LinkTo
                    @route="favorites"
                    class="underline underline-offset-2"
                    data-test-help-section-link="favorites"
                  >{{t "navigation.favorites"}}</LinkTo>
                </dt>
                <dd class="mt-1">{{t "help.sections.favoritesDescription"}}</dd>
              </Card>
              <Card @variant="soft" @density="compact">
                <dt class="font-semibold text-neutral-bolder">
                  <LinkTo
                    @route="settings"
                    class="underline underline-offset-2"
                    data-test-help-settings-link
                  >{{t "navigation.settings"}}</LinkTo>
                </dt>
                <dd class="mt-1">{{t "help.sections.settingsDescription"}}</dd>
              </Card>
              {{! Two columns wide: a tool for other websites, not one of the
                app's own pages, filling the row beside Settings. }}
              <Card @variant="soft" @density="compact" class="sm:col-span-2">
                <dt class="font-semibold text-neutral-bolder">
                  <LinkTo
                    @route="embed"
                    class="underline underline-offset-2"
                    data-test-help-embed-link
                  >{{t "embed.title"}}</LinkTo>
                </dt>
                <dd class="mt-1">{{t "help.sections.embedDescription"}}</dd>
              </Card>
            </dl>
          </div>
        </StationSectionCard>

        <div
          class="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(20rem,1fr)]"
        >
          <StationSectionCard @title={{t "help.liveExample.title"}}>
            <div class="grid gap-4">
              <p class="text-sm leading-6 text-neutral-firm">
                {{t "help.liveExample.description"}}
              </p>
              <HelpLiveStation @stationId="holfuy-1804" />
            </div>
          </StationSectionCard>

          <StationSectionCard @title={{t "help.liveExample.legendTitle"}}>
            <dl class="grid gap-3 text-sm text-neutral-strong">
              <Card @variant="soft" @density="compact">
                <dt class="font-semibold text-neutral-bolder">
                  {{t "help.liveExample.items.headerTitle"}}
                </dt>
                <dd class="mt-1">{{t
                    "help.liveExample.items.headerDescription"
                  }}</dd>
              </Card>
              <Card @variant="soft" @density="compact">
                <dt class="font-semibold text-neutral-bolder">
                  {{t "help.liveExample.items.nowTitle"}}
                </dt>
                <dd class="mt-1">{{t
                    "help.liveExample.items.nowDescription"
                  }}</dd>
              </Card>
              <Card @variant="soft" @density="compact">
                <dt class="font-semibold text-neutral-bolder">
                  {{t "help.liveExample.items.lastHourTitle"}}
                </dt>
                <dd class="mt-1">{{t
                    "help.liveExample.items.lastHourDescription"
                  }}</dd>
              </Card>
              <Card @variant="soft" @density="compact">
                <dt class="font-semibold text-neutral-bolder">
                  {{t "help.liveExample.items.windHistoryTitle"}}
                </dt>
                <dd class="mt-1">{{t
                    "help.liveExample.items.windHistoryDescription"
                  }}</dd>
              </Card>
              <Card @variant="soft" @density="compact">
                <dt class="font-semibold text-neutral-bolder">
                  {{t "help.liveExample.items.airHistoryTitle"}}
                </dt>
                <dd class="mt-1">{{t
                    "help.liveExample.items.airHistoryDescription"
                  }}</dd>
              </Card>
            </dl>
          </StationSectionCard>
        </div>

        <StationSectionCard @title={{t "help.arrows.title"}}>
          <div class="grid grid-cols-1 gap-4">
            <p class="max-w-3xl text-sm leading-6 text-neutral-firm">
              {{t "help.arrows.description"}}
            </p>
            <HelpArrowPlayground />
          </div>
        </StationSectionCard>

        <div class="grid gap-6 lg:grid-cols-3">
          <StationSectionCard @title={{t "help.colors.title"}}>
            <div class="grid gap-4">
              <p class="text-sm leading-6 text-neutral-firm">
                {{t "help.colors.description"}}
              </p>
              <Card
                @variant="soft"
                @density="compact"
                class="relative min-h-32"
              >
                <MapLegend
                  class="relative"
                  @bands={{this.legendBands}}
                  @title={{t "map.legend.windSpeed"}}
                />
              </Card>
            </div>
          </StationSectionCard>

          <StationSectionCard @title={{t "help.freshness.title"}}>
            <div class="grid gap-4">
              <p class="text-sm leading-6 text-neutral-firm">
                {{t "help.freshness.description"}}
              </p>
              <Card
                @variant="soft"
                @density="compact"
                class="relative min-h-32"
                data-test-help-freshness-legend
              >
                <p
                  class="mb-2 text-[10px] font-semibold uppercase leading-tight tracking-[0.1em] text-neutral-firm"
                >
                  {{t "station.meta.updated"}}
                </p>
                <ul class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  {{#each this.freshnessLegendBands as |band|}}
                    <li class="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        class="size-3 shrink-0 rounded-full ring-1 ring-black/10
                          {{band.backgroundClass}}"
                      ></span>
                      <span
                        class="text-xs text-neutral-firm"
                      >{{band.label}}</span>
                    </li>
                  {{/each}}
                </ul>
              </Card>
            </div>
          </StationSectionCard>

          <StationSectionCard @title={{t "help.providers.title"}}>
            <div class="grid gap-4">
              <p class="text-sm leading-6 text-neutral-firm">
                {{t "help.providers.description"}}
              </p>
              <ul class="grid gap-2 text-sm text-neutral-strong sm:grid-cols-2">
                {{#each this.providers as |provider|}}
                  <li><Card @variant="soft" @density="compact"><ExternalLink
                        @href={{provider.url}}
                        data-test-help-provider-link
                      >{{provider.name}}</ExternalLink></Card></li>
                {{/each}}
              </ul>
              <p
                class="text-sm leading-6 text-neutral-firm"
                data-test-help-eccc-attribution
              >
                {{t "help.providers.eccc"}}
                <ExternalLink
                  @href="https://eccc-msc.github.io/open-data/licence/readme_en/"
                  data-test-help-eccc-licence-link
                >
                  {{t "help.providers.ecccLicence"}}
                </ExternalLink>
              </p>
            </div>
          </StationSectionCard>
        </div>

        <div class="grid gap-6 lg:grid-cols-3">
          <StationSectionCard @title={{t "help.compatibility.title"}}>
            <p class="text-sm leading-6 text-neutral-firm">
              {{t "help.compatibility.description"}}
            </p>
          </StationSectionCard>

          <StationSectionCard @title={{t "help.privacy.title"}}>
            <p class="text-sm leading-6 text-neutral-firm">
              {{t "help.privacy.description"}}
            </p>
          </StationSectionCard>

          <StationSectionCard @title={{t "help.terms.title"}}>
            <p class="text-sm leading-6 text-neutral-firm">
              {{t "help.terms.description"}}
            </p>
            <ExternalLink
              class="mt-1 inline-block text-sm"
              @href="https://winds.mobi/api/2.3/doc"
              data-test-help-terms-link
            >{{t "help.terms.link"}}</ExternalLink>
          </StationSectionCard>
        </div>

        <StationSectionCard @title={{t "help.faq.title"}}>
          {{! Several answers can be open at once; the first starts open so the
          section never reads as an empty list of headings. }}
          <Accordion @selectionMode="multiple" @headingLevel={{3}} as |faq|>
            <faq.Item
              @title={{t "help.faq.items.whyQuestion"}}
              @isDefaultOpen={{true}}
            >
              {{t "help.faq.items.whyAnswer"}}
            </faq.Item>
            <faq.Item @title={{t "help.faq.items.feelQuestion"}}>
              {{t "help.faq.items.feelAnswer"}}
            </faq.Item>
            <faq.Item @title={{t "help.faq.items.costQuestion"}}>
              {{t "help.faq.items.costAnswer"}}
            </faq.Item>
            <faq.Item
              @title={{t "help.faq.items.fixQuestion"}}
              data-test-help-faq-sosm
            >
              <p>{{t "help.faq.items.fixAnswer"}}</p>
              <ExternalLink class="mt-1 inline-block" @href="https://sosm.ch/">
                sosm.ch
              </ExternalLink>
            </faq.Item>
            <faq.Item @title={{t "help.faq.items.futureQuestion"}}>
              {{t "help.faq.items.futureAnswer"}}
            </faq.Item>
          </Accordion>
        </StationSectionCard>

        <StationSectionCard @title={{t "help.about.title"}}>
          <div class="grid gap-3 text-sm leading-6 text-neutral-firm">
            <p>{{t "help.about.description"}}</p>
            <dl class="grid gap-2 text-sm text-neutral-strong sm:grid-cols-3">
              <Card @variant="soft" @density="compact">
                <dt class="font-semibold text-neutral-bolder">{{t
                    "help.about.teamTitle"
                  }}</dt>
                <dd class="mt-1">{{t "help.about.teamValue"}}</dd>
              </Card>
              <Card @variant="soft" @density="compact" data-test-help-community>
                <dt class="font-semibold text-neutral-bolder">{{t
                    "help.about.communityTitle"
                  }}</dt>
                <dd class="mt-1 flex items-start gap-3">
                  <img
                    alt=""
                    src="/discord-invite-qr.svg"
                    class="size-16 shrink-0 rounded bg-white p-1 ring-1 ring-neutral-subtle"
                  />
                  <span>
                    {{t "help.about.communityDescription"}}
                    <ExternalLink
                      data-test-help-discord-link
                      class="block"
                      @href="https://discord.gg/6VU23xDv5v"
                    >
                      discord.gg/6VU23xDv5v
                    </ExternalLink>
                  </span>
                </dd>
              </Card>
              <Card @variant="soft" @density="compact">
                <dt class="font-semibold text-neutral-bolder">{{t
                    "help.about.projectTitle"
                  }}</dt>
                <dd class="mt-1">
                  <dl
                    class="grid grid-cols-[auto_1fr] items-baseline gap-x-2 gap-y-1"
                  >
                    <dt class="font-medium text-neutral-firm">{{t
                        "help.about.repoLabel"
                      }}</dt>
                    <dd>
                      <ExternalLink
                        @href="https://github.com/winds-mobi/winds-mobi-client-web"
                      >
                        winds-mobi/winds-mobi-client-web
                      </ExternalLink>
                    </dd>
                    <HelpChangelog />
                  </dl>
                </dd>
              </Card>
            </dl>
          </div>
        </StationSectionCard>
      </div>
    </section>
  </template>
}
