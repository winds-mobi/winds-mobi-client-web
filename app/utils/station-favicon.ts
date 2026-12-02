import { colourForWindReading } from 'winds-mobi-client-web/utils/station-arrow';
import {
  drawingTransform,
  stationDrawing,
  type ArrowStyle,
} from 'winds-mobi-client-web/utils/arrow-style';
import type { Station } from 'winds-mobi-client-web/services/store';

// `windToColour` yields the wind-band colour as a CSS custom property reference
// (`var(--color-wind-XX)`), which resolves against the live document for the
// on-map marker. A favicon is rendered as an isolated SVG document where those
// variables are undefined, so resolve them to concrete `rgb(...)` values here.
// Keeping the CSS as the single source of truth (rather than duplicating the
// RGB table) means the favicon tracks any palette change automatically.
function resolveColour(colour: string): string {
  const match = colour.match(/^var\((--[\w-]+)\)$/);

  if (!match || typeof document === 'undefined') {
    return colour;
  }

  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(match[1] as string)
    .trim();

  return value || colour;
}

// Builds an `image/svg+xml` data URI of the station's wind arrow in the chosen
// style, mirroring the on-map marker (see utils/arrow-style.ts): wind-speed
// colour, dark outline, and the gusts colour when the gust band differs,
// rotated to the wind direction, so a selected station's reading is visible in
// the browser tab.
export function stationFaviconDataUri(
  station: Station,
  style: ArrowStyle
): string {
  const { direction, speed, gusts, timestamp } = station.last;
  const windColour = colourForWindReading(speed, timestamp);
  const gustsColour = colourForWindReading(gusts, timestamp);
  const drawing = stationDrawing({
    style,
    isPeak: station.isPeak,
    speed,
    colour: resolveColour(windColour),
    gustsColour:
      gustsColour === windColour ? undefined : resolveColour(gustsColour),
  });

  const paths = drawing.layers
    .map(
      (layer) =>
        `<path d="${layer.d}" fill="${layer.fill}"` +
        (layer.stroke
          ? ` paint-order="stroke" stroke="${layer.stroke}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${layer.strokeWidth}"`
          : '') +
        '/>'
    )
    .join('');

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="${drawing.viewBox}">` +
    `<g transform="${drawingTransform(drawing, direction)}">${paths}</g></svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
