import Component from '@glimmer/component';
import { array, fn } from '@ember/helper';
import { service } from '@ember/service';
import type { Future } from '@warp-drive/core/request';
import { mapQuery } from 'winds-mobi-client-web/builders/station';
import type {
  Station,
  StationTimeline,
  StoreService,
} from 'winds-mobi-client-web/services/store.js';
import { timelineQuery } from 'winds-mobi-client-web/builders/timeline';
import { getRequestState } from '@warp-drive/ember';
import { Button } from 'frontile/buttons';
import ClockCounterClockwise from 'ember-phosphor-icons/components/ph-clock-counter-clockwise';
import MapTimelineBar from 'winds-mobi-client-web/components/map/timeline-bar';
import {
  availableRange,
  clampToRange,
  dayOf,
  reachablePart,
  shiftDays,
  dayRequest,
  readingAt,
  TIMELINE_STEP_MS,
  type MarkerReading,
  type TimeRange,
} from 'winds-mobi-client-web/utils/timeline';
import { action } from '@ember/object';
import { cached, tracked } from '@glimmer/tracking';
import type RouterService from '@ember/routing/router-service';
import { t, type IntlService } from 'ember-intl';
import MapLibreGL from 'ember-maplibre-gl/components/maplibre-gl';
import type { Map as MaplibreMap, MapInitOptions } from 'ember-maplibre-gl';
import {
  NavigationControl,
  TerrainControl,
  setWorkerUrl,
  type IControl,
} from 'maplibre-gl';
// maplibre-gl v6 is ESM-only and resolves its worker file at runtime via
// `new URL('./maplibre-gl-worker.mjs', import.meta.url)` relative to its own
// module -- that only works unbundled; under Vite/Rollup, `import.meta.url`
// resolves to wherever the bundled chunk is served from, not the real file,
// so the worker 404s and the map never renders any tiles. Every bundler
// consumer needs this one-time `setWorkerUrl` call; must run before any
// `Map` is constructed, so it lives at module scope here rather than inside
// the component. See MapLibre's own v5-to-v6 migration guide.
//
// `?worker&url` (not plain `?url`) is required, not optional: the worker
// file itself has a relative `import ... from "./maplibre-gl-shared.mjs"`
// to a sibling chunk. Plain `?url` just returns a URL to the file copied
// verbatim -- it does not follow or emit that sibling import, so the copy
// in `dist/assets/` still points at a `maplibre-gl-shared.mjs` that was
// never built. That 404s in any real deployment (worked in dev only
// because Vite's dev server resolves the relative import against
// `node_modules` transparently) -- and since our production assets are
// served from a different-origin CDN, the browser reports that 404 as a
// CORS failure instead, which is what made this look CDN/CORS-related
// (issue #164) rather than a missing file. `?worker&url` bundles the
// worker's own dependency chunk into one self-contained file instead, per
// MapLibre's own Vite integration test:
// https://github.com/maplibre/maplibre-gl-js/blob/main/test/integration/bundler/vite-rollup-esbuild/src/main.ts
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { windLegendBands } from 'winds-mobi-client-web/helpers/wind-to-colour';
import config from 'winds-mobi-client-web/config/environment';
import MapLegend, {
  type WindLegendBand,
} from 'winds-mobi-client-web/components/map/legend';
import RefreshingRequest from 'winds-mobi-client-web/components/refreshing-request';
import MapStationMarker from 'winds-mobi-client-web/components/map/station-marker';
import MapUserLocationMarker from 'winds-mobi-client-web/components/map/user-location-marker';
import driveMapCamera from 'winds-mobi-client-web/modifiers/drive-map-camera';
import flyToUserLocation from 'winds-mobi-client-web/modifiers/fly-to-user-location';
import onRouteChange from 'winds-mobi-client-web/modifiers/on-route-change';
import paintMap from 'winds-mobi-client-web/modifiers/paint-map';
import trackMediaQuery from 'winds-mobi-client-web/modifiers/track-media-query';
import type HiddenStationsService from 'winds-mobi-client-web/services/hidden-stations';
import type NearbyLocationService from 'winds-mobi-client-web/services/nearby-location';
import {
  mapPaddingForPlacement,
  NO_MAP_PADDING,
  type MapPadding,
} from 'winds-mobi-client-web/utils/map-padding';
import {
  SIDE_PANEL_QUERY,
  type default as PanelPlacementService,
} from 'winds-mobi-client-web/services/panel-placement';
import type SettingsService from 'winds-mobi-client-web/services/settings';
import { openStationId } from 'winds-mobi-client-web/utils/open-station';
import { currentTheme } from 'winds-mobi-client-web/utils/color-scheme';
import SettledMap from 'winds-mobi-client-web/utils/settled-map';
import {
  osmSwissStyle,
  TEST_MAP_STYLE,
} from 'winds-mobi-client-web/utils/map-style';
import {
  boundsFromMap,
  roundBoundsForRequest,
  mapBoundsEqual,
  mapViewCamera,
  mapViewsEqual,
  mapViewFromMap,
  TrackedMapView,
  type MapBounds,
} from 'winds-mobi-client-web/utils/map-view';

