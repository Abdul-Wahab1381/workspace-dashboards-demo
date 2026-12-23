export default function Footer() {
  return (
    <footer className="mt-[48px] pt-[24px] border-t border-[var(--line)] pb-8">
      <div className="flex justify-between items-center font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--muted)] tracking-[1.5px]">
        <div className="w-1/3">
          Demo Media Lab — Adoption Intelligence Dashboard · v2.0
        </div>
        
        <div className="w-1/3 text-center">
          <span className="font-[family-name:var(--font-display)] italic text-[var(--amber)] text-[13px] normal-case tracking-normal">
            Demo build · all data is generated sample data
          </span>
        </div>

        <div className="w-1/3 text-right">
          Prepared for executive review
        </div>
      </div>
    </footer>
  );
}
