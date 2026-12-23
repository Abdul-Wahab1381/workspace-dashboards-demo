export type KPIData = {
  label: string;
  value: string | number;
  unit?: string;
  foot: string;
  delta: string;
  deltaType: 'up' | 'down' | 'flat';
  color: 'amber' | 'teal' | 'violet' | 'green' | 'rose';
};

export type FunnelData = {
  stage: string;
  sub: string;
  count: number;
  pct: string;
  widthPct: string;
};

export type ChartData = {
  labels: string[];
  data: number[];
  colors: string[];
};

export type BubbleData = {
  label: string;
  x: number;
  y: number;
  r: number;
  color: string;
};

export type TrendDataset = {
  label: string;
  data: number[];
  color: string;
};

export type TrendData = {
  labels: string[];
  datasets: TrendDataset[];
};

export type MoversData = {
  labels: string[];
  data: number[];
};

export type HeatmapData = {
  countries: string[];
  apps: string[];
  values: Record<string, Record<string, number>>;
};

export type TopOrgData = {
  rank: number;
  flag: string;
  org: string;
  usage: number;
  activeDays: number;
  tier: 'power' | 'active' | 'light' | 'dormant';
};

export type RecommendationData = {
  type: 'priority' | 'opportunity' | 'scale';
  tag: string;
  title: string;
  body: string;
  impact: string;
};

// 1. kpiData
export const kpiData: KPIData[] = [
  { label: 'Total Licensed Users', value: 191, foot: 'Total provisioned licenses', delta: '+12', deltaType: 'up', color: 'violet' },
  { label: 'Activation Rate', value: 24.6, unit: '%', foot: 'Active vs Licensed', delta: '+4.2%', deltaType: 'up', color: 'teal' },
  { label: 'AI Interactions', value: 3891, foot: 'Total prompts & actions', delta: '+850', deltaType: 'up', color: 'amber' },
  { label: 'Avg Active Days', value: 1.09, foot: 'Per active user/month', delta: '-0.1', deltaType: 'down', color: 'rose' },
  { label: 'Dormant Users', value: 144, foot: '0 interactions', delta: '-5', deltaType: 'down', color: 'green' }
];

// 2. funnelData
export const funnelData: FunnelData[] = [
  { stage: 'Licensed', sub: 'Total Provisioned', count: 191, pct: '100%', widthPct: '100%' },
  { stage: 'Logged in', sub: 'Accessed Workspace', count: 172, pct: '90%', widthPct: '90%' },
  { stage: 'Active', sub: '>0 AI actions', count: 47, pct: '24.6%', widthPct: '32%' },
  { stage: 'Power Users', sub: '>5 Active days', count: 13, pct: '6.8%', widthPct: '18%' }
];

// 3. statusDonutData
export const statusDonutData: ChartData = {
  labels: ['Dormant', 'Light', 'Active', 'Power'],
  data: [144, 21, 13, 13],
  colors: ['var(--line)', 'var(--soft)', 'var(--teal)', 'var(--amber)']
};

// 4. countryBubbleData
export const countryBubbleData: BubbleData[] = [
  { label: 'Pakistan', x: 28.0, y: 2769, r: 30, color: 'var(--amber)' },
  { label: 'Philippines', x: 10.9, y: 1058, r: 22, color: 'var(--teal)' },
  { label: 'Malaysia', x: 13.0, y: 464, r: 16, color: 'var(--violet)' },
  { label: 'Singapore', x: 10.0, y: 0, r: 10, color: 'var(--rose)' }
];

// 5. countryActivationData
export const countryActivationData: ChartData = {
  labels: ['Pakistan', 'Philippines', 'Malaysia', 'Singapore'],
  data: [28.0, 10.9, 13.0, 10.0],
  colors: ['var(--amber)', 'var(--teal)', 'var(--violet)', 'var(--rose)']
};

// 6. momTrendData
export const momTrendData: TrendData = {
  labels: ['Feb 2026', 'Mar 2026'],
  datasets: [
    { label: 'Pakistan', data: [711, 2058], color: 'var(--amber)' },
    { label: 'Philippines', data: [316, 742], color: 'var(--teal)' },
    { label: 'Malaysia', data: [83, 381], color: 'var(--violet)' },
    { label: 'Singapore', data: [0, 0], color: 'var(--rose)' }
  ]
};