setWorkerUrl(workerUrl);

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

const LEGEND_BANDS: WindLegendBand[] = windLegendBands();

const STATION_MARKER_OPTIONS = {
  anchor: 'center' as const,
  // `cursor-pointer` and `rounded-full` here, not on anything inside
  // `<MapStationMarker>`: this `className` lands on MapLibre's own marker
  // element, the one `<marker.on @event="click">` listens on and the reliable
  // click target (see `map/station-marker.gts`'s top-of-file comment for why
  // click is routed through it rather than a second clickable element). This
  // element shrink-wraps to `<MapStationMarker>`'s own content, so the cursor
  // and the selected-state ring (see the `selectMapMarker` modifier) always
  // match the marker's current size.
  className: 'cursor-pointer rounded-full',
  // Pin the marker to the map plane so MapLibre counter-rotates it by the
  // bearing and tilts it by the pitch on every rotate/pitch event. The wind
  // direction stays in the marker's own SVG `rotate(...)`, so the net effect
  // is an arrow that keeps pointing at true compass north and lies flat on
  // the ground in 3D, instead of staying fixed to the screen (#46).
  pitchAlignment: 'map' as const,
  rotationAlignment: 'map' as const,
};

const USER_LOCATION_MARKER_OPTIONS = {
  anchor: 'center' as const,
  pitchAlignment: 'viewport' as const,
  rotationAlignment: 'viewport' as const,
};

export interface MapSignature {
  Args: Record<string, never>;
  Blocks: {
    default: [];
  };
  Element: null;
}

export default class Map extends Component<MapSignature> {
  @service declare store: StoreService;
  @service declare router: RouterService;
  @service('nearby-location') declare nearbyLocation: NearbyLocationService;
  @service('hidden-stations') declare hiddenStations: HiddenStationsService;
  @service('panel-placement') declare panelPlacement: PanelPlacementService;
  @service declare settings: SettingsService;
  @service declare intl: IntlService;

  // The buttons and the wind legend live in the top-right corner, the one area
  // neither shape of the station panel covers (a bottom sheet in portrait, a
  // side panel in landscape and on desktop) now that the panel overlays the map
  // instead of shrinking it. MapLibre stacks them there itself, in the order
  // they're added in the template below. The map credit stays where MapLibre
  // puts it, bottom-right, and so is covered by the bottom sheet while a
  // station is open on a phone — visible again as soon as it's closed.
  private navigationControl = new NavigationControl({
    showCompass: true,
    visualizePitch: true,
  });
  private terrainControl =
    config.environment === 'test'
      ? undefined
      : new TerrainControl({
          source: 'terrainSource',
          // Mountains half as tall again as they are: at true scale, seen
          // from above, the Alps look surprisingly flat, so 3D barely reads
          // as 3D. Most 3D maps exaggerate for the same reason.
          exaggeration: 1.5,
        });

  // The wind legend as a control of MapLibre's own, so it stacks under the
  // buttons natively rather than being positioned against them by hand. The
  // element is created up front instead of inside `onAdd`, so the `{{in-element}}`
  // that fills it with `<MapLegend>` never has to wait on (or react to) MapLibre
  // adopting the control.
  legendElement = Object.assign(document.createElement('div'), {
    // MapLibre's own control class: it floats and spaces the legend in the
    // corner exactly like the buttons above it.
    className: 'maplibregl-ctrl',
  });
  private legendControl: IControl = {
    onAdd: () => this.legendElement,
    onRemove: () => this.legendElement.remove(),
  };

  // The map timeline's on/off button, a control of MapLibre's own like the
  // legend, so it sits in the same stack as the zoom and 3D buttons.
  timelineToggleElement = Object.assign(document.createElement('div'), {
    className: 'maplibregl-ctrl maplibregl-ctrl-group',
  });
  private timelineToggleControl: IControl = {
    onAdd: () => this.timelineToggleElement,
    onRemove: () => this.timelineToggleElement.remove(),
  };

