import { module, test } from 'qunit';
import {
  DEFAULT_COLOR_SCHEME,
  isColorScheme,
} from 'winds-mobi-client-web/utils/color-scheme';

module('Unit | Utility | color-scheme', function () {
  test('the default follows the device', function (assert) {
    assert.strictEqual(DEFAULT_COLOR_SCHEME, 'auto');
  });

  test('isColorScheme accepts only the offered schemes', function (assert) {
    assert.true(isColorScheme('auto'));
    assert.true(isColorScheme('light'));
    assert.true(isColorScheme('dark'));
    assert.false(isColorScheme('night'));
    assert.false(isColorScheme(undefined));
  });
});
