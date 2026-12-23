'use client';

import {
  FilterProvider,
  Masthead,
  FilterBar,
  KpiStrip,
  InsightBanner,
  SectionDivider,
  FunnelCard,
  StatusDonut,
  CountryMatrix,
  CountryActivation,
  MomTrend,
  AppMix,
  Movers,
  Heatmap,
  OrgTable,
  RecommendationsGrid,
  Footer
} from "@dashboards/ui";
import { useDashboardData } from "@/hooks/useDashboardData";

export default function Dashboard() {
  const { data, loading, error, lastUpdated } = useDashboardData();

  if (loading) {
    return (
      <div className="fixed inset-0 bg-[var(--ink)] z-50 flex items-center justify-center">
        <div className="text-center">
          <div className="font-[family-name:var(--font-display)] italic text-[24px] text-[var(--amber)] animate-pulse">
            Loading live data...
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--ink)]">
        <div className="text-[var(--rose)] font-[family-name:var(--font-body)] text-lg">
          Failed to load data. Please refresh.
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <FilterProvider>
      <main className="max-w-[1600px] mx-auto min-h-screen font-[family-name:var(--font-body)]">
      <Masthead data={{ 
        marketCount: data.metadata.marketCount, 
        orgCount: data.metadata.orgCount, 
        userCount: data.kpis.totalLicensedUsers 
      }} />
      <FilterBar lastUpdated={lastUpdated} />
      <KpiStrip data={data.kpis} />
      <InsightBanner metadata={data.metadata} kpis={data.kpis} />

      {/* Section 01 */}
      <SectionDivider 
        num="01" 
        kicker="Where the rollout is leaking" 
        title="Adoption Funnel — Licensed → Activated → Engaged → Power" 
      />
      <div className="grid-responsive-3-2 mb-8">
        <FunnelCard data={data.funnelData} />
        <div className="bg-[var(--ink-2)] border border-[var(--line)] rounded-md p-6 flex flex-col">
          <div className="mb-4">
            <h3 className="font-[family-name:var(--font-display)] text-[18px] text-[var(--paper)]">User Status Mix</h3>
          </div>
          <div className="flex-grow flex items-center justify-center">
            <StatusDonut data={data.statusMix} />
          </div>
        </div>
      </div>

      {/* Section 02 */}
      <SectionDivider 
        num="02" 
        kicker="Where adoption is happening" 
        title="Geographic Performance — Markets, Activation & Concentration" 
      />
      <div className="grid-responsive-1-1 mb-8">
        <div className="bg-[var(--ink-2)] border border-[var(--line)] rounded-md p-6">
          <div className="mb-4">
            <h3 className="font-[family-name:var(--font-display)] text-[18px] text-[var(--paper)]">Country Performance Matrix</h3>
          </div>
          <CountryMatrix data={data.countryStats} />
        </div>
        <div className="bg-[var(--ink-2)] border border-[var(--line)] rounded-md p-6">
          <div className="mb-4 flex justify-between items-center">
            <h3 className="font-[family-name:var(--font-display)] text-[18px] text-[var(--paper)]">Activation Rate by Country</h3>
            <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--amber)] bg-[rgba(232,163,23,0.1)] px-2 py-0.5 rounded border border-[var(--amber)] border-opacity-30">Pakistan leads</span>
          </div>
          <CountryActivation data={data.countryStats} />
        </div>
      </div>

      {/* Section 03 */}
      <SectionDivider 
        num="03" 
        kicker="Where momentum is going" 
        title="Month-over-Month Trajectory" 
      />
      <div className="grid-responsive-2-1 mb-8">
        <div className="bg-[var(--ink-2)] border border-[var(--line)] rounded-md p-6">
          <div className="mb-4 flex justify-between items-center">
            <h3 className="font-[family-name:var(--font-display)] text-[18px] text-[var(--paper)]">Monthly Trajectory by Country</h3>
            <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--teal)] bg-[rgba(43,175,160,0.1)] px-2 py-0.5 rounded border border-[var(--teal)] border-opacity-30">+150% overall</span>
          </div>
          <MomTrend data={data.monthlyTrend} />
        </div>
        <div className="bg-[var(--ink-2)] border border-[var(--line)] rounded-md p-6 flex flex-col">
          <div className="mb-4 flex justify-between items-center">
            <h3 className="font-[family-name:var(--font-display)] text-[18px] text-[var(--paper)]">App Mix Concentration</h3>
            <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--rose)] bg-[rgba(226,90,90,0.1)] px-2 py-0.5 rounded border border-[var(--rose)] border-opacity-30 tracking-widest font-bold">Risk</span>
          </div>
          <div className="flex-grow">
            {/* AppMix expects [{ record_type, approx_active_users }]; the sheet API returns { gmail: 5, geminiApp: 6836, ... } */}
            <AppMix data={Object.entries(data.appMix || {}).map(([app, count]) => ({
              record_type: app.replace(/([A-Z])/g, '_$1').toLowerCase(),
              approx_active_users: Number(count) || 0,
            }))} />
          </div>
          <p className="mt-4 font-[family-name:var(--font-display)] italic text-[12px] text-[var(--muted)] text-center">
            Note: Gemini accounts for 99.7% of total AI interactions, highlighting limited cross-app usage.
          </p>
        </div>
      </div>

      {/* Section 04 */}
      <SectionDivider 
        num="04" 
        kicker="Who is driving the numbers" 
        title="Organisation Leaderboard & Movers" 
      />
      <div className="grid-responsive-1-1 mb-8">
        <OrgTable data={data.orgStats} />
        <div className="bg-[var(--ink-2)] border border-[var(--line)] rounded-md p-6">
          <div className="mb-4">
            <h3 className="font-[family-name:var(--font-display)] text-[18px] text-[var(--paper)]">Biggest Movers — Feb → Mar</h3>
          </div>
          <Movers data={data.movers} />
        </div>
      </div>

      {/* Section 05 */}
      <SectionDivider 
        num="05" 
        kicker="Surface-level integration" 
        title="App Footprint by Country" 
      />
      <div className="bg-[var(--ink-2)] border border-[var(--line)] rounded-md p-6 mb-8">
        <div className="mb-4 flex justify-between items-center">
          <h3 className="font-[family-name:var(--font-display)] text-[18px] text-[var(--paper)]">Workspace App Adoption Heatmap</h3>
          <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--soft)] bg-[rgba(200,204,214,0.1)] px-2 py-0.5 rounded border border-[var(--line)]">Integration gap</span>
        </div>
        <Heatmap data={data.heatmap} />
      </div>

      {/* Section 06 */}
      <SectionDivider 
        num="06" 
        kicker="What to do next" 
        title="Strategic Recommendations" 
      />
      <RecommendationsGrid />

      <Footer />
    </main>
    </FilterProvider>
  );
}