  // The map timeline replays the stations' readings, one calendar day at a
  // time, over the last week. While it's open, markers show the reading at
  // `timelineAt` and can't be clicked: no station panel, just the arrows
  // moving. `timelineAvailable` is what it can show, fixed when it's opened
  // (up to that moment); undefined while it's closed. The day shown is its own
  // state, not derived from `timelineAt`: the slider runs from 00:00 to 24:00
  // of it, and 24:00 is already the next day's midnight.
  @tracked private timelineAvailable?: TimeRange;
  @tracked private timelineDayStart = 0;
  @tracked timelineAt = 0;

  // Opening a station (from search, say) closes the timeline.
  get isTimelineOpen(): boolean {
    return this.timelineAvailable !== undefined && !this.isStationPanelOpen;
  }

  toggleTimeline = () => {
    if (this.isTimelineOpen) {
      this.closeTimeline();
      return;
    }

    const available = availableRange(Date.now());
    this.timelineAvailable = available;
    this.timelineDayStart = dayOf(available.end).start;
    this.timelineAt = available.end;

    if (this.isStationPanelOpen) {
      void this.router.transitionTo('map');
    }
  };

  closeTimeline = () => {
    this.timelineAvailable = undefined;
  };

  // Moves within the day shown, never out of it.
  moveTimeline = (at: number) => {
    if (this.timelineAvailable === undefined) {
      return;
    }

    const step = Math.round(at / TIMELINE_STEP_MS) * TIMELINE_STEP_MS;
    this.timelineAt = clampToRange(
      step,
      reachablePart(this.timelineDay, this.timelineAvailable)
    );
  };

  // Shows the day `days` days later (earlier when negative), at the same time
  // of day as far as it has data.
  changeTimelineDay = (days: number) => {
    if (this.timelineAvailable === undefined) {
      return;
    }

    const day = dayOf(shiftDays(this.timelineDay.start, days));
    this.timelineDayStart = day.start;
    this.timelineAt = clampToRange(
      shiftDays(this.timelineAt, days),
      reachablePart(day, this.timelineAvailable)
    );
  };

  // The calendar day the slider shows: the timeline loads one day at a time.
  @cached
  get timelineDay(): TimeRange {
    return dayOf(this.timelineDayStart);
  }

  // The readings of every station on the map over the slider's day; follows
  // the stations as the map moves and the slider into another day.
  @cached
  get timelineRequest(): Future<{ data: StationTimeline[] }> | undefined {
    if (!this.isTimelineOpen || this.stations.length === 0) {
      return undefined;
    }

    const { beforeMs, durationS } = dayRequest(this.timelineDay);

    return this.store.request(
      timelineQuery(
        this.stations.map((station) => station.id),
        beforeMs,
        durationS,
        TIMELINE_STEP_MS / 1000
      )
    );
  }

  get isTimelineLoading(): boolean {
    return this.timelineRequest
      ? getRequestState(this.timelineRequest).isPending
      : false;
  }

  // The last loaded day, kept on screen while the next request loads after a
  // pan, like `lastStations`. A day loaded earlier comes back from the
  // store's request cache when the slider returns to it.
  @tracked private lastTimeline: StationTimeline[] = [];

  commitTimeline = (timeline: StationTimeline[]) => {
    this.lastTimeline = timeline;
  };

  // The latched day's series by station, while the slider is in that day.
  // In another day (still loading), there are none: the latched readings
  // would show a different time.
  @cached
  get timelineSeries(): ReadonlyMap<string, StationTimeline> | undefined {
    const [first] = this.lastTimeline;

    if (!first || first.chunkEnd !== this.timelineDay.end) {
      return undefined;
    }

    return new globalThis.Map(
      this.lastTimeline.map((station) => [station.stationId, station])
    );
  }

  // What a station's marker shows: its latest reading, or while the timeline
  // is open, its reading at the timeline's time. No marker when it has none
  // then (not loaded yet, or no reading that early).
  readingFor = (station: Station): MarkerReading | undefined => {
    if (!this.isTimelineOpen) {
      return station.last;
    }

    const series = this.timelineSeries?.get(station.id);
    return series ? readingAt(series, this.timelineAt) : undefined;
  };

