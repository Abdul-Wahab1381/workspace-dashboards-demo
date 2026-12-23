import { useFilters } from './FilterContext';
import { topOrgsData as fallbackData } from '../lib/data';

const tierBadgeStyles = {
  power: 'bg-[rgba(232,163,23,0.15)] text-[var(--amber)] border-[rgba(232,163,23,0.3)]',
  active: 'bg-[rgba(43,175,160,0.15)] text-[var(--teal)] border-[rgba(43,175,160,0.3)]',
  light: 'bg-[rgba(123,108,246,0.15)] text-[var(--violet)] border-[rgba(123,108,246,0.3)]',
  dormant: 'bg-[rgba(138,147,166,0.15)] text-[var(--muted)] border-[rgba(138,147,166,0.3)]',
};

export default function OrgTable({ data }: { data?: any[] }) {
  const { activeCountry, activeTier } = useFilters();

  const displayData = data ? data
    .sort((a, b) => b.totalInteractions - a.totalInteractions)
    .slice(0, 10)
    .map((d, i) => ({
      rank: i + 1,
      flag: d.country === 'Pakistan' ? '🇵🇰' : d.country === 'Philippines' ? '🇵🇭' : d.country === 'Malaysia' ? '🇲🇾' : '🇸🇬',
      org: d.org,
      usage: d.totalInteractions,
      activeDays: d.avgActiveDays,
      tier: d.tier
    })) : fallbackData;

  const filteredData = displayData.filter(org => {
    const countryMatch = activeCountry === 'All Countries' || 
      (activeCountry === 'Pakistan' && org.flag === '🇵🇰') ||
      (activeCountry === 'Philippines' && org.flag === '🇵🇭') ||
      (activeCountry === 'Malaysia' && org.flag === '🇲🇾') ||
      (activeCountry === 'Singapore' && org.flag === '🇸🇬');
    
    const tierMatch = activeTier === 'All Tiers' || 
      (activeTier === 'Power Users' && org.tier === 'power') ||
      (activeTier === 'Active' && org.tier === 'active') ||
      (activeTier === 'Light' && org.tier === 'light') ||
      (activeTier === 'Dormant' && org.tier === 'dormant');

    return countryMatch && tierMatch;
  });
  return (
    <div className="bg-[var(--ink-2)] border border-[var(--line)] rounded-md overflow-hidden">
      <div className="p-[22px] border-b border-[var(--line)]">
        <h3 className="font-[family-name:var(--font-display)] text-[20px] text-[var(--paper)] leading-tight">
          Top 10 Organisations by Total Usage
        </h3>
        <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--muted)] tracking-wider mt-1">
          Combined Feb + Mar interactions
        </p>
      </div>

      <div className="overflow-x-auto w-full">
        <table className="w-full border-collapse text-[11px] md:text-[13px] min-w-[500px] md:min-w-0">
          <thead className="bg-[rgba(0,0,0,0.1)]">
            <tr className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--muted)] tracking-widest border-b border-[var(--line)]">
              <th className="p-[12px] text-left font-normal">#</th>
              <th className="p-[12px] text-left font-normal">Organisation</th>
              <th className="p-[12px] text-right font-normal">Usage</th>
              <th className="p-[12px] text-right font-normal hidden md:table-cell">Active Days</th>
              <th className="p-[12px] text-left font-normal">Tier</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map((row) => (
              <tr 
                key={row.rank} 
                className="border-b border-[var(--line)] border-opacity-50 hover:bg-[rgba(232,163,23,0.03)] transition-colors group"
              >
                <td className="p-[12px] text-[var(--muted)]">{row.rank}</td>
                <td className="p-[12px]">
                  <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--muted)] mr-2">
                    {row.flag}
                  </span>
                  <span className="font-medium text-[var(--paper)]">{row.org}</span>
                </td>
                <td className="p-[12px] text-right text-[var(--paper)] font-[family-name:var(--font-mono)]">
                  {row.usage.toLocaleString()}
                </td>
                <td className="p-[12px] text-right text-[var(--paper)] font-[family-name:var(--font-mono)] hidden md:table-cell">
                  {row.activeDays}
                </td>
                <td className="p-[12px]">
                  <span className={`px-2 py-0.5 rounded-[999px] text-[10px] uppercase font-[family-name:var(--font-mono)] font-semibold border ${tierBadgeStyles[row.tier]}`}>
                    {row.tier}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-[16px] text-[10px] font-[family-name:var(--font-mono)] text-[var(--muted)] uppercase tracking-widest bg-[rgba(0,0,0,0.05)]">
        TOP 10 ACCOUNT FOR <span className="text-[var(--amber)] font-bold">93%</span> OF ALL USAGE
      </div>
    </div>
  );
}
