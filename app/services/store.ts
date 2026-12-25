import { useRecommendedStore } from '@warp-drive/core';
import type { DefaultCachePolicy } from '@warp-drive/core/store';
import { JSONAPICache } from '@warp-drive/json-api';
import RefreshTrackingHandler from 'winds-mobi-client-web/handlers/refresh-tracking';
import ApiClientHandler from 'winds-mobi-client-web/handlers/api-client';
import StationHandler from 'winds-mobi-client-web/handlers/station';
import HistoryHandler from 'winds-mobi-client-web/handlers/history';
import TimelineHandler from 'winds-mobi-client-web/handlers/timeline';
import { withDefaults } from '@warp-drive/core/reactive';
import type { ObjectSchema } from '@warp-drive/core/types/schema/fields';
import type { ObjectValue } from '@warp-drive/core/types/json/raw';
import { Type } from '@warp-drive/core/types/symbols';
import type { TimelineSeries } from 'winds-mobi-client-web/utils/timeline';

// Embedded object schema: location (no identity, just a shape)
export const LocationSchema: ObjectSchema = {
  type: 'location',
  identity: null,
  fields: [{ name: 'coordinates', kind: 'array' }],
};

export const StationSchema = withDefaults({
  type: 'station',
  fields: [
    { name: '_id', kind: 'field' },
    { name: 'altitude', kind: 'field' },

    // Use location as an embedded object
    {
      name: 'location',
      kind: 'schema-object',
      type: 'location',
    },

    // Derived latitude + longitude from location.coordinates
    {
      name: 'longitude',
      kind: 'derived',
      type: 'unwrap',
      options: {
        path: 'location.coordinates.0',
      },
    },
    {
      name: 'latitude',
      kind: 'derived',
      type: 'unwrap',
      options: {
        path: 'location.coordinates.1',
      },
    },

    { name: 'isPeak', kind: 'field' },
    { name: 'providerName', kind: 'field' },
    { name: 'name', kind: 'field' },
    { name: 'status', kind: 'field' },

    // providerUrl is normalized to a single URL string in the station handler.
    { name: 'providerUrl', kind: 'field' },

    // Flat `last*` fields rather than one nested `last` object. Per Warp
    // Drive's documented cache contract (https://warp-drive.io/llms-full.txt):
    // fields are cached by ResourceKey + FieldName with *replace* semantics --
    // "if a field's value is an object, that object should be the full state
    // of the field not a partial state of the field, we will not deep-merge
    // during upsert." A nested `last` object is one field, so any later
    // request for the same station with a smaller `last` (e.g. the map's
    // lean list query, which only needs `last.w-dir`/`w-avg`/`w-max`) would
    // replace it wholesale, wiping temperature/humidity/rain/pressure
    // moments after the station detail's `findRecord` had populated them.
    // Flat top-level fields are each their own independently-preserved field
    // instead. `last` below is a derived convenience getter so consumers
    // keep reading `station.last.X`.
    { name: 'lastTimestamp', kind: 'field' },
    { name: 'lastDirection', kind: 'field' },
    { name: 'lastSpeed', kind: 'field' },
    { name: 'lastGusts', kind: 'field' },
    { name: 'lastTemperature', kind: 'field' },
    { name: 'lastHumidity', kind: 'field' },
    { name: 'lastRain', kind: 'field' },
    { name: 'lastPressure', kind: 'field' },
    { name: 'last', kind: 'derived', type: 'composeReading' },
  ],
});

// History is a resource schema: its records are fetched and cached by id.
export const HistorySchema = withDefaults({
  type: 'history',
  fields: [
    { name: 'direction', kind: 'field' },
    { name: 'speed', kind: 'field' },
    { name: 'gusts', kind: 'field' },
    { name: 'temperature', kind: 'field' },
    { name: 'humidity', kind: 'field' },
    { name: 'rain', kind: 'field' },
    { name: 'timestamp', kind: 'field' },
  ],
});