  // See `TrackedMapView` for why this needs to be more than `currentMapView(this.router)`
  // read directly (issue #131). `handleRouteChange`, wired to the `onRouteChange`
  // modifier below, is what keeps it in sync with the router. A `@cached` getter
  // rather than a field initializer, so it's constructed lazily on first access —
  // `@service` fields use `declare` and have no real instance initializer of their
  // own, so reading `this.router` eagerly in a field initializer runs into it
  // "not yet initialized" as far as TypeScript's control-flow analysis can tell.
  @cached
  get trackedMapView(): TrackedMapView {
    return new TrackedMapView(this.router);
  }

  get mapView() {
    return this.trackedMapView.current;
  }

  @action
  handleRouteChange() {
    this.trackedMapView.sync();
  }

  get selectedStationId(): string | undefined {
    return openStationId(this.router);
  }

  get isStationPanelOpen(): boolean {
    return this.selectedStationId !== undefined;
  }

  // How much of the map the station panel covers, as MapLibre padding: what the
  // map is built with and what `driveMapCamera` keeps it at. Follows the
  // panel's shape and its size setting; the window size is read as it stands
  // whenever either changes, the same viewport Frontile clamps the panel to.
  get panelPadding(): MapPadding {
    return this.isStationPanelOpen
      ? mapPaddingForPlacement(
          this.panelPlacement.isSidePanel,
          this.settings.stationPanelSize,
          { width: window.innerWidth, height: window.innerHeight }
        )
      : NO_MAP_PADDING;
  }

  isStationSelected = (station: Station): boolean => {
    return station.id === this.selectedStationId;
  };

  // The map's current visible bounds in lng/lat, captured from MapLibre's own
  // `getBounds` whenever the map settles (the `idle` event) and snapped to the
  // refetch grid. Reading the live bounds means the request always covers what's
  // actually on screen, including pitched/rotated views; `idle` fires after
  // render, so writing this never clashes with reads in the same render.
  @tracked private requestBounds?: MapBounds;

  captureBounds = (event: { target: MaplibreMap }) => {
    const bounds = roundBoundsForRequest(boundsFromMap(event.target));

    if (mapBoundsEqual(this.requestBounds, bounds)) {
      return;
    }

    this.requestBounds = bounds;
  };

  // Recreated when the visible bounds change. A refresh doesn't recreate it: it
  // invalidates the cached response, and `<RefreshingRequest>` in the template
  // re-fetches it in place. Refetches return the same cached record
  // identities, so markers update in place rather than remounting. `mapQuery`
  // caps the result at 470 stations, which bounds the fetch even when a pitched
  // view reaches far toward the horizon.
  @cached
  get request(): Future<{ data: Station[] }> | undefined {
    const bounds = this.requestBounds;

    // Hold the request until the map reports its first bounds (the initial
    // `idle`), so the first fetch already matches the real viewport.
    if (!bounds) {
      return undefined;
    }

    return this.store.request<{ data: Station[] }>(
      mapQuery<Station>('station', bounds)
    );
  }

  // Last successfully-loaded stations, committed by `<RefreshingRequest>` on
  // each resolve. Holds the markers on screen while a new bounds query loads.
  @tracked private lastStations: Station[] = [];

  commitStations = (stations: Station[]) => {
    this.lastStations = stations;
  };

  // The last loaded set, so panning/zooming to new bounds doesn't blink markers
  // off while the new request is pending. Hidden stations (#167) are left out.
  get stations(): Station[] {
    return this.hiddenStations.visible(this.lastStations);
  }

  // Read once, when the map is built: `SettledMap` sets the padding before the
  // first frame, so a map opening with the station panel never jumps.
  get initOptions(): MapInitOptions & { padding: MapPadding } {
    return {
      padding: this.panelPadding,
      // Beside the map's own credits, "winds.mobi" linking to Help, which
      // credits every data provider: the menu that leads there can be hidden in
      // an embedded map (#263), so the map always carries it.
      attributionControl: {
        compact: true,
        customAttribution: `<a href="${escapeHtml(this.router.urlFor('help'))}">${escapeHtml(this.intl.t('map.attribution'))}</a>`,
      },
      bearing: 0,
      dragRotate: true,
      maxPitch: 85,
      pitch: 0,
      // Painted for the look worn now; `paintMap` repaints it for another.
      style:
        config.environment === 'test'
          ? TEST_MAP_STYLE
          : osmSwissStyle(
              currentTheme(this.settings.lightTheme, this.settings.darkTheme)
            ),
      touchPitch: true,
      ...mapViewCamera(this.mapView),
    };
  }

  markerPosition(station: Station): [number, number] {
    return [station.longitude, station.latitude];
  }

