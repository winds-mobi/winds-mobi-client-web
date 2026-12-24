import type { Map as MaplibreMap, StyleSpecification } from 'ember-maplibre-gl';
import { THEMES, type Theme } from 'winds-mobi-client-web/utils/color-scheme';

type RasterPaint = NonNullable<
  Extract<StyleSpecification['layers'][number], { type: 'raster' }>['paint']
>;
type Sky = NonNullable<StyleSpecification['sky']>;
type HillshadePaint = NonNullable<
  Extract<StyleSpecification['layers'][number], { type: 'hillshade' }>['paint']
>;

// How a look repaints the map (THEMES in utils/color-scheme.ts), in the
// style's own terms rather than a CSS filter on the canvas: MapLibre applies
// it while drawing the tiles, so nothing else on the map is touched and it
// costs nothing per frame.
//
// - `tiles`: the raster paint on the OSM tiles. A `raster-brightness-min`
//   above `raster-brightness-max` turns lightness over (dark land, light
//   labels); `raster-hue-rotate: 180` then turns the hues back.
// - `ground`: the colour under the tiles. Shows where tiles haven't loaded
//   yet, and through tiles made see-through with `raster-opacity`, which is
//   how a look tints the whole map one colour.
// - `sky`: the sky and fog at the horizon, seen with the map tilted (3D).
// - `hillshade`: shading drawn from the elevation data over the tiles, lit
//   the right way round whatever the tiles have been turned into.
export interface MapLook {
  tiles?: RasterPaint;
  ground?: string;
  sky?: Sky;
  hillshade?: HillshadePaint;
}

const TILES_LAYER = 'osmswissstyle';
const GROUND_LAYER = 'ground';
const HILLSHADE_LAYER = 'hillshade';
// Its own source of the same elevation tiles: MapLibre advises against
// sharing one between 3D terrain and a hillshade.
const HILLSHADE_SOURCE = 'hillshadeSource';

// Every property a look may set, at the style spec's defaults, so moving to a
// look that sets fewer puts the rest back.
const DEFAULT_TILES = {
  'raster-brightness-min': 0,
  'raster-brightness-max': 1,
  'raster-hue-rotate': 0,
  'raster-saturation': 0,
  'raster-contrast': 0,
  'raster-opacity': 1,
} as const satisfies RasterPaint;
const DEFAULT_GROUND = '#f2efe9';

// The tiles and the elevation for 3D terrain; the layers come with a look.
const OSM_SWISS_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osmswissstyle: {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxzoom: 19,
      tiles: ['https://tile.osm.ch/switzerland/{z}/{x}/{y}.png'],
      tileSize: 256,
      type: 'raster',
    },
    terrainSource: {
      type: 'raster-dem',
      attribution: '© Mapzen terrain tiles',
      encoding: 'terrarium',
      maxzoom: 15,
      tiles: [
        'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
    },
    [HILLSHADE_SOURCE]: {
      type: 'raster-dem',
      encoding: 'terrarium',
      maxzoom: 15,
      tiles: [
        'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
    },
  },
  layers: [],
};

function mapLookOf(theme: Theme) {
  const definition: { mode: string; map?: MapLook } = THEMES[theme];
  const look = definition.map ?? {};

  return {
    tiles: { ...DEFAULT_TILES, ...look.tiles },
    ground: look.ground ?? DEFAULT_GROUND,
    sky: look.sky ?? {},
    hillshade: look.hillshade,
  };
}

// A look without a hillshade leaves the layer out of the drawing.
const visibility = (paint: object | undefined) =>
  paint ? ('visible' as const) : ('none' as const);

// The map's style, painted for a look.
export function osmSwissStyle(theme: Theme): StyleSpecification {
  const { tiles, ground, sky, hillshade } = mapLookOf(theme);

  return {
    ...OSM_SWISS_STYLE,
    layers: [
      {
        id: GROUND_LAYER,
        type: 'background',
        paint: { 'background-color': ground },
      },
      { id: TILES_LAYER, source: TILES_LAYER, type: 'raster', paint: tiles },
      {
        id: HILLSHADE_LAYER,
        source: HILLSHADE_SOURCE,
        type: 'hillshade',
        layout: { visibility: visibility(hillshade) },
        paint: hillshade ?? {},
      },
    ],
    sky,
  };
}

// Repaints a map already built with `osmSwissStyle` for another look. Only
// the paint changes, unlike `setStyle`, which would also drop the 3D terrain
// the map's terrain control added. A map built with another style (the
// tests') has none of these layers, and is left alone.
export function paintMapForTheme(map: MaplibreMap, theme: Theme) {
  if (!map.getLayer(TILES_LAYER)) {
    return;
  }

  const { tiles, ground, sky, hillshade } = mapLookOf(theme);

  for (const [property, value] of Object.entries(tiles)) {
    map.setPaintProperty(TILES_LAYER, property as keyof RasterPaint, value);
  }
  map.setLayoutProperty(HILLSHADE_LAYER, 'visibility', visibility(hillshade));
  for (const [property, value] of Object.entries(hillshade ?? {})) {
    map.setPaintProperty(
      HILLSHADE_LAYER,
      property as keyof HillshadePaint,
      value
    );
  }
  map.setPaintProperty(GROUND_LAYER, 'background-color', ground);
  map.setSky(sky);
}

// A plain background instead of real raster tiles: acceptance/integration
// tests don't have network access to tile.osm.ch, and MapLibre needs *some*
// style to construct a map at all (see tests/helpers/webgl.ts for the
// separate, unrelated WebGL constraint on what these tests can assert).
export const TEST_MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: {
        'background-color': '#f1f5f9',
      },
    },
  ],
};
