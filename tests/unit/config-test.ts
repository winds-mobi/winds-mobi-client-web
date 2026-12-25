import { module, test } from 'qunit';
import config from 'winds-mobi-client-web/config/environment';

module('Unit | config', function () {
  test('a non-production build names itself localhost to the API', function (assert) {
    assert.strictEqual(config.apiClientName, 'localhost');
  });
});
