import { hash } from '@ember/helper';
import { LinkTo } from '@ember/routing';
import { t } from 'ember-intl';
import {
  DEFAULT_MAP_LAT,
  DEFAULT_MAP_LNG,
  DEFAULT_MAP_ZOOM,
} from 'winds-mobi-client-web/utils/map-view';

<template>
  <LinkTo
    @route="map"
    @query={{hash
      latitude=DEFAULT_MAP_LAT
      longitude=DEFAULT_MAP_LNG
      zoom=DEFAULT_MAP_ZOOM
    }}
    class="flex flex-shrink-0 items-center gap-2"
    data-test-navbar-logo
  >
    <img class="h-8 w-auto" src="/logo.svg" alt={{t "application.name"}} />
    <span
      class="hidden whitespace-nowrap text-base font-semibold text-neutral-strong sm:inline font-[family-name:var(--font-logo)] [font-size-adjust:var(--logo-adjust,none)] bg-[image:var(--logo-fill,none)] bg-clip-text [-webkit-text-fill-color:var(--logo-ink,currentcolor)] [filter:var(--logo-glow,none)]"
    >
      {{t "application.name"}}
    </span>
  </LinkTo>
</template>
