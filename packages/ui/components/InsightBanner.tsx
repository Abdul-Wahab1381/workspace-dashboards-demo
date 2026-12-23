export default function InsightBanner({ metadata, kpis }: { metadata?: any, kpis?: any }) {
  const multiplier = metadata?.growthMultiplier || 3;
  
  // Calculate "X in Y" for dormancy
  const total = kpis?.totalLicensedUsers || 191;
  const dormant = kpis?.dormantUsers || 144;
  const ratio = total > 0 ? (dormant / total) : 0.75;
  
  let ratioText = "3 in 4";
  if (ratio > 0.85) ratioText = "9 in 10";
  else if (ratio > 0.78) ratioText = "4 in 5";
  else if (ratio > 0.65) ratioText = "2 in 3";
  else if (ratio > 0.45) ratioText = "1 in 2";
  else if (ratio > 0.3) ratioText = "1 in 3";
  else if (ratio > 0.2) ratioText = "1 in 4";
  else if (ratio > 0.05) ratioText = "a few";
  else ratioText = "almost no";

  return (
    <div 
      className="relative overflow-hidden border border-[var(--amber)] rounded-md px-[28px] py-[24px] mb-8 flex flex-col"
      style={{ background: 'linear-gradient(135deg, #1A2540, #111B2E)' }}
    >
      {/* Decorative radial glow */}
      <div 
        className="absolute top-[-50px] right-[-50px] w-[200px] h-[200px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(232,163,23,0.15) 0%, rgba(232,163,23,0) 70%)' }}
      />
      
      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-4 md:gap-6 items-center mb-4 relative z-10">
        <div className="font-[family-name:var(--font-display)] text-[64px] md:text-[96px] font-bold text-[var(--amber)] tracking-[-3px] leading-[0.85] text-center md:text-left">
          {Math.round(multiplier)}<span className="text-[0.6em] ml-1 align-middle opacity-50">×</span>
        </div>
        
        <div className="font-[family-name:var(--font-display)] text-[18px] md:text-[24px] italic text-[var(--paper)] leading-snug text-center md:text-left">
          AI interactions <span className="text-[var(--amber)] font-bold not-italic text-shadow-glow">more than {Math.floor(multiplier)}×</span> month-over-month—but <span className="text-[var(--amber)] font-bold not-italic">{ratioText} licensed users</span> remain dormant. The platform is working; the rollout isn't reaching everyone.
        </div>
      </div>
      
      <div className="font-[family-name:var(--font-mono)] text-[11px] uppercase text-[var(--muted)] relative z-10">
        Headline finding · Feb → Mar 2026
      </div>
    </div>
  );
}
