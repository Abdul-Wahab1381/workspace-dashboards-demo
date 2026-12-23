import { newsLabRows } from '@dashboards/sample';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

type RawRow = {
  month: string;
  email: string;
  country: string;
  org: string;
  overallUsage: number;
  activeDays: number;
  gmail: number;
  docs: number;
  sheets: number;
  slides: number;
  drive: number;
  meet: number;
  geminiApp: number;
};

export async function GET() {
  try {
    // 1. Demo rows (generated; the original read these from a Google Sheet)
    const rawRows: RawRow[] = newsLabRows();
    if (rawRows.length === 0) {
      return NextResponse.json({ error: 'No data found' }, { status: 404 });
    }

    // 2. Aggregate by User (Email)
    const users = new Map<string, {
      usage: number;
      activeDays: number;
      country: string;
      org: string;
      rows: RawRow[];
    }>();

    rawRows.forEach((r) => {
      if (!users.has(r.email)) {
        users.set(r.email, { usage: 0, activeDays: 0, country: r.country, org: r.org, rows: [] });
      }
      const u = users.get(r.email)!;
      u.usage += r.overallUsage;
      u.activeDays += r.activeDays;
      u.rows.push(r);
    });

    // 3. Compute Metrics
    const totalLicensedUsers = users.size;
    const activeUsers = Array.from(users.values()).filter(u => u.usage > 0).length;
    const activationRate = Number(((activeUsers / totalLicensedUsers) * 100).toFixed(1));
    const totalInteractions = rawRows.reduce((sum, r) => sum + r.overallUsage, 0);
    const totalActiveDaysSum = rawRows.reduce((sum, r) => sum + r.activeDays, 0);
    const avgActiveDays = Number((totalActiveDaysSum / totalLicensedUsers).toFixed(2));
    const dormantUsers = Array.from(users.values()).filter(u => u.usage === 0).length;

    // 4. Funnel Data
    const powerUsersCount = Array.from(users.values()).filter(u => u.usage >= 100).length;
    const funnelData = [
      { stage: 'Licensed', count: totalLicensedUsers },
      { stage: 'Active', count: activeUsers },
      { stage: 'Power Users', count: powerUsersCount }
    ];

    // 5. Status Mix
    const statusMix = { power: 0, active: 0, light: 0, dormant: 0 };
    users.forEach(u => {
      if (u.usage >= 100) statusMix.power++;
      else if (u.usage >= 10) statusMix.active++;
      else if (u.usage >= 1) statusMix.light++;
      else statusMix.dormant++;
    });

    // 6. Country Stats
    const countriesMap = new Map<string, { total: number; active: number; interactions: number }>();
    users.forEach(u => {
      if (!countriesMap.has(u.country)) {
        countriesMap.set(u.country, { total: 0, active: 0, interactions: 0 });
      }
      const c = countriesMap.get(u.country)!;
      c.total++;
      if (u.usage > 0) c.active++;
      c.interactions += u.usage;
    });
    const countryStats = Array.from(countriesMap.entries()).map(([name, s]) => ({
      name,
      totalUsers: s.total,
      activeUsers: s.active,
      totalInteractions: s.interactions,
      activationRate: Number(((s.active / s.total) * 100).toFixed(1))
    }));

    // 7. Monthly Trend
    const trendMap = new Map<string, { Feb: number; Mar: number }>();
    rawRows.forEach(r => {
      const monthKey = r.month.includes('February') ? 'Feb' : 'Mar';
      if (!trendMap.has(r.country)) trendMap.set(r.country, { Feb: 0, Mar: 0 });
      trendMap.get(r.country)![monthKey as 'Feb' | 'Mar'] += r.overallUsage;
    });
    const monthlyTrend = Array.from(trendMap.entries()).map(([country, data]) => ({
      country,
      feb: data.Feb,
      mar: data.Mar
    }));

    // 8. App Mix
    const appMix = {
      gmail: rawRows.reduce((s, r) => s + r.gmail, 0),
      docs: rawRows.reduce((s, r) => s + r.docs, 0),
      sheets: rawRows.reduce((s, r) => s + r.sheets, 0),
      slides: rawRows.reduce((s, r) => s + r.slides, 0),
      drive: rawRows.reduce((s, r) => s + r.drive, 0),
      meet: rawRows.reduce((s, r) => s + r.meet, 0),
      geminiApp: rawRows.reduce((s, r) => s + r.geminiApp, 0),
    };

    // 9. Org Stats
    const orgsMap = new Map<string, { usage: number; activeDaysSum: number; rowCount: number; country: string }>();
    rawRows.forEach(r => {
      if (!orgsMap.has(r.org)) orgsMap.set(r.org, { usage: 0, activeDaysSum: 0, rowCount: 0, country: r.country });
      const o = orgsMap.get(r.org)!;
      o.usage += r.overallUsage;
      o.activeDaysSum += r.activeDays;
      o.rowCount++;
    });
    const orgStats = Array.from(orgsMap.entries()).map(([name, s]) => {
      const usage = s.usage;
      let tier = 'dormant';
      if (usage >= 100) tier = 'power';
      else if (usage >= 10) tier = 'active';
      else if (usage >= 1) tier = 'light';
      
      return {
        org: name,
        country: s.country,
        totalInteractions: usage,
        avgActiveDays: Number((s.activeDaysSum / s.rowCount).toFixed(2)),
        tier
      };
    });

    // 10. Movers (Mar - Feb)
    const orgMoversMap = new Map<string, { Feb: number; Mar: number }>();
    rawRows.forEach(r => {
      const monthKey = r.month.includes('February') ? 'Feb' : 'Mar';
      if (!orgMoversMap.has(r.org)) orgMoversMap.set(r.org, { Feb: 0, Mar: 0 });
      orgMoversMap.get(r.org)![monthKey as 'Feb' | 'Mar'] += r.overallUsage;
    });
    const movers = Array.from(orgMoversMap.entries())
      .map(([org, data]) => ({
        org,
        delta: data.Mar - data.Feb
      }))
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 10);

    // 11. Heatmap
    const heatmap: Record<string, any> = {};
    rawRows.forEach(r => {
      if (!heatmap[r.country]) {
        heatmap[r.country] = { gmail: 0, docs: 0, sheets: 0, slides: 0, drive: 0, meet: 0, geminiApp: 0 };
      }
      heatmap[r.country].gmail += r.gmail;
      heatmap[r.country].docs += r.docs;
      heatmap[r.country].sheets += r.sheets;
      heatmap[r.country].slides += r.slides;
      heatmap[r.country].drive += r.drive;
      heatmap[r.country].meet += r.meet;
      heatmap[r.country].geminiApp += r.geminiApp;
    });

    // 12. Dynamic Narrative Metadata
    const marketCount = countriesMap.size;
    const orgCount = orgsMap.size;
    
    // Growth multiplier (Mar total vs Feb total)
    let febTotal = 0;
    let marTotal = 0;
    rawRows.forEach(r => {
      if (r.month.includes('February')) febTotal += r.overallUsage;
      if (r.month.includes('March')) marTotal += r.overallUsage;
    });
    const growthMultiplier = febTotal > 0 ? Number((marTotal / febTotal).toFixed(1)) : 0;

    const data = {
      kpis: { totalLicensedUsers, activationRate, totalInteractions, avgActiveDays, dormantUsers },
      metadata: { marketCount, orgCount, growthMultiplier },
      funnelData,
      statusMix,
      countryStats,
      monthlyTrend,
      appMix,
      orgStats,
      movers,
      heatmap
    };

    return NextResponse.json(data, {
      headers: { 'Cache-Control': 's-maxage=10, stale-while-revalidate=5' }
    });

  } catch (error: any) {
    console.error('Sheet API Error:', error?.message);
    console.error('Stack:', error?.stack);
    return NextResponse.json({ 
      error: error?.message || 'Unknown error',
      stack: error?.stack 
    }, { status: 500 });
  }
}
