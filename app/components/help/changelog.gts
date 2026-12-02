import Component from '@glimmer/component';
import { t } from 'ember-intl';
import { ExternalLink } from 'frontile/navigation';
import config from 'winds-mobi-client-web/config/environment';
import { changelogUrlForVersion } from 'winds-mobi-client-web/utils/changelog-link';

export interface HelpChangelogSignature {
  Args: Record<string, never>;
  Blocks: {
    default: [];
  };
  Element: null;
}

export default class HelpChangelog extends Component<HelpChangelogSignature> {
  get version() {
    return config.version;
  }

  get changelogUrl() {
    return changelogUrlForVersion(this.version);
  }

  <template>
    <dt data-test-help-changelog class="font-medium text-neutral-firm">{{t
        "help.changelog.versionLabel"
      }}</dt>
    <dd>
      <ExternalLink data-test-help-changelog-link @href={{this.changelogUrl}}>
        <span data-test-help-changelog-version>{{this.version}}</span>
      </ExternalLink>
    </dd>
  </template>
}
