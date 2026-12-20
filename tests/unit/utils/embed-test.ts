import { module, test } from 'qunit';
import {
  apiClientHeaderValue,
  normalizeSite,
} from 'winds-mobi-client-web/utils/embed';

module('Unit | Utility | embed', function () {
  test('normalizeSite reads URLs and bare hosts as URLs', function (assert) {
    assert.strictEqual(
      normalizeSite('https://club-xy.ch/'),
      'https://club-xy.ch'
    );
    assert.strictEqual(normalizeSite(' club-xy.ch '), 'https://club-xy.ch');
    assert.strictEqual(
      normalizeSite('https://club-xy.ch/wetter?x=1'),
      'https://club-xy.ch/wetter'
    );
    assert.strictEqual(
      normalizeSite('flugschule-zürich.ch'),
      'https://xn--flugschule-zrich-uzb.ch',
      'a non-ASCII host becomes punycode, which a header can carry'
    );
    assert.strictEqual(
      normalizeSite('localhost:4200'),
      'https://localhost:4200'
    );
    assert.strictEqual(normalizeSite('   '), undefined);
  });

  test('normalizeSite percent-encodes what is not a URL', function (assert) {
    assert.strictEqual(normalizeSite('Club Zürich'), 'Club%20Z%C3%BCrich');
  });

  test('apiClientHeaderValue prefers the named site, else the app’s own name', function (assert) {
    assert.strictEqual(
      apiClientHeaderValue('club-xy.ch', 'winds.mobi'),
      'https://club-xy.ch'
    );
    assert.strictEqual(apiClientHeaderValue(null, 'winds.mobi'), 'winds.mobi');
    assert.strictEqual(apiClientHeaderValue('  ', 'localhost'), 'localhost');
  });
});
