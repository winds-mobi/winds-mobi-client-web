import { pageTitle } from 'ember-page-title';
import { t } from 'ember-intl';
import { ExternalLink } from 'frontile/navigation';
import EmbedConfigurator from 'winds-mobi-client-web/components/embed/configurator';

<template>
  {{pageTitle (t "embed.title")}}

  <section
    class="min-h-0 flex-1 overflow-y-auto bg-neutral-muted dark:bg-surface-canvas"
  >
    <div
      class="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
    >
      <div>
        <h1 class="text-xl font-semibold text-neutral-bolder">
          {{t "embed.title"}}
        </h1>
        <p class="mt-2 text-sm leading-6 text-neutral-firm">
          {{t "embed.intro"}}
        </p>
        <p
          class="mt-2 text-sm leading-6 text-neutral-firm"
          data-test-embed-terms
        >
          {{t "embed.terms"}}
          <ExternalLink
            @href="https://winds.mobi/api/2.3/doc"
            data-test-embed-terms-link
          >{{t "embed.termsLink"}}</ExternalLink>
        </p>
      </div>

      <EmbedConfigurator />
    </div>
  </section>
</template>
