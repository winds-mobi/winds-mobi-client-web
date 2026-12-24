import { modifier } from 'ember-modifier';
import type { Map as MaplibreMap } from 'ember-maplibre-gl';
import {
  watchTheme,
  type Theme,
} from 'winds-mobi-client-web/utils/color-scheme';
import { paintMapForTheme } from 'winds-mobi-client-web/utils/map-style';

// Keeps the map painted for the look worn now (see MapLook in
// utils/map-style.ts): when Appearance changes, or the device's mode does.
// The map is built already painted for the look of the moment, so this only
// repaints; until the map is there it does nothing.
const paintMap = modifier(
  (
    _element: Element,
    [map, lightTheme, darkTheme]: [MaplibreMap | undefined, Theme, Theme]
  ) => {
    if (!map) {
      return;
    }

    return watchTheme(lightTheme, darkTheme, (theme) =>
      paintMapForTheme(map, theme)
    );
  }
);

export default paintMap;
