/* Demo rows shaped like the usage sheet: one row per user per month (Feb + Mar). */
export type NewsLabRow = {
  month: string; email: string; country: string; org: string;
  overallUsage: number; activeDays: number;
  gmail: number; docs: number; sheets: number; slides: number; drive: number; meet: number; geminiApp: number;
};

function rngOf(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COUNTRIES: { name: string; users: number; active: number; orgs: string[] }[] = [
  { name: 'Pakistan', users: 118, active: 33, orgs: ['Indus Daily', 'Karakoram Post', 'Lahore Wire', 'Metro Channel PK', 'Sindh Courier', 'Capital Gazette PK', 'Punjab Herald', 'Margalla Media', 'Harbour News PK', 'Five Rivers Press', 'Sunrise Broadcast PK', 'Frontier Times PK', 'Orient Review PK', 'City Beat PK'] },
  { name: 'Philippines', users: 46, active: 5, orgs: ['Luzon Tribune', 'Manila Signal', 'Cebu Daily Wire', 'Pacific Dispatch PH', 'Island Press PH', 'Bayanihan Media', 'Mindanao Review', 'Tagalog Times'] },
  { name: 'Malaysia', users: 23, active: 3, orgs: ['Straits Chronicle', 'Kuala Lumpur Ledger', 'Penang Courier', 'Borneo Post MY', 'Peninsula Wire', 'Orchid Media MY'] },
  { name: 'Singapore', users: 10, active: 0, orgs: ['Marina Bulletin', 'Lion City Press', 'Harbourfront Media SG'] },
];

export function newsLabRows(): NewsLabRow[] {
  const rows: NewsLabRow[] = [];
  const months = ['February 2026', 'March 2026'];
  let uid = 1000;
  for (const c of COUNTRIES) {
    const r = rngOf(`newslab-${c.name}`);
    // which users are active (the rest are licensed but dormant)
    const activeIdx = new Set<number>();
    while (activeIdx.size < c.active) activeIdx.add(Math.floor(r() * c.users));
    for (let i = 0; i < c.users; i++) {
      const org = c.orgs[Math.floor(Math.pow(r(), 1.3) * c.orgs.length)];
      const slug = org.toLowerCase().replace(/[^a-z0-9]+/g, '');
      const email = `user${uid++}@${slug}.example`;
      const active = activeIdx.has(i);
      let total = 0;
      if (active) {
        const x = r();
        total = x < 0.27 ? 100 + Math.round(Math.pow(r(), 1.8) * 700) : x < 0.61 ? 10 + Math.round(r() * 89) : 1 + Math.round(r() * 8);
      }
      const marShare = 0.714;
      months.forEach((month, mi) => {
        const share = mi === 1 ? marShare : 1 - marShare;
        const usage = Math.round(total * share);
        const apps = { gmail: 0, docs: 0, sheets: 0, slides: 0, drive: 0, meet: 0, geminiApp: 0 };
        if (usage > 0) {
          apps.geminiApp = Math.max(1, Math.round(usage * 0.996));
          const extra = Math.max(0, Math.round(usage * 0.004) + (r() < 0.03 ? 1 : 0));
          const keys = ['gmail', 'docs', 'sheets', 'slides', 'drive', 'meet'] as const;
          for (let k = 0; k < extra; k++) apps[keys[Math.floor(r() * keys.length)]]++;
        }
        const overall = Object.values(apps).reduce((a, b) => a + b, 0);
        rows.push({
          month, email, country: c.name, org, overallUsage: overall,
          activeDays: overall > 0 ? Math.min(12, 1 + Math.round(Math.log2(1 + overall) * (0.6 + r() * 0.5))) : 0,
          ...apps,
        });
      });
    }
  }
  return rows;
}
