import { arrows } from 'virtual:station-arrows';
import {
  ARROW_DIRECTION_OFFSET,
  MARKER_PLAIN_OUTLINE_COLOUR,
} from 'winds-mobi-client-web/utils/station-arrow';

// The station arrow styles visitors can pick (#221). Every place that draws a
// station arrow (map marker, browser-tab icon, compact cards, Settings
// previews) goes through `stationDrawing` below, so a style is defined once.
export const ARROW_STYLES = ['modern', 'classic', 'barbs'] as const;

export type ArrowStyle = (typeof ARROW_STYLES)[number];

export const DEFAULT_ARROW_STYLE: ArrowStyle = 'modern';

export function isArrowStyle(value: unknown): value is ArrowStyle {
  return ARROW_STYLES.includes(value as ArrowStyle);
}

// One SVG `<path>` of a drawing. A layer without `stroke` is fill-only; one
// with `fill: 'none'` is a stroked line. Consumers render each layer with
// `paint-order="stroke"` and round caps/joins, so an outline grows outward
// instead of eating into the shape.
export interface MarkerLayer {
  d: string;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
}

export interface StationDrawing {
  viewBox: string;
  // "x y": the station's own point, which the drawing rotates about and which
  // sits at the centre of the viewBox.
  rotationCentre: string;
  // Back to front.
  layers: MarkerLayer[];
}

export interface StationDrawingInput {
  style: ArrowStyle;
  isPeak: boolean;
  // Average wind, km/h. Only the wind barbs read it, for their feathers.
  speed: number;
  colour: string;
  // The gusts colour to highlight, or undefined when the gusts aren't
  // highlighted (preference off, or the same colour band as the average).
  gustsColour: string | undefined;
}

// The rotation that turns a drawing (authored pointing up, i.e. downwind) to
// the reading's direction, which is where the wind blows from.
export function drawingTransform(
  drawing: StationDrawing,
  direction: number
): string {
  return `rotate(${direction + ARROW_DIRECTION_OFFSET} ${drawing.rotationCentre})`;
}

export function stationDrawing(input: StationDrawingInput): StationDrawing {
  switch (input.style) {
    case 'classic':
      return arrowDrawing(
        input.isPeak ? arrows.classicPeak : arrows.classicNotPeak,
        CLASSIC_OUTLINE_WIDTH,
        input
      );
    case 'barbs':
      return barbDrawing(input);
    default:
      return arrowDrawing(
        input.isPeak ? arrows.peak : arrows.notPeak,
        MODERN_OUTLINE_WIDTH,
        input
      );
  }
}

// Both arrow styles' shapes are generated at build time from their SVGs under
// public/images (Modern: arrow-not-peak.svg, arrow-peak.svg; Classic, the
// original winds.mobi arrows: arrow-classic-*.svg) by the
// `station-arrows` Vite plugin, so those SVGs are the single source of truth:
// edit an SVG to reshape its arrow. Outline widths are in the arrows'
// canonical units (see build/station-arrow-geometry.mjs); only the outer half
// shows.
const MODERN_OUTLINE_WIDTH = 12;
const CLASSIC_OUTLINE_WIDTH = 8;

// Modern and Classic: an arrow shape from its SVG, with the gusts disc behind it
// showing through the hub hole.
function arrowDrawing(
  geometry: (typeof arrows)[keyof typeof arrows],
  outlineWidth: number,
  { colour, gustsColour }: StationDrawingInput
): StationDrawing {
  const layers: MarkerLayer[] = [];

  if (gustsColour) {
    layers.push({ d: geometry.gustsPath, fill: gustsColour });
  }

  layers.push({
    d: geometry.path,
    fill: colour,
    stroke: MARKER_PLAIN_OUTLINE_COLOUR,
    strokeWidth: outlineWidth,
  });

  return {
    viewBox: geometry.viewBox,
    rotationCentre: geometry.rotationCentre,
    layers,
  };
}

// --- Wind barbs -----------------------------------------------------------
//
// The standard weather-map symbol, drawn around the station at (0, 0) in the
// same canonical units as the arrows. Authored with "up" downwind like the
// arrows, so the staff runs down (+y), towards where the wind comes from, and
// the feathers sit at its far end: a pennant per 50 kt, a full barb per 10 kt
// and a half barb for a remaining 5 kt. Below 5 kt it's a bare staff, still
// showing the direction like every other style. The station symbol is a circle, or a
// triangle for a mountain station, filled with the gusts colour when gusts
// are highlighted.

