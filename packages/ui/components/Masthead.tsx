export default function Masthead({ data, minimal, appName, hideIcon }: { data?: any, minimal?: boolean, appName?: string, hideIcon?: boolean }) {
  const marketCount = data?.marketCount || 4;
  const orgCount = data?.orgCount || 42;
  const userCount = data?.userCount || 191;

  return (
    <header className={`grid grid-cols-1 md:grid-cols-[1fr_auto] border-b border-[var(--line)] gap-6 md:gap-0 ${minimal ? 'pb-4 mb-4' : 'pb-6 mb-8'}`}>
      <div>
        <div className={`flex items-center gap-3 ${minimal ? '' : 'mb-6'}`}>
          {!hideIcon && (
            <div className="w-9 h-9 md:w-11 md:h-11 bg-gradient-to-br from-[var(--amber)] to-[var(--amber-2)] flex items-center justify-center font-[family-name:var(--font-display)] font-bold text-[var(--ink)] text-lg md:text-xl rounded">
              N
            </div>
          )}
          <span className={hideIcon 
            ? "font-[family-name:var(--font-display)] font-bold text-[var(--amber)] text-xl md:text-2xl tracking-tight"
            : "font-[family-name:var(--font-mono)] uppercase tracking-widest text-[var(--muted)] text-xs md:text-sm"
          }>
            {appName || 'Demo Media Lab Data Desk'}
          </span>
        </div>
        
        {!minimal && (
          <>
            <h1 className="title font-[family-name:var(--font-display)] text-[32px] md:text-[54px] font-normal tracking-[-1.5px] leading-[0.98]">
              Adoption is the <em className="italic text-[var(--amber)]">story</em> — not the headline number
            </h1>
            
            <p className="font-[family-name:var(--font-body)] text-[15px] text-[var(--soft)] max-w-[680px] mt-[14px]">
              A reframed view of Gemini for Google Workspace deployment across {marketCount} markets, {orgCount} organisations and {userCount} licensed users—built to surface where activation is winning, where it's stalling, and where the next intervention should land.
            </p>
          </>
        )}
      </div>
      
      {!minimal && (
        <div className="hidden md:flex text-right font-[family-name:var(--font-mono)] text-[11px] text-[var(--muted)] leading-loose flex-col justify-end">
          <div>PUBLISHED: APRIL 2026</div>
          <div>
            AUTHOR: <span className="font-[family-name:var(--font-display)] italic text-[var(--amber)] text-[14px]">Demo Data Team</span>
          </div>
          <div>SOURCE: INTERNAL TELEMETRY</div>
        </div>
      )}
    </header>
  );
}
