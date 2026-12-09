import Component from '@glimmer/component';
import { fn } from '@ember/helper';
import { service } from '@ember/service';
import { htmlSafe, type SafeString } from '@ember/template';
import { Button } from 'frontile/buttons';
import { Input } from 'frontile/forms';
import { t, type IntlService } from 'ember-intl';
import CaretLeft from 'ember-phosphor-icons/components/ph-caret-left';
import CaretRight from 'ember-phosphor-icons/components/ph-caret-right';
import X from 'ember-phosphor-icons/components/ph-x';
import timelineKeys from 'winds-mobi-client-web/modifiers/timeline-keys';
import {
  fractionOf,
  reachablePart,
  TIMELINE_STEP_MS,
  type TimeRange,
} from 'winds-mobi-client-web/utils/timeline';

export interface MapTimelineBarSignature {
  Args: {
    // The moment shown (epoch ms), the calendar day holding it, and what the
    // timeline can show at all.
    at: number;
    day: TimeRange;
    available: TimeRange;
    isLoading: boolean;
    onChange: (at: number) => void;
    onChangeDay: (days: number) => void;
    onClose: () => void;
  };
  Element: HTMLDivElement;
}

const SLIDER_MAX = 1000;
interface TickClasses {
  tick: string;
  line: string;
  label: string;
}

// By kind of tick: every 6 hours, every 3, every hour. Phones show the first
// two, labelling only the first; `sm` and up show all three, labelling the
// first two. Whole class strings, so Tailwind finds them.
const TICK_CLASSES: Record<'major' | 'middle' | 'minor', TickClasses> = {
  major: { tick: 'flex', line: 'h-1.5 bg-neutral-firm', label: 'block' },
  middle: {
    tick: 'flex',
    line: 'h-1 bg-neutral-firm/50 sm:h-1.5 sm:bg-neutral-firm',
    label: 'hidden sm:block',
  },
  minor: { tick: 'hidden sm:flex', line: 'h-1 bg-neutral-firm/50', label: '' },
};

// The thumb: Frontile's input is `appearance-none`, which removes the
// browser's own range styling, so the thumb is drawn here and the track below
// (it shows which parts of the day have data).
const THUMB = [
  '[&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow',
  '[&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:shadow',
].join(' ');

// Overrides Frontile's text-field look (`!`: a class override doesn't merge
// with the theme's own, see CLAUDE.md).
const INPUT_CLASSES = {
  base: 'h-full',
  innerContainer: 'h-full',
  input: `block h-full w-full cursor-pointer rounded-full! border-0! bg-transparent! p-0! focus:ring-0! focus-visible:ring-3! ${THUMB}`,
};

function position(fraction: number): string {
  return `${fraction * 100}%`;
}

// The map timeline's controls: a slider over one calendar day (midnight to
// midnight), the previous and next day either side of it, the time shown, and
// a way back to live data. Parts of the day without data (later today, or
// before the oldest history) are greyed out and out of the slider's reach.
export default class MapTimelineBar extends Component<MapTimelineBarSignature> {
  @service declare intl: IntlService;

  sliderMax = SLIDER_MAX;
  inputClasses = INPUT_CLASSES;

  // The part of the day the slider can reach.
  get reachable(): TimeRange {
    return reachablePart(this.args.day, this.args.available);
  }

  // The rail spans the whole day; the reachable part, the input over it and
  // the ticks are placed along it. The input reaches half a thumb past each end
  // of the reachable part, so the thumb's centre lines up with the rail.
  get reachableStyle(): SafeString {
    const start = fractionOf(this.reachable.start, this.args.day);
    const end = fractionOf(this.reachable.end, this.args.day);
    return htmlSafe(
      `left: ${position(start)}; width: ${position(end - start)};`
    );
  }

  get inputStyle(): SafeString {
    const start = fractionOf(this.reachable.start, this.args.day);
    const end = fractionOf(this.reachable.end, this.args.day);
    return htmlSafe(
      `left: calc(${position(start)} - 0.5rem); width: calc(${position(end - start)} + 1rem);`
    );
  }

  // Where the data stops inside the day: at the present on today, at the
  // oldest history on the first day. A stopper marks each.
  get stoppers(): SafeString[] {
    const { day } = this.args;
    const { start, end } = this.reachable;
    return [
      start > day.start ? start : undefined,
      end < day.end ? end : undefined,
    ]
      .filter((time) => time !== undefined)
      .map((time) => htmlSafe(`left: ${position(fractionOf(time, day))};`));
  }

  // A tick every hour, placed by real time so daylight-saving days still line
  // up. Labelled every 6 hours (0, 6, 12, 18, 24); on wider screens also every
  // 3, with the hourly ticks between. Ticks without data are greyed out like
  // the rail.
  get ticks(): {
    style: SafeString;
    label?: string;
    classes: TickClasses;
    isReachable: boolean;
  }[] {
    const { day } = this.args;
    const ticks = [];

    for (let hour = 0; ; hour++) {
      const tick = new Date(day.start);
      tick.setHours(hour);
      const time = tick.getTime();

      if (time > day.end) {
        break;
      }

      const kind =
        hour % 6 === 0 ? 'major' : hour % 3 === 0 ? 'middle' : 'minor';

      ticks.push({
        style: htmlSafe(`left: ${position(fractionOf(time, day))};`),
        isReachable: time >= this.reachable.start && time <= this.reachable.end,
        classes: TICK_CLASSES[kind],
        label:
          kind === 'minor'
            ? undefined
            : time === day.end
              ? '24'
              : String(tick.getHours()),
      });
    }

    return ticks;
  }