const KMH_PER_KNOT = 1.852;

const STATION_RADIUS = 44;
const STAFF_END = 260;
// A full barb's reach: across, and further along the staff.
const BARB_X = 120;
const BARB_Y = 50;
const BARB_SPACING = 54;
const PENNANT_BASE = 58;
// Thick enough to read at the default marker size (about 2.5 px of colour
// inside a dark halo).
const LINE_WIDTH = 30;
const HALO_WIDTH = LINE_WIDTH + 16;
// The staff plus the outermost feather and its halo, from the station.
const BARB_VIEW_HALF = STAFF_END + BARB_Y + HALO_WIDTH / 2;

// Speed rounded to the nearest 5 kt, split into feathers.
export function barbFeathers(speedKmh: number): {
  pennants: number;
  barbs: number;
  half: boolean;
} {
  const knots = Number.isFinite(speedKmh)
    ? Math.round(speedKmh / KMH_PER_KNOT / 5) * 5
    : 0;

  return {
    pennants: Math.floor(knots / 50),
    barbs: Math.floor((knots % 50) / 10),
    half: knots % 10 >= 5,
  };
}

const n = (value: number) => String(Math.round(value * 100) / 100);

function circlePath(r: number): string {
  return `M ${n(r)},0 A ${n(r)},${n(r)} 0 1 1 ${n(-r)},0 A ${n(r)},${n(r)} 0 1 1 ${n(r)},0 Z`;
}

function trianglePath(r: number): string {
  // An equilateral triangle around the station point, pointing up.
  const h = r * 1.5;
  return `M 0,${n(-h * 0.66)} L ${n(r * 1.15)},${n(h * 0.5)} L ${n(-r * 1.15)},${n(h * 0.5)} Z`;
}

function barbDrawing({
  isPeak,
  speed,
  colour,
  gustsColour,
}: StationDrawingInput): StationDrawing {
  const { pennants, barbs, half } = barbFeathers(speed);

  const lines: string[] = [`M 0,${n(STATION_RADIUS)} L 0,${n(STAFF_END)}`];
  const pennantPaths: string[] = [];

  let at = STAFF_END;
  for (let i = 0; i < pennants; i++) {
    pennantPaths.push(
      `M 0,${n(at - PENNANT_BASE)} L ${n(BARB_X)},${n(at + BARB_Y - PENNANT_BASE)} L 0,${n(at)} Z`
    );
    at -= PENNANT_BASE + BARB_SPACING / 2;
  }
  for (let i = 0; i < barbs; i++) {
    lines.push(`M 0,${n(at)} L ${n(BARB_X)},${n(at + BARB_Y)}`);
    at -= BARB_SPACING;
  }
  if (half) {
    // A lone half barb sits one step in from the end, so it isn't read as the
    // end of a longer barb.
    if (pennants === 0 && barbs === 0) {
      at -= BARB_SPACING;
    }
    lines.push(`M 0,${n(at)} L ${n(BARB_X / 2)},${n(at + BARB_Y / 2)}`);
  }

  const linePath = lines.join(' ');
  const outline = HALO_WIDTH - LINE_WIDTH;

  // A dark halo under the coloured lines keeps them readable on any map.
  const layers: MarkerLayer[] = [
    {
      d: linePath,
      fill: 'none',
      stroke: MARKER_PLAIN_OUTLINE_COLOUR,
      strokeWidth: HALO_WIDTH,
    },
    ...pennantPaths.map((d) => ({
      d,
      fill: colour,
      stroke: MARKER_PLAIN_OUTLINE_COLOUR,
      strokeWidth: outline,
    })),
    { d: linePath, fill: 'none', stroke: colour, strokeWidth: LINE_WIDTH },
  ];

  layers.push({
    d: isPeak ? trianglePath(STATION_RADIUS) : circlePath(STATION_RADIUS),
    fill: gustsColour ?? colour,
    stroke: MARKER_PLAIN_OUTLINE_COLOUR,
    strokeWidth: outline,
  });

  return {
    viewBox: `${-BARB_VIEW_HALF} ${-BARB_VIEW_HALF} ${BARB_VIEW_HALF * 2} ${BARB_VIEW_HALF * 2}`,
    rotationCentre: '0 0',
    layers,
  };
}
