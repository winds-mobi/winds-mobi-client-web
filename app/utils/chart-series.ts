export type TimeSeriesPoint = [number, number | null];

export function buildTimeSeriesData<T>(
  rows: T[] | null | undefined,
  xValue: (row: T) => number,
  yValue: (row: T) => number
) {
  if (!Array.isArray(rows)) {
    return [];
  }

  const pointsByTimestamp = rows.reduce<Map<number, number | null>>(
    (points, row) => {
      const timestamp = xValue(row);

      if (!Number.isFinite(timestamp)) {
        return points;
      }

      const value = yValue(row);

      points.set(timestamp, Number.isFinite(value) ? value : null);

      return points;
    },
    new Map<number, number | null>()
  );

  return [...pointsByTimestamp.entries()].map(
    ([timestamp, value]) => [timestamp, value] as TimeSeriesPoint
  );
}

export type WindbarbPoint = {
  x: number;
  value: number;
  direction: number;
};

// Unlike buildTimeSeriesData's y-value, an invalid speed/direction here
// drops the point entirely rather than keeping a null placeholder: a
// windbarb point with no value never draws a barb anyway (Highcharts'
// windbarb series requires a non-negative numeric value), and there is no
// second series' y-axis alignment to preserve a gap for.
export function buildWindbarbData<T>(
  rows: T[] | null | undefined,
  xValue: (row: T) => number,
  speedValue: (row: T) => number,
  directionValue: (row: T) => number
): WindbarbPoint[] {
  if (!Array.isArray(rows)) {
    return [];
  }

  const pointsByX = rows.reduce<Map<number, WindbarbPoint>>((points, row) => {
    const x = xValue(row);
    const value = speedValue(row);
    const direction = directionValue(row);

    if (
      !Number.isFinite(x) ||
      !Number.isFinite(value) ||
      value < 0 ||
      !Number.isFinite(direction)
    ) {
      return points;
    }

    points.set(x, { x, value, direction });

    return points;
  }, new Map<number, WindbarbPoint>());

  return [...pointsByX.values()];
}

// How far apart direction barbs are drawn: Highcharts' own windbarb
// spacing (its default `groupPixelWidth`).
export const BARB_SPACING_PX = 30;

const MINUTE = 60 * 1000;

// The slot sizes barbs snap to. A fixed set (rather than whatever the zoom
// level works out to) keeps the same readings barbed while panning, and while
// zooming within one slot size.
const BARB_SLOTS = [
  1, 2, 5, 10, 15, 20, 30, 60, 120, 180, 240, 360, 480, 720, 1440,
].map((minutes) => minutes * MINUTE);

// The slot closest to BARB_SPACING_PX at this zoom, so barbs end up roughly
// 20px to 45px apart.
export function barbSlotFor(msPerPixel: number): number {
  const target = msPerPixel * BARB_SPACING_PX;
  const distance = (slot: number) => Math.abs(Math.log(slot / target));

  return BARB_SLOTS.reduce((closest, slot) =>
    distance(slot) < distance(closest) ? slot : closest
  );
}

// The first reading in each `slotMs`-wide slot of time: every barb is one
// real reading, at its own time, never an average of several.
export function firstPerSlot(
  points: WindbarbPoint[],
  slotMs: number
): WindbarbPoint[] {
  const firstBySlot = new Map<number, WindbarbPoint>();

  for (const point of points) {
    const slot = Math.floor(point.x / slotMs);
    const first = firstBySlot.get(slot);

    if (!first || point.x < first.x) {
      firstBySlot.set(slot, point);
    }
  }

  return [...firstBySlot.values()];
}