  // The slider's right end is the day's closing midnight: shown as 24:00 of
  // that day, not 00:00 of the next.
  get isEndOfDay() {
    return this.args.at >= this.args.day.end;
  }

  get date() {
    return this.intl.formatDate(this.args.day.start, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  }

  get time() {
    if (this.isEndOfDay) {
      return '24:00';
    }

    return this.intl.formatTime(this.args.at, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }

  // Where the thumb's centre is along the rail: the tooltip sits above it.
  get thumbStyle(): SafeString {
    return htmlSafe(
      `left: ${position(fractionOf(this.args.at, this.args.day))};`
    );
  }

  get isNow() {
    return this.args.at >= this.args.available.end;
  }

  get hasPreviousDay() {
    return this.args.day.start > this.args.available.start;
  }

  get hasNextDay() {
    return this.args.day.end <= this.args.available.end;
  }

  step = (steps: number) => {
    this.args.onChange(this.args.at + steps * TIMELINE_STEP_MS);
  };

  // The slider works in thousandths of the reachable part of the day, not in
  // times: its `min`/`max` then never change. Frontile's input sets `value`
  // before the other attributes, so with times, a new day's value would be
  // clamped to the previous day's range and the thumb drawn in the wrong
  // place. The map rounds to whole steps.
  get sliderValue(): string {
    const { start, end } = this.reachable;
    return end > start
      ? String(
          Math.round(((this.args.at - start) / (end - start)) * SLIDER_MAX)
        )
      : '0';
  }

  slide = (value: string) => {
    const { start, end } = this.reachable;
    this.args.onChange(start + (Number(value) / SLIDER_MAX) * (end - start));
  };

  <template>
    <div
      data-test-map-timeline
      class="pointer-events-auto flex w-[min(36rem,calc(100%-2rem))] items-center gap-2 rounded-full border border-neutral-subtle bg-surface-modal/92 px-2 py-1 shadow-lg shadow-slate-900/10 backdrop-blur"
      {{timelineKeys this.step @onClose}}
      ...attributes
    >
      <Button
        aria-label={{t "map.timeline.previousDay"}}
        data-test-map-timeline-previous-day
        disabled={{if this.hasPreviousDay false true}}
        @variant="plain"
        @color="neutral"
        @size="sm"
        @onPress={{fn @onChangeDay -1}}
        class="rounded-full! p-1!"
      >
        <CaretLeft class="size-4!" />
      </Button>

      {{! The rail: px-2 keeps half a thumb free at each end of the day. }}
      <div class="min-w-0 flex-1 px-2 pt-1 pb-3.5">
        {{! template-lint-disable no-inline-styles }}
        <div class="relative h-4">
          <div
            class="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-neutral-subtle"
          ></div>
          <div
            class="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-neutral-soft"
            data-test-map-timeline-reachable
            style={{this.reachableStyle}}
          ></div>
          {{#each this.stoppers as |stopperStyle|}}
            <div
              class="absolute top-1/2 h-3.5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neutral-firm"
              data-test-map-timeline-stopper
              style={{stopperStyle}}
            ></div>
          {{/each}}
          <div class="absolute inset-y-0" style={{this.inputStyle}}>
            <Input
              aria-label={{t "map.timeline.slider"}}
              aria-valuetext="{{this.date}} {{this.time}}"
              data-test-map-timeline-slider
              min="0"
              max={{this.sliderMax}}
              @type="range"
              @value={{this.sliderValue}}
              @onInput={{this.slide}}
              @classes={{this.inputClasses}}
            />
          </div>
          {{#each this.ticks as |tick|}}
            <span
              class="pointer-events-none absolute top-full -translate-x-1/2 flex-col items-center
                {{tick.classes.tick}}
                {{unless tick.isReachable 'opacity-35'}}"
              data-test-map-timeline-tick
              style={{tick.style}}
            >
              <span class="w-px {{tick.classes.line}}"></span>
              {{#if tick.label}}
                <span
                  class="text-[9px] leading-none tabular-nums text-neutral-firm
                    {{tick.classes.label}}"
                >{{tick.label}}</span>
              {{/if}}
            </span>
          {{/each}}
          {{! The time shown, above the thumb (and so above the bar), rather
          than beside the slider: the slider gets the bar's whole width, which
          matters most on a phone. }}
          <div
            class="pointer-events-none absolute bottom-[calc(100%+0.875rem)] -translate-x-1/2 rounded-full border border-neutral-subtle bg-surface-modal px-2.5 py-0.5 text-xs whitespace-nowrap tabular-nums shadow-md shadow-slate-900/10
              {{if @isLoading 'animate-pulse'}}"
            data-test-map-timeline-time
            style={{this.thumbStyle}}
          >
            {{this.date}}
            ·
            <span class="font-semibold">{{this.time}}</span>
            {{#if this.isNow}}
              <span class="text-neutral-firm">· {{t "map.timeline.now"}}</span>
            {{/if}}
          </div>
        </div>
        {{! template-lint-enable no-inline-styles }}
      </div>

      <Button
        aria-label={{t "map.timeline.nextDay"}}
        data-test-map-timeline-next-day
        disabled={{if this.hasNextDay false true}}
        @variant="plain"
        @color="neutral"
        @size="sm"
        @onPress={{fn @onChangeDay 1}}
        class="rounded-full! p-1!"
      >
        <CaretRight class="size-4!" />
      </Button>
      <Button
        aria-label={{t "map.timeline.close"}}
        data-test-map-timeline-close
        @variant="plain"
        @color="neutral"
        @size="sm"
        @onPress={{@onClose}}
        class="rounded-full! p-1!"
      >
        <X class="size-4!" />
      </Button>
    </div>
  </template>
}
