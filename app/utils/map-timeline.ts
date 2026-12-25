import { tracked } from '@glimmer/tracking';
import {
  availableRange,
  clampToRange,
  dayOf,
  reachablePart,
  shiftDays,
  TIMELINE_STEP_MS,
  type TimeRange,
} from 'winds-mobi-client-web/utils/timeline';

// Where the map timeline is: closed, or open at a moment of one calendar day.
//
// It replays the stations' readings one day at a time, over the last week.
// `available` is what it can show, fixed when it's opened (up to that moment);
// undefined while it's closed. The day shown is its own state, not derived
// from `at`: the slider runs from 00:00 to 24:00 of it, and 24:00 is already
// the next day's midnight.
export class MapTimeline {
  @tracked available?: TimeRange;
  @tracked private dayStart = 0;
  @tracked at = 0;

  get isOpen(): boolean {
    return this.available !== undefined;
  }

  // The calendar day the slider shows. Only meaningful while open.
  get day(): TimeRange {
    return dayOf(this.dayStart);
  }

  // Opens at `now`, the latest moment it can show.
  open(now: number) {
    const available = availableRange(now);
    this.available = available;
    this.dayStart = dayOf(available.end).start;
    this.at = available.end;
  }

  close() {
    this.available = undefined;
  }

  // Moves to the whole step nearest `at`, within the day shown, never out of
  // it.
  move(at: number) {
    if (this.available === undefined) {
      return;
    }

    const step = Math.round(at / TIMELINE_STEP_MS) * TIMELINE_STEP_MS;
    this.at = clampToRange(step, reachablePart(this.day, this.available));
  }

  // Shows the day `days` days later (earlier when negative), at the same time
  // of day as far as it has data. Days without any data are out of reach.
  changeDay(days: number) {
    if (this.available === undefined) {
      return;
    }

    const day = dayOf(shiftDays(this.day.start, days));
    const reachable = reachablePart(day, this.available);

    if (reachable.start > reachable.end) {
      return;
    }

    this.dayStart = day.start;
    this.at = clampToRange(shiftDays(this.at, days), reachable);
  }
}
