import { module, test } from 'qunit';
import {
  ARROW_SIZES,
  DEFAULT_ARROW_SIZE,
  arrowSizeMultiplier,
  isArrowSize,
} from 'winds-mobi-client-web/utils/arrow-size';

module('Unit | Utility | arrow-size', function () {
  test('the default size keeps the arrows as they have always been', function (assert) {
    assert.strictEqual(DEFAULT_ARROW_SIZE, 'md');
    assert.strictEqual(arrowSizeMultiplier(DEFAULT_ARROW_SIZE), 1);
  });

  test('each size is larger than the one before', function (assert) {
    for (let i = 1; i < ARROW_SIZES.length; i++) {
      assert.true(
        arrowSizeMultiplier(ARROW_SIZES[i]!) >
          arrowSizeMultiplier(ARROW_SIZES[i - 1]!),
        `${ARROW_SIZES[i]} is larger than ${ARROW_SIZES[i - 1]}`
      );
    }
  });

  test('isArrowSize accepts only the offered sizes', function (assert) {
    assert.true(isArrowSize('xs'));
    assert.true(isArrowSize('xl'));
    assert.false(isArrowSize('full'));
    assert.false(isArrowSize(undefined));
    assert.false(isArrowSize(2));
  });
});
