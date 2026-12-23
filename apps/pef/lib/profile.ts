import { PUNJAB_DISTRICTS, type Profile } from '@dashboards/sample';

/** Demo network B: about 48,000 accounts in roughly 330 generated schools. */
export const PROFILE: Profile = {
  key: 'network-b',
  seed: 'network-b-demo-v1',
  licensed: 48000,
  schools: 330,
  start: '2024-11-01',
  adoption: 0.85,
  districts: PUNJAB_DISTRICTS,
};