  @action
  stationSelected(station: Station, event: { originalEvent?: Event }) {
    // A marker lives inside the element MapLibre listens on for map clicks, so
    // this same click also reaches `handleMapClick` below, which would read it
    // as a click on the map itself and close the panel this is about to open.
    // Consuming it here leaves that decision with the element that handled it,
    // rather than having the map guess from the click's target. Only `click` is
    // stopped, so double-clicking a marker still zooms.
    event.originalEvent?.stopPropagation();

    // Opens the panel without moving the map. Recentering here used to race the
    // panel-open resize of the *already-mounted* map (#61) — clicking a marker
    // means the station is already visible, so the simplest fix is to not try:
    // the map stays exactly as the user left it, panel opens in place. Omitting
    // queryParams leaves the current routed view untouched (Ember's sticky QPs).
    void this.router.transitionTo('map.station', station.id);
  }

  // Clicking the map dismisses the open station panel (#157). Only clicks on the
  // map itself get here: the panel overlays the map as a sibling element, the
  // map controls sit in MapLibre's own control container, station markers
  // consume their click above, and MapLibre suppresses the click that ends a
  // drag — so panning to look around never closes the panel either.
  @action
  handleMapClick() {
    if (!this.isStationPanelOpen) {
      return;
    }

    // Ember's sticky query params keep the map's view, as when opening one.
    void this.router.transitionTo('map');
  }

  // Gates the `flyToUserLocation` modifier below: don't auto-fly during the app's
  // own test suite, where a production geolocation-driven camera move could race a
  // test's own assertions/URL expectations. Everything else -- whether the routed
  // view is still the fresh-load default, whether coordinates are known -- the
  // modifier derives and reacts to itself (it injects `router` and `nearbyLocation`
  // directly), including the case where `coordinates` resolves after this component
  // has already mounted, since `ApplicationRoute#beforeModel` no longer awaits
  // `nearbyLocation.syncPermissionState()`.
  get isFlyToUserLocationEnabled() {
    return config.environment !== 'test';
  }

  @action
  handleMoveEnd(event: { target: MaplibreMap; originalEvent?: unknown }) {
    // Only user gestures (pan/zoom) carry `originalEvent`. Programmatic moves — the
    // initial settle, our URL-driven fly-to, the geolocate fly — either already
    // match the routed view or are handled where they originate, and writing back
    // here would drift the URL or mutate router state mid-transition.
    if (!event.originalEvent) {
      return;
    }

    const view = mapViewFromMap(event.target);

    if (mapViewsEqual(this.mapView, view)) {
      return;
    }

    this.router.replaceWith({
      queryParams: view,
    });
  }

  @action
  handleTerrainChange(event: { target: MaplibreMap }) {
    if (event.target.getTerrain()) {
      if (event.target.getPitch() < 70) {
        event.target.easeTo({
          pitch: 70,
        });
      }

      return;
    }

    // Turning 3D off via the TerrainControl button only removes the DEM
    // source — MapLibre has no "reset to default" for pitch, so without this
    // the map stays tilted at whatever angle terrain left it at (#100).
    if (event.target.getPitch() !== 0) {
      event.target.easeTo({
        pitch: 0,
      });
    }
  }

  // MapLibre's own instance, for `driveMapCamera` on the overlay slot — which
  // lives outside `<MapLibreGL>`'s block (and so outside the block param that
  // yields it) so the panel renders immediately on a cold deep link instead of
  // waiting for the map to load.
  @tracked private mapInstance?: MaplibreMap;

  handleMapLoaded = (map: MaplibreMap) => {
    this.mapInstance = map;
  };

