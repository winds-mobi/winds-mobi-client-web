// The map timeline: replaying the past readings of every station on the map.

// One station's readings over a stretch of the timeline, as the API sends them:
// one value per step, column by column, all on one time axis (value `i` is at
// `start + i * interval`), `null` where the station had no reading then.
export interface TimelineSeries {
  // Epoch ms.
  start: number;
  interval: number;
  // °, and km/h rounded to whole numbers.
  directions: readonly (number | null)[];
  speeds: readonly (number | null)[];
  gusts: readonly (number | null)[];
}

// What a marker draws: the shape of a station's own `last`, as far as the
// marker reads it.
export interface MarkerReading {
  timestamp: number;
  direction: number;
  speed: number;
  gusts: number;
}

// The slider moves in steps of this, and the API keeps one reading per step.
export const TIMELINE_STEP_MS = 10 * 60 * 1000;

const HOUR_MS = 60 * 60 * 1000;

// How far back the API serves history.
const HISTORY_MS = 7 * 24 * HOUR_MS;

// Fetched before each day too, so stations that report rarely already have a
// reading at its first step.
const LOOKBACK_MS = HOUR_MS;

// A span of time (epoch ms), both ends included.
export interface TimeRange {
  start: number;
  end: number;
}

function floorToStep(time: number): number {
  return Math.floor(time / TIMELINE_STEP_MS) * TIMELINE_STEP_MS;
}

function ceilToStep(time: number): number {
  return Math.ceil(time / TIMELINE_STEP_MS) * TIMELINE_STEP_MS;
}

// What the timeline can show when opened at `now`: from the oldest step the
// API still has history for (lookback hour included) to the present, both on
// whole steps.
export function availableRange(now: number): TimeRange {
  return {
    start: ceilToStep(now - HISTORY_MS + LOOKBACK_MS),
    end: floorToStep(now),
  };
}

// The local calendar day holding `time`: midnight to the next midnight (23 or
// 25 hours on daylight-saving days).
export function dayOf(time: number): TimeRange {
  const start = new Date(time);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.getTime(), end: end.getTime() };
}

// The same time of day, `days` days later (earlier when negative).
export function shiftDays(time: number, days: number): number {
  const shifted = new Date(time);
  shifted.setDate(shifted.getDate() + days);
  return shifted.getTime();
}

// The part of `day` the timeline can show.
export function reachablePart(day: TimeRange, available: TimeRange): TimeRange {
  return {
    start: Math.max(day.start, available.start),
    end: Math.min(day.end, available.end),
  };
}

export function clampToRange(time: number, range: TimeRange): number {
  return Math.min(range.end, Math.max(range.start, time));
}

// Where `time` lies in `range`, from 0 (its start) to 1 (its end).
export function fractionOf(time: number, range: TimeRange): number {
  return (time - range.start) / (range.end - range.start);
}

// What the API is asked for to show a day: the day and the lookback hour
// before it. The API cuts the end at the present itself, so today's request
// stays the same (and cached) all day.
export function dayRequest(day: TimeRange): {
  beforeMs: number;
  durationS: number;
} {
  return {
    beforeMs: day.end,
    durationS: (day.end - day.start + LOOKBACK_MS) / 1000,
  };
}

// The station's latest reading at or before `at`, if the series has one.
export function readingAt(
  series: TimelineSeries,
  at: number
): MarkerReading | undefined {
  const { start, interval, directions, speeds, gusts } = series;
  let index = Math.min(speeds.length - 1, Math.floor((at - start) / interval));

  for (; index >= 0; index--) {
    const direction = directions[index];
    const speed = speeds[index];

    if (direction != null && speed != null) {
      return {
        timestamp: start + index * interval,
        direction,
        speed,
        gusts: gusts[index] ?? speed,
      };
    }
  }

  return undefined;
}
