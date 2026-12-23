import { useFilters } from './FilterContext';
import { kpiData as fallbackKpiData } from '../lib/data';

const deltaConfig = {
  up: { bg: 'rgba(61, 164, 99, 0.15)', text: 'var(--green)' },
  down: { bg: 'rgba(226, 90, 90, 0.15)', text: 'var(--rose)' },
  flat: { bg: 'rgba(138, 147, 166, 0.15)', text: 'var(--muted)' }
};

export default function KpiStrip({ data }: { data?: any }) {
  const displayData = Array.isArray(data) ? data : (data ? [
    { label: 'Total Licensed Users', value: data.totalLicensedUsers, foot: 'Total provisioned licenses', delta: '+12', deltaType: 'up', color: 'violet', tooltip: 'Number of Google Workspace accounts provisioned for this selection.' },
    { label: 'Activation Rate', value: data.activationRate, unit: '%', foot: 'Active vs Licensed', delta: '+4.2%', deltaType: 'up', color: 'teal', tooltip: 'Active vs Licensed' },
    { label: 'AI Interactions', value: data.totalInteractions, foot: 'Total prompts & actions', delta: '+850', deltaType: 'up', color: 'amber', tooltip: 'Total AI interactions' },
    { label: 'Avg Active Days', value: data.avgActiveDays, foot: 'Per active user/month', delta: '-0.1', deltaType: 'down', color: 'rose', tooltip: 'Average active days' },
    { label: 'Dormant Users', value: data.dormantUsers, foot: '0 interactions', delta: '-5', deltaType: 'down', color: 'green', tooltip: 'Dormant users' }
  ] : fallbackKpiData);
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-7">
      {displayData.map((kpi, i) => (
        <div 
          key={i} 
          title={kpi.tooltip}
          className={`relative bg-[var(--ink-2)] border border-[var(--line)] rounded-md px-[22px] py-[20px] overflow-hidden flex flex-col ${
            i === 4 ? 'col-span-2 md:col-span-1' : ''
          }`}
        >
          {/* Top colored bar */}
          <div 
            className="absolute top-0 left-0 right-0 h-[2px]" 
            style={{ backgroundColor: `var(--${kpi.color})` }} 
          />
          
          <div className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[2px] text-[var(--muted)] mb-2">
            {kpi.label}
          </div>
          
          <div className="flex items-baseline mb-4">
            <span className="font-[family-name:var(--font-display)] text-[32px] md:text-[42px] font-medium tracking-[-1.5px] leading-none text-[var(--paper)]">
              {typeof kpi.value === 'number' && (kpi.label.includes('Rate') || kpi.label.includes('Days')) ? kpi.value.toFixed(2) : kpi.value}
            </span>
            {kpi.unit && (
              <span className="font-[family-name:var(--font-body)] text-[18px] text-[var(--muted)] ml-1">
                {kpi.unit}
              </span>
            )}
          </div>
          
          <div className="flex justify-between items-center text-[11px] md:text-[12px] font-[family-name:var(--font-body)] text-[var(--soft)] mt-auto gap-2">
            <span className="whitespace-normal md:truncate leading-tight">{kpi.foot}</span>
            <span 
              className="font-[family-name:var(--font-mono)] text-[10px] md:text-[11px] px-1.5 py-0.5 rounded shrink-0"
              style={{ 
                backgroundColor: deltaConfig[kpi.deltaType].bg,
                color: deltaConfig[kpi.deltaType].text 
              }}
            >
              {kpi.delta}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
