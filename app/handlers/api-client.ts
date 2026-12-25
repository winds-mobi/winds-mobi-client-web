import { getOwner } from '@ember/owner';
import type { Handler, NextFn } from '@warp-drive/core/request';
import type { RequestContext } from '@warp-drive/core/types/request';
import config from 'winds-mobi-client-web/config/environment';
import {
  API_CLIENT_HEADER,
  apiClientHeaderValue,
} from 'winds-mobi-client-web/utils/embed';

// Names the caller of every API request in the Winds-Mobi-Client header (#265),
// so the winds.mobi API can tell calls from an embed on a club's website from
// winds.mobi's own: the embed's `site` param, else the embedding page's
// origin, else winds.mobi (localhost outside production). See utils/embed.ts.
const ApiClientHandler: Handler = {
  request<T>(context: RequestContext, next: NextFn<T>) {
    const { store } = context.request;
    const site = store
      ? getOwner(store)?.lookup('controller:application')?.site
      : undefined;

    const headers = new Headers(context.request.headers);
    headers.set(
      API_CLIENT_HEADER,
      apiClientHeaderValue(site, config.apiClientName)
    );

    return next({ ...context.request, headers });
  },
};

export default ApiClientHandler;
