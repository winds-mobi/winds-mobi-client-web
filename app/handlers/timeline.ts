import type { Handler, NextFn } from '@warp-drive/core/request';
import type { RequestContext } from '@warp-drive/core/types/request';
import { toJsonApiEnvelope } from './json-api';

// `/stations/historic/`: the wind of many stations at once, column by column
// on one shared time axis (see the API's docs for the format).
interface TimelineApiPayload {
  start: number;
  interval: number;
  keys: string[];
  stations: Record<string, (number | null)[][]>;
}

const TIMELINE_URL = /\/stations\/historic\/\?/;

// Reshapes the response into one `station-timeline` record per station and
// requested day: the id carries the day's end (`before`), so the days don't
// overwrite each other in the cache.
const TimelineHandler: Handler = {
  async request<T>(context: RequestContext, next: NextFn<T>) {
    const url = context.request.url;

    if (!url || !TIMELINE_URL.test(url)) {
      return next(context.request);
    }

    const { content } = (await next(context.request)) as unknown as {
      content: TimelineApiPayload;
    };
    const before = new URL(url).searchParams.get('before');
    const column = (key: string) => content.keys.indexOf(key);
    const [direction, speed, gusts] = ['w-dir', 'w-avg', 'w-max'].map(column);

    const data = Object.entries(content.stations).map(
      ([stationId, columns]) => ({
        type: 'station-timeline',
        id: `${stationId}@${before}`,
        attributes: {
          stationId,
          chunkEnd: Number(before) * 1000,
          start: content.start * 1000,
          interval: content.interval * 1000,
          directions: columns[direction!],
          speeds: columns[speed!],
          gusts: columns[gusts!],
        },
      })
    );

    return toJsonApiEnvelope<T>(url, data);
  },
};

export default TimelineHandler;
