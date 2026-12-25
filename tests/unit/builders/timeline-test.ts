import { module, test } from 'qunit';
import { timelineQuery } from 'winds-mobi-client-web/builders/timeline';

function url(ids: string[]) {
  const request = timelineQuery(ids, 1_781_560_800_000, 90_000, 600) as {
    url: string;
  };
  return new URL(request.url, 'https://winds.mobi');
}

module('Unit | Builder | timeline', function () {
  test('it asks /stations/historic/ for the window, in seconds', function (assert) {
    const built = url(['b', 'a']);

    assert.strictEqual(
      built.origin + built.pathname,
      'https://winds.mobi/api/2.3/stations/historic/'
    );
    assert.strictEqual(built.searchParams.get('before'), '1781560800');
    assert.strictEqual(built.searchParams.get('duration'), '90000');
    assert.strictEqual(built.searchParams.get('interval'), '600');
  });

  test('it repeats ids, sorted, so the same stations make the same URL', function (assert) {
    assert.deepEqual(url(['b', 'c', 'a']).searchParams.getAll('ids'), [
      'a',
      'b',
      'c',
    ]);
    assert.strictEqual(url(['b', 'a']).href, url(['a', 'b']).href);
  });

  test('it leaves the ids it was given in their order', function (assert) {
    const ids = ['b', 'a'];
    timelineQuery(ids, 0, 60, 600);

    assert.deepEqual(ids, ['b', 'a']);
  });
});
