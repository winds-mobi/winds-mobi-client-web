import windToColour from 'winds-mobi-client-web/helpers/wind-to-colour';

// Sizing and colouring shared by every station arrow. How an arrow is drawn
// (its shape per Arrow style) lives in utils/arrow-style.ts.

const STALE_READING_THRESHOLD = 24 * 60 * 60 * 1000;
export const STALE_STATION_COLOUR = 'rgb(148, 163, 184)';

// Every arrow style is outlined in this colour, to separate it from the map.
export const MARKER_PLAIN_OUTLINE_COLOUR = 'rgb(0, 0, 0)';

// The arrow artwork points north (up) at rotation 0. Wind `direction` is the
// compass bearing the wind blows *from*, and the arrow should point where it
// blows *to*.
export const ARROW_DIRECTION_OFFSET = 180;

// Fresh readings are drawn full size; older ones shrink toward this floor so
// stale stations recede on the map without becoming too small to see or click.
// The floor keeps even day-old stations (already greyed by `colourForWindReading`)
// at half size rather than vanishing.
export const MIN_MARKER_SCALE = 0.5;

// Once a reading reaches this age it sits at the size floor; everything older
// stays there. Readings shrink linearly between fresh and this age.
const MARKER_FULLY_SHRUNK_AGE = 30 * 60 * 1000;

// Scale for a reading of the given age (epoch ms): full size when fresh, shrinking
// linearly to MIN_MARKER_SCALE at MARKER_FULLY_SHRUNK_AGE (≈1/2 size at 30 min)
// and holding the floor for anything older. Future or unknown timestamps are
// treated as fully fresh.
export function scaleForReadingAge(
  timestamp: number,
  now = Date.now()
): number {
  if (!Number.isFinite(timestamp)) {
    return 1;
  }

  const age = now - timestamp;
  if (age <= 0) {
    return 1;
  }

  const progress = Math.min(1, age / MARKER_FULLY_SHRUNK_AGE);
  return 1 - (1 - MIN_MARKER_SCALE) * progress;
}

// Marker scale steps by map zoom, so arrows don't dwarf the map when zoomed
// out to see a whole region. Deliberately discrete steps rather than a
// continuous function: the routed `zoom` query param this reads only updates
// once a pan/zoom gesture settles (see CLAUDE.md's map-state architecture),
// so markers only ever need to hold one of a handful of sizes at a time.
const ZOOM_SCALE_STEPS: readonly (readonly [minZoom: number, scale: number])[] =
  [
    [13, 1],
    [11, 0.8],
    [9, 0.65],
    [7, 0.5],
  ];
export const MIN_ZOOM_MARKER_SCALE = 0.4;

export function scaleForZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) {
    return 1;
  }

  for (const [minZoom, scale] of ZOOM_SCALE_STEPS) {
    if (zoom >= minZoom) {
      return scale;
    }
  }

  return MIN_ZOOM_MARKER_SCALE;
}

// The marker's own box (ring + arrow together, see `map/station-marker.gts`)
// is sized as `BASE_MARKER_SIZE * markerScale` px, so this is a flat
// multiplier on top of the age/zoom scaling below -- tune it to make the
// whole marker (not just the arrow inside it) read bigger or smaller
// overall.
export const ARROW_SCALE = 2;

// Reference marker size (px) at `markerScale` of 1 (fresh reading, full
// zoom, before ARROW_SCALE). The rendered box is always this times the
// combined scale -- see `markerSizePx` in `map/station-marker.gts`.
export const BASE_MARKER_SIZE = 56;

// A reading older than a day is drawn grey rather than in its wind-speed colour.
// `now` is the moment the map shows: the present, or the map timeline's time.
export function colourForWindReading(
  speed: number,
  timestamp: number,
  now = Date.now()
): string {
  if (!Number.isFinite(timestamp)) {
    return windToColour(speed);
  }

  return now - timestamp > STALE_READING_THRESHOLD
    ? STALE_STATION_COLOUR
    : windToColour(speed);
}
