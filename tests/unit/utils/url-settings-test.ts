import { module, test } from 'qunit';
import { setupTest } from 'winds-mobi-client-web/tests/helpers';
import {
  applyUrlSettings,
  defaultUrlSettingValues,
  parseBooleanParam,
  presentUrlSettings,
  urlSettingParams,
} from 'winds-mobi-client-web/utils/url-settings';

module('Unit | Utility | url-settings', function (hooks) {
  setupTest(hooks);

  test('parseBooleanParam reads true/false and 1/0, nothing else', function (assert) {
    assert.true(parseBooleanParam('true'));
    assert.true(parseBooleanParam('1'));
    assert.false(parseBooleanParam('false'));
    assert.false(parseBooleanParam('0'));
    assert.strictEqual(parseBooleanParam('yes'), undefined);
    assert.strictEqual(parseBooleanParam(null), undefined);
  });

  test('urlSettingParams leaves every default out', function (assert) {
    const values = defaultUrlSettingValues();

    assert.deepEqual(urlSettingParams(values), {});

    values.shrinkOldData = false;
    values.arrowStyle = 'barbs';

    assert.deepEqual(urlSettingParams(values), {
      shrinkOldData: 'false',
      arrowStyle: 'barbs',
    });
  });

  test('presentUrlSettings lists only setting params that have a value', function (assert) {
    assert.deepEqual(
      presentUrlSettings({
        arrowSize: 'lg',
        useIconLabels: null,
        zoom: '8',
        menu: 'false',
      }),
      ['arrowSize']
    );
  });

  test('applyUrlSettings stores valid values and skips invalid ones', function (assert) {
    const settings = this.owner.lookup('service:settings');

    applyUrlSettings(settings, {
      shrinkOldData: 'false',
      useIconLabels: 'maybe',
      arrowSize: 'lg',
      arrowStyle: 'nonsense',
      darkTheme: 'eighties',
    });

    assert.false(settings.shrinkOldData);
    assert.false(settings.useIconLabels, 'an unreadable boolean is skipped');
    assert.strictEqual(settings.arrowSize, 'lg');
    assert.strictEqual(
      settings.arrowStyle,
      'modern',
      'an unknown style is skipped'
    );
    assert.strictEqual(settings.darkTheme, 'eighties');
  });

  test('resetToDefaults puts every setting back and leaves nothing stored', function (assert) {
    const settings = this.owner.lookup('service:settings');

    applyUrlSettings(settings, {
      shrinkOldData: 'false',
      betaFeaturesEnabled: 'true',
      arrowStyle: 'barbs',
      lightTheme: 'retro',
    });
    settings.resetToDefaults();

    assert.true(settings.shrinkOldData);
    assert.false(settings.betaFeaturesEnabled);
    assert.strictEqual(settings.arrowStyle, 'modern');
    assert.strictEqual(settings.lightTheme, 'light');
    assert.deepEqual(
      Object.keys(window.localStorage).filter((key) =>
        key.startsWith('settings.')
      ),
      []
    );
  });
});
