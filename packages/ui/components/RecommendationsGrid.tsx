import { recommendationsData } from '../lib/data';

const typeColors = {
  priority: 'var(--rose)',
  opportunity: 'var(--amber)',
  scale: 'var(--teal)',
};

export default function RecommendationsGrid() {
  return (
    <div className="grid-responsive-3 mt-4">
      {recommendationsData.map((rec, i) => {
        const color = typeColors[rec.type];
        return (
          <div 
            key={i} 
            className="bg-[var(--ink-2)] border border-[var(--line)] rounded-md px-[20px] py-[18px] relative overflow-hidden flex flex-col"
          >
            {/* Top border accent */}
            <div 
              className="absolute top-0 left-0 right-0 h-[3px]"
              style={{ backgroundColor: color }}
            />

            <div className="flex items-center gap-2 mb-3">
              <span 
                className="font-[family-name:var(--font-mono)] text-[9px] uppercase tracking-[2px] font-bold"
                style={{ color: color }}
              >
                {rec.tag}
              </span>
            </div>

            <h3 className="font-[family-name:var(--font-display)] text-[18px] font-medium text-[var(--paper)] leading-[1.25] mb-3">
              {rec.title}
            </h3>

            <p className="text-[13px] text-[var(--soft)] leading-[1.5] flex-grow">
              {rec.body}
            </p>

            <div className="mt-[12px] pt-[12px] border-t border-[var(--line)]">
              <div className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--muted)] uppercase tracking-wider">
                ESTIMATED IMPACT: <strong className="font-bold" style={{ color: color }}>{rec.impact}</strong>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