// 7. appMixData
export const appMixData: ChartData = {
  labels: ['Gemini', 'Sheets', 'Gmail', 'Drive', 'Meet', 'Docs/Slides'],
  data: [3855, 6, 5, 1, 1, 0],
  colors: ['var(--amber)', 'var(--teal)', 'var(--rose)', 'var(--violet)', 'var(--green)', 'var(--soft)']
};

// 8. moversData
export const moversData: MoversData = {
  labels: ['Org Alpha', 'Org Beta', 'Org Gamma', 'Org Delta', 'Org Epsilon', 'Org Zeta', 'Org Eta', 'Org Theta', 'Org Iota', 'Org Kappa'],
  data: [24, 18, 15, 8, 4, -2, -5, -9, -14, -21]
};

// 9. heatmapData
export const heatmapData: HeatmapData = {
  countries: ['Pakistan', 'Philippines', 'Malaysia', 'Singapore'],
  apps: ['Gemini', 'Sheets', 'Gmail', 'Drive', 'Meet'],
  values: {
    Pakistan: { Gemini: 2750, Sheets: 5, Gmail: 4, Drive: 1, Meet: 1 },
    Philippines: { Gemini: 1050, Sheets: 1, Gmail: 1, Drive: 0, Meet: 0 },
    Malaysia: { Gemini: 460, Sheets: 0, Gmail: 0, Drive: 0, Meet: 0 },
    Singapore: { Gemini: 0, Sheets: 0, Gmail: 0, Drive: 0, Meet: 0 }
  }
};

// 10. topOrgsData
export const topOrgsData: TopOrgData[] = [
  { rank: 1, flag: '🇵🇰', org: 'Tech Corp PK', usage: 1200, activeDays: 5.2, tier: 'power' },
  { rank: 2, flag: '🇵🇭', org: 'Innovate PH', usage: 850, activeDays: 4.1, tier: 'power' },
  { rank: 3, flag: '🇵🇰', org: 'Data Systems PK', usage: 420, activeDays: 3.5, tier: 'active' },
  { rank: 4, flag: '🇲🇾', org: 'Cloud Services MY', usage: 310, activeDays: 2.8, tier: 'active' },
  { rank: 5, flag: '🇵🇰', org: 'Web Solutions PK', usage: 150, activeDays: 1.5, tier: 'light' },
  { rank: 6, flag: '🇵🇭', org: 'Mobile Dev PH', usage: 90, activeDays: 1.2, tier: 'light' },
  { rank: 7, flag: '🇸🇬', org: 'Finance SG', usage: 0, activeDays: 0, tier: 'dormant' },
  { rank: 8, flag: '🇲🇾', org: 'Retail Tech MY', usage: 0, activeDays: 0, tier: 'dormant' },
  { rank: 9, flag: '🇵🇰', org: 'Edu Software PK', usage: 0, activeDays: 0, tier: 'dormant' },
  { rank: 10, flag: '🇵🇭', org: 'Health IT PH', usage: 0, activeDays: 0, tier: 'dormant' }
];

// 11. recommendationsData
export const recommendationsData: RecommendationData[] = [
  {
    type: 'priority',
    tag: 'Critical Action',
    title: 'Address Singapore Dormancy',
    body: 'Singapore shows 0% activation despite 10 provisioned licenses. Initiate immediate check-in with regional lead to understand barriers.',
    impact: 'High'
  },
  {
    type: 'opportunity',
    tag: 'Growth Potential',
    title: 'Expand Malaysia Usage',
    body: 'Malaysia has low activation (13%) but active users show good engagement. Consider a targeted training workshop for the 87% dormant users.',
    impact: 'Medium'
  },
  {
    type: 'scale',
    tag: 'Best Practice',
    title: 'Replicate Pakistan Success',
    body: 'Pakistan leads with 28% activation and highest usage. Extract their onboarding playbook and distribute to other regional leads.',
    impact: 'High'
  }
];