// The map timeline: one record per station and day of the timeline (see
// app/utils/timeline.ts), holding that day's readings as the API's compact
// columns. Plain fields rather than a record per reading: a day is ~150
// readings for each of ~500 stations, read only by index.
export const StationTimelineSchema = withDefaults({
  type: 'station-timeline',
  fields: [
    { name: 'stationId', kind: 'field' },
    { name: 'chunkEnd', kind: 'field' },
    { name: 'start', kind: 'field' },
    { name: 'interval', kind: 'field' },
    { name: 'directions', kind: 'field' },
    { name: 'speeds', kind: 'field' },
    { name: 'gusts', kind: 'field' },
  ],
});

export type StationTimeline = TimelineSeries & {
  id: string;
  stationId: string;
  // The end of the day these readings cover (epoch ms).
  chunkEnd: number;

  [Type]: 'station-timeline';
};

export type Station = {
  id: string;
  altitude: number;
  latitude: number;
  longitude: number;
  isPeak: boolean;
  providerName?: string;
  providerUrl?: string;
  name: string;
  last: {
    timestamp: number;
    direction: number;
    speed: number;
    gusts: number;
    temperature: number;
    humidity: number;
    pressure: number;
    rain: number;
  };

  [Type]: 'station';
};

export type History = {
  id: string;
  direction: number;
  speed: number;
  gusts: number;
  temperature: number;
  humidity: number;
  rain: number;
  timestamp: number;

  [Type]: 'history';
};

function isRecordType(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unwrapDerivation(
  record: unknown,
  options: ObjectValue | null
): unknown {
  const path = options?.['path'];

  if (typeof path !== 'string') {
    return undefined;
  }

  return path.split('.').reduce<unknown>((acc, key) => {
    if (Array.isArray(acc)) {
      const index = Number.parseInt(key, 10);

      return Number.isNaN(index) ? undefined : acc[index];
    }
    if (isRecordType(acc)) {
      return acc[key];
    }
    return undefined;
  }, record);
}
unwrapDerivation[Type] = 'unwrap';

// Reassembles the flat `last*` fields (see the comment on StationSchema)
// back into the nested shape consumers read as `station.last`.
function composeReadingDerivation(record: unknown): unknown {
  if (!isRecordType(record)) {
    return undefined;
  }

  return {
    timestamp: record['lastTimestamp'],
    direction: record['lastDirection'],
    speed: record['lastSpeed'],
    gusts: record['lastGusts'],
    temperature: record['lastTemperature'],
    humidity: record['lastHumidity'],
    rain: record['lastRain'],
    pressure: record['lastPressure'],
  };
}
composeReadingDerivation[Type] = 'composeReading';

class AppStore extends useRecommendedStore({
  cache: JSONAPICache,
  schemas: [
    LocationSchema,
    StationSchema,
    HistorySchema,
    StationTimelineSchema,
  ],
  // RefreshTrackingHandler goes first so it sees every request that reaches
  // the network, whichever handler goes on to shape it. ApiClientHandler
  // only adds a header, so its place in the chain doesn't matter.
  handlers: [
    RefreshTrackingHandler,
    ApiClientHandler,
    StationHandler,
    TimelineHandler,
    HistoryHandler,
  ],
  derivations: [unwrapDerivation, composeReadingDerivation],
}) {
  // `useRecommendedStore` configures a `DefaultCachePolicy`; the generic
  // `CachePolicy` type lacks the `invalidateRequestsForType` the refresh
  // service calls.
  declare lifetimes: DefaultCachePolicy;
}

// The store *instance* type — exposes the generic `request<RT>(builder): Future<RT>`,
// unlike `typeof AppStore` (the class), so injecting `store: StoreService` lets call
// sites call `this.store.request(...)` without casting through `unknown`.
export type StoreService = InstanceType<typeof AppStore>;

export default AppStore;

declare module '@ember/service' {
  interface Registry {
    store: StoreService;
  }
}
