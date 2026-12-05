import { queryOptions } from '@tanstack/react-query';

import { mockResponse } from '@/lib/mock';

import { emptyPeers, emptySeries, emptyStandby, peers, series, standby } from './mock-data';
import type { EnergyRange } from './schemas';

export const energyKeys = {
  series: (range: EnergyRange) => ['energy', 'series', range] as const,
  peers: ['energy', 'peers'] as const,
  standby: ['energy', 'standby'] as const,
};

export const seriesQuery = (range: EnergyRange) =>
  queryOptions({
    queryKey: energyKeys.series(range),
    queryFn: () => mockResponse((scenario) => (scenario === 'empty' ? emptySeries : series[range])),
  });

export const peersQuery = () =>
  queryOptions({
    queryKey: energyKeys.peers,
    queryFn: () => mockResponse((scenario) => (scenario === 'empty' ? emptyPeers : peers)),
  });

export const standbyQuery = () =>
  queryOptions({
    queryKey: energyKeys.standby,
    queryFn: () => mockResponse((scenario) => (scenario === 'empty' ? emptyStandby : standby)),
  });
