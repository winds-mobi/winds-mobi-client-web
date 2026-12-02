import { pageTitle } from 'ember-page-title';
import { t } from 'ember-intl';
import { AppLayout } from 'frontile/layout';
import { PortalTarget } from 'frontile/overlays';
import Navbar from 'winds-mobi-client-web/components/navbar';
import { NAVBAR_MENU_ITEMS } from 'winds-mobi-client-web/components/navbar/menu/items';
import rememberUrl from 'winds-mobi-client-web/modifiers/remember-url';

<template>
  {{pageTitle (t "application.name")}}

  {{! Frontile's application shell: the top bar, the page, and the navigation
  to the five top-level screens, as an icon rail beside the page on desktop
  and a tab bar along the bottom on phones. Edge to edge (`attached`), so the
  map runs to the window's sides. }}
  <AppLayout
    @variant="attached"
    @mobileNav="bottom"
    @color="primary"
    @skipLinkLabel={{t "navigation.skipToContent"}}
    {{rememberUrl}}
    as |layout|
  >
    <layout.Sidebar
      @size="rail"
      @collapsible="none"
      @label={{t "navigation.menu"}}
      as |sidebar|
    >
      <sidebar.Body>
        {{#each NAVBAR_MENU_ITEMS as |item|}}
          <sidebar.Item
            @route={{item.route}}
            @icon={{item.icon}}
            @layout="stacked"
            data-test-navbar-link={{item.route}}
          >
            {{t item.labelKey}}
          </sidebar.Item>
        {{/each}}
      </sidebar.Body>
    </layout.Sidebar>

    <layout.Navbar>
      <Navbar />
    </layout.Navbar>

    <layout.Main class="flex flex-col">
      {{outlet}}
    </layout.Main>

    <layout.BottomNav @label={{t "navigation.menu"}} as |nav|>
      {{#each NAVBAR_MENU_ITEMS as |item|}}
        <nav.Item
          @route={{item.route}}
          @icon={{item.icon}}
          @layout="stacked"
          data-test-navbar-link={{item.route}}
        >
          {{t item.labelKey}}
        </nav.Item>
      {{/each}}
    </layout.BottomNav>
  </AppLayout>

  <PortalTarget class="z-[2001]" />
</template>
