import { module, test } from 'qunit';
import type { NextFn } from '@warp-drive/core/request';
import type { RequestContext } from '@warp-drive/core/types/request';
import HistoryHandler from 'winds-mobi-client-web/handlers/history';
import { handlerData } from 'winds-mobi-client-web/tests/helpers/handler-data';

// `HistoryHandler.request` is called directly here (no store), so the
// `context`/`next` args are faked rather than pulled from a real request
// pipeline — `next` only needs to resolve with the raw upstream payload,
// never anything from `Future`'s abort/stream API.
function fakeContext(url: string): RequestContext {
  return { request: { url } } as unknown as RequestContext;
}

function fakeNext<T>(payload: unknown): NextFn<T> {
  return (() => Promise.resolve(payload)) as unknown as NextFn<T>;
}

module('Unit | Handler | history', function () {
  test('it scopes historic record ids to the station id', async function (assert) {
    const payload = {
      content: [
        {
          _id: 1_774_341_507,
          'w-dir': 112,
          'w-avg': 3,
          'w-max': 7,
          temp: 7.5,
          hum: 70,
        },
      ],
    };

    const holfuyResponse = handlerData(
      await HistoryHandler.request<{
        data: { id: string }[];
      }>(
        fakeContext(
          'https://winds.mobi/api/2.3/stations/holfuy-1804/historic/?duration=435600'
        ),
        fakeNext(payload)
      )
    );

    const otherStationResponse = handlerData(
      await HistoryHandler.request<{
        data: { id: string }[];
      }>(
        fakeContext(
          'https://winds.mobi/api/2.3/stations/holfuy-2222/historic/?duration=435600'
        ),
        fakeNext(payload)
      )
    );

    assert.strictEqual(holfuyResponse[0]?.id, 'holfuy-1804:1774341507');
    assert.strictEqual(otherStationResponse[0]?.id, 'holfuy-2222:1774341507');
    assert.notStrictEqual(holfuyResponse[0]?.id, otherStationResponse[0]?.id);
  });

  test('it reverses newest-first historic API rows into chronological order', async function (assert) {
    const response = handlerData(
      await HistoryHandler.request<{
        data: { id: string; attributes: { timestamp: number } }[];
      }>(
        fakeContext(
          'https://winds.mobi/api/2.3/stations/holfuy-1804/historic/?duration=435600'
        ),
        fakeNext({
          content: [
            {
              _id: 1_774_342_468,
              'w-dir': 167,
              'w-avg': 0,
              'w-max': 0,
              temp: 8.7,
              hum: 65,
            },
            {
              _id: 1_774_341_507,
              'w-dir': 112,
              'w-avg': 3,
              'w-max': 7,
              temp: 7.5,
              hum: 70,
            },
          ],
        })
      )
    );

    assert.deepEqual(
      response.map((record) => record.id),
      ['holfuy-1804:1774341507', 'holfuy-1804:1774342468']
    );
    assert.deepEqual(
      response.map((record) => record.attributes.timestamp),
      [1_774_341_507_000, 1_774_342_468_000]
    );
  });

  test('it only serializes history attributes present in the payload', async function (assert) {
    const response = handlerData(
      await HistoryHandler.request<{
        data: {
          id: string;
          attributes: Record<string, number>;
        }[];
      }>(
        fakeContext(
          'https://winds.mobi/api/2.3/stations/holfuy-1804/historic/?duration=435600&keys=temp&keys=hum&keys=rain'
        ),
        fakeNext({
          content: [
            {
              _id: 1_774_341_507,
              temp: 7.5,
              hum: 70,
              rain: 1.2,
            },
          ],
        })
      )
    );

    assert.deepEqual(response[0]?.attributes, {
      humidity: 70,
      rain: 1.2,
      temperature: 7.5,
      timestamp: 1_774_341_507_000,
    });
    assert.false('direction' in (response[0]?.attributes ?? {}));
    assert.false('speed' in (response[0]?.attributes ?? {}));
    assert.false('gusts' in (response[0]?.attributes ?? {}));
  });

  test("it leaves the map timeline's /stations/historic/ alone", async function (assert) {
    const passedThrough = {
      content: { start: 0, interval: 600, keys: [], stations: {} },
    };

    const result = await HistoryHandler.request(
      fakeContext(
        'https://winds.mobi/api/2.3/stations/historic/?ids=holfuy-1804&duration=3600'
      ),
      fakeNext(passedThrough)
    );

    assert.strictEqual(result, passedThrough);
  });
});
