export default function SectionDivider({ 
  num, 
  kicker, 
  title 
}: { 
  num: string; 
  kicker: string; 
  title: string; 
}) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-4 md:gap-5 items-center mt-7 mb-4">
      <div className="font-[family-name:var(--font-display)] italic font-light text-[32px] md:text-[48px] text-[var(--amber)] leading-none tracking-[-2px]">
        {num}
      </div>
      <div>
        <div className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--muted)] tracking-widest mb-1">
          {kicker}
        </div>
        <h2 className="font-[family-name:var(--font-display)] font-medium text-[18px] md:text-[24px] text-[var(--paper)] tracking-[-0.4px]">
          {title}
        </h2>
      </div>
    </div>
  );
}
