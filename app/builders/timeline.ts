import { buildBaseURL, buildQueryParams } from '@warp-drive/utilities';
import type { QueryRequestOptions } from '@warp-drive/core/types/request';
import { query as jsonApiQuery } from '@warp-drive/utilities/json-api';
import type { StationTimeline } from 'winds-mobi-client-web/services/store';

// The readings of the given stations over the `durationS` seconds before
// `beforeMs`, one per `intervalS` (see app/utils/timeline.ts). Not
// refreshable: the timeline is a fixed window into the past, opened at one
// moment.
export function timelineQuery(
  ids: string[],
  beforeMs: number,
  durationS: number,
  intervalS: number
): QueryRequestOptions<{ data: StationTimeline[] }> {
  const params = {
    before: beforeMs / 1000,
    duration: durationS,
    // Sorted copy, so the same stations always make the same (cached) URL.
    ids: [...ids].sort(),
    interval: intervalS,
  };
  const baseURL = buildBaseURL({
    resourcePath: 'stations',
    op: 'query',
    identifier: { type: 'station-timeline' },
  });
  const qp = buildQueryParams(params, { arrayFormat: 'repeat' });

  return {
    ...jsonApiQuery<StationTimeline>('station-timeline', params),
    url: `${baseURL}/historic/?${qp}`,
  };
}
