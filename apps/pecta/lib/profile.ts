import { PUNJAB_DISTRICTS, type Profile } from '@dashboards/sample';

/** Demo network A: about 100,000 accounts in roughly 620 generated schools. */
export const PROFILE: Profile = {
  key: 'network-a',
  seed: 'network-a-demo-v1',
  licensed: 100000,
  schools: 620,
  start: '2024-09-01',
  adoption: 1,
  districts: PUNJAB_DISTRICTS,
};
