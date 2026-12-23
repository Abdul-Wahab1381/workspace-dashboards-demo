import { funnelData as fallbackFunnelData } from '../lib/data';

const getStageColor = (stage: string) => {
  if (stage === 'Licensed') return 'var(--amber)';
  if (stage === 'Logged in') return 'var(--violet)';
  if (stage === 'Active') return 'var(--teal)';
  if (stage === 'Power Users') return '#FCD34D'; // Brighter amber
  return 'var(--line)';
};

export default function FunnelCard({ data }: { data?: any[] }) {
  const displayData = data ? data.map(d => ({
    stage: d.stage,
    count: d.count,
    sub: d.stage === 'Licensed' ? 'Total Provisioned' : d.stage === 'Active' ? '>0 AI actions' : '>100 total interactions',
    pct: d.stage === 'Licensed' ? '100%' : `${((d.count / data[0].count) * 100).toFixed(1)}%`,
    widthPct: d.stage === 'Licensed' ? '100%' : d.stage === 'Active' ? '32%' : '18%'
  })) : fallbackFunnelData;
  return (
    <div className="bg-[var(--ink-2)] border border-[var(--line)] rounded-md px-[24px] py-[22px]">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h3 className="font-[family-name:var(--font-display)] text-[20px] text-[var(--paper)] leading-tight">
            User Funnel
          </h3>
          <div className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--muted)] tracking-wider mt-1">
            Total Provisioned → Active
          </div>
        </div>
        <div className="bg-[rgba(232,163,23,0.15)] text-[var(--amber)] px-2.5 py-0.5 rounded-[999px] font-[family-name:var(--font-mono)] text-[11px] font-semibold border border-[var(--amber)] border-opacity-30">
          Critical
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {displayData.map((stage) => {
          const color = getStageColor(stage.stage);
          return (
            <div 
              key={stage.stage}
              className="relative rounded-r-md border-l-[3px] overflow-hidden"
              style={{ 
                borderColor: color,
                width: stage.widthPct,
                background: `linear-gradient(to right, color-mix(in srgb, ${color} 15%, transparent), transparent)`
              }}
            >
              <div className="grid grid-cols-[1fr_auto] gap-4 px-[16px] py-[12px] items-center whitespace-nowrap min-w-max">
                <div>
                  <div className="font-[family-name:var(--font-display)] text-[16px] text-[var(--paper)] leading-tight">
                    {stage.stage}
                  </div>
                  <div className="font-[family-name:var(--font-mono)] text-[11px] uppercase text-[var(--muted)] tracking-wider mt-0.5">
                    {stage.sub}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-[family-name:var(--font-display)] text-[24px] text-[var(--paper)] leading-none">
                    {stage.count}
                  </div>
                  <div className="font-[family-name:var(--font-mono)] text-[13px] text-[var(--muted)] mt-1">
                    {stage.pct}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 font-[family-name:var(--font-display)] italic text-[14px] text-[var(--soft)] leading-snug">
        <span className="text-[var(--rose)] not-italic mr-1">Note:</span> 
        The sharp drop from 90% logged in to 24.6% active indicates a failure in onboarding.
      </div>
    </div>
  );
}
