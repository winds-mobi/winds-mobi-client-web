import { module, test } from 'qunit';
import type { NextFn } from '@warp-drive/core/request';
import type { RequestContext } from '@warp-drive/core/types/request';
import TimelineHandler from 'winds-mobi-client-web/handlers/timeline';
import { handlerData } from 'winds-mobi-client-web/tests/helpers/handler-data';

// Called directly (no store), like the other handler tests.
function fakeContext(url: string): RequestContext {
  return { request: { url } } as unknown as RequestContext;
}

function fakeNext<T>(payload: unknown): NextFn<T> {
  return (() => Promise.resolve(payload)) as unknown as NextFn<T>;
}

const URL_FOR_DAY =
  'https://winds.mobi/api/2.3/stations/historic/?before=1781560800&duration=90000&ids=a&ids=b&interval=600';

interface TimelineRecord {
  id: string;
  type: string;
  attributes: {
    stationId: string;
    chunkEnd: number;
    start: number;
    interval: number;
    directions: (number | null)[];
    speeds: (number | null)[];
    gusts: (number | null)[];
  };
}

async function handle(url: string, content: unknown) {
  return handlerData(
    await TimelineHandler.request<{ data: TimelineRecord[] }>(
      fakeContext(url),
      fakeNext({ content })
    )
  );
}

module('Unit | Handler | timeline', function () {
  test('makes one record per station and day, in ms', async function (assert) {
    const data = await handle(URL_FOR_DAY, {
      start: 1_781_470_800,
      interval: 600,
      keys: ['w-dir', 'w-avg', 'w-max'],
      stations: {
        a: [
          [10, null],
          [1, 2],
          [5, 6],
        ],
        b: [[], [], []],
      },
    });

    assert.deepEqual(
      data.map((record) => record.id),
      ['a@1781560800', 'b@1781560800']
    );
    assert.deepEqual(data[0], {
      type: 'station-timeline',
      id: 'a@1781560800',
      attributes: {
        stationId: 'a',
        chunkEnd: 1_781_560_800_000,
        start: 1_781_470_800_000,
        interval: 600_000,
        directions: [10, null],
        speeds: [1, 2],
        gusts: [5, 6],
      },
    });
  });

  test('reads each column by its key, in any order', async function (assert) {
    const [record] = await handle(URL_FOR_DAY, {
      start: 0,
      interval: 600,
      keys: ['w-max', 'w-dir', 'w-avg'],
      stations: { a: [[9], [180], [4]] },
    });

    assert.deepEqual(record?.attributes.directions, [180]);
    assert.deepEqual(record?.attributes.speeds, [4]);
    assert.deepEqual(record?.attributes.gusts, [9]);
  });

  test('a key the API leaves out reads as no readings', async function (assert) {
    const [record] = await handle(URL_FOR_DAY, {
      start: 0,
      interval: 600,
      keys: ['w-dir', 'w-avg'],
      stations: { a: [[180], [4]] },
    });

    assert.deepEqual(record?.attributes.gusts, []);
  });

  test('passes other requests through, one station history included', async function (assert) {
    const passedThrough = { content: [{ _id: 1 }] };

    for (const url of [
      'https://winds.mobi/api/2.3/stations/?limit=10',
      'https://winds.mobi/api/2.3/stations/holfuy-1804/historic/?duration=3600',
    ]) {
      const result = await TimelineHandler.request(
        fakeContext(url),
        fakeNext(passedThrough)
      );
      assert.strictEqual(result, passedThrough, url);
    }
  });
});