  <template>
    <div
      data-test-map-container
      class="relative h-full w-full
        {{if this.isTimelineOpen '[&_.maplibregl-marker]:cursor-default'}}"
      {{onRouteChange this.router this.handleRouteChange}}
      {{flyToUserLocation this.isFlyToUserLocationEnabled}}
    >
      <RefreshingRequest
        @request={{this.request}}
        @onResolve={{this.commitStations}}
      />
      <RefreshingRequest
        @request={{this.timelineRequest}}
        @onResolve={{this.commitTimeline}}
      />
      {{#if this.timelineAvailable}}
        {{#if this.isTimelineOpen}}
          <div
            class="pointer-events-none absolute inset-x-0 bottom-8 z-10 flex justify-center"
          >
            <MapTimelineBar
              @at={{this.timelineAt}}
              @available={{this.timelineAvailable}}
              @day={{this.timelineDay}}
              @isLoading={{this.isTimelineLoading}}
              @onChange={{this.moveTimeline}}
              @onChangeDay={{this.changeTimelineDay}}
              @onClose={{this.closeTimeline}}
            />
          </div>
        {{/if}}
      {{/if}}
      <MapLibreGL
        data-test-map-canvas
        class="h-full w-full"
        @initOptions={{this.initOptions}}
        @mapLoaded={{this.handleMapLoaded}}
        @mapLib={{SettledMap}}
        @reuseMaps={{false}}
        as |map|
      >
        <map.on @event="click" @action={{this.handleMapClick}} />
        <map.on @event="idle" @action={{this.captureBounds}} />
        <map.on @event="moveend" @action={{this.handleMoveEnd}} />
        <map.on @event="terrain" @action={{this.handleTerrainChange}} />
        <map.control @control={{this.legendControl}} @position="top-right" />
        <map.control
          @control={{this.navigationControl}}
          @position="top-right"
        />
        {{#if this.terrainControl}}
          <map.control @control={{this.terrainControl}} @position="top-right" />
        {{/if}}
        <map.control
          @control={{this.timelineToggleControl}}
          @position="top-right"
        />

        {{#if this.nearbyLocation.coordinates}}
          <map.marker
            @initOptions={{USER_LOCATION_MARKER_OPTIONS}}
            @lngLat={{array
              this.nearbyLocation.coordinates.longitude
              this.nearbyLocation.coordinates.latitude
            }}
          >
            <MapUserLocationMarker />
          </map.marker>
        {{/if}}

        {{#each this.stations as |station|}}
          {{#let (this.readingFor station) as |reading|}}
            {{#if reading}}
              <map.marker
                @initOptions={{STATION_MARKER_OPTIONS}}
                @lngLat={{this.markerPosition station}}
                as |marker|
              >
                <MapStationMarker
                  @isSelected={{this.isStationSelected station}}
                  @now={{if this.isTimelineOpen this.timelineAt}}
                  @reading={{reading}}
                  @station={{station}}
                  @zoom={{this.mapView.zoom}}
                />
                {{#unless this.isTimelineOpen}}
                  <marker.on
                    @event="click"
                    @action={{fn this.stationSelected station}}
                  />
                {{/unless}}
              </map.marker>
            {{/if}}
          {{/let}}
        {{/each}}

        {{#in-element this.timelineToggleElement insertBefore=null}}
          <Button
            aria-label={{t "map.timeline.toggle"}}
            aria-pressed={{if this.isTimelineOpen "true" "false"}}
            data-test-map-timeline-toggle
            title={{t "map.timeline.toggle"}}
            @variant="custom"
            @color="neutral"
            @onPress={{this.toggleTimeline}}
            class="flex! size-[29px]! rounded-none! p-0!
              {{if this.isTimelineOpen 'text-primary' 'text-neutral-strong'}}"
          >
            <ClockCounterClockwise
              @weight={{if this.isTimelineOpen "bold"}}
              class="size-4!"
            />
          </Button>
        {{/in-element}}

        {{#in-element this.legendElement insertBefore=null}}
          <MapLegend
            class="pointer-events-none"
            @bands={{LEGEND_BANDS}}
            @title={{t "map.legend.windSpeed"}}
          />
        {{/in-element}}
      </MapLibreGL>

      {{! The station panel's slot: covers the whole map so the Drawer rendered
      into it (renderInPlace) can fill it and let its own size and placement
      args — Frontile's own sizing, not a size this app invents — decide how
      much space it actually takes (a bottom sheet in portrait, a side panel in
      landscape and on desktop). It overlays the map rather than shrinking it:
      the map's own box never resizes, so MapLibre never re-centres itself into
      a new one, which is what made opening a station visibly heave the whole
      map around (#155). Transparent to pointer events so the covered map
      still pans and zooms while nothing is open. mapPaddingForPlacement
      derives the padding from the same size setting the Drawer's size
      argument reads, so the two stay in step. }}
      <div
        class="pointer-events-none absolute inset-0 z-20"
        {{trackMediaQuery SIDE_PANEL_QUERY this.panelPlacement.setIsSidePanel}}
        {{driveMapCamera this.mapInstance this.mapView this.panelPadding}}
        {{paintMap
          this.mapInstance
          this.settings.lightTheme
          this.settings.darkTheme
        }}
      >
        {{yield}}
      </div>
    </div>
  </template>
}
