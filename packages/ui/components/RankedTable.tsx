import React from 'react';

export interface ColumnDef {
  key: string;
  label: string;
  align?: 'left' | 'center' | 'right';
}

export interface RankedTableProps {
  title: string;
  subtitle?: string;
  columns: ColumnDef[];
  data: any[];
  footerNote?: string;
}

export default function RankedTable({ title, subtitle, columns, data, footerNote }: RankedTableProps) {
  return (
    <div className="bg-[var(--ink-2)] border border-[var(--line)] rounded-md overflow-hidden">
      <div className="p-[22px] border-b border-[var(--line)]">
        <h3 className="font-[family-name:var(--font-display)] text-[20px] text-[var(--paper)] leading-tight">
          {title}
        </h3>
        {subtitle && (
          <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--muted)] tracking-wider mt-1">
            {subtitle}
          </p>
        )}
      </div>

      <div className="overflow-x-auto w-full">
        <table className="w-full border-collapse text-[11px] md:text-[13px] min-w-[500px] md:min-w-0">
          <thead className="bg-[rgba(0,0,0,0.1)]">
            <tr className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--muted)] tracking-widest border-b border-[var(--line)]">
              {columns.map((col, i) => (
                <th key={col.key} className={`p-[12px] font-normal text-${col.align || 'left'}`}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr 
                key={i} 
                className="border-b border-[var(--line)] border-opacity-50 hover:bg-[rgba(232,163,23,0.03)] transition-colors group"
              >
                {columns.map((col) => (
                  <td 
                    key={col.key} 
                    className={`p-[12px] text-[var(--paper)] text-${col.align || 'left'} ${col.key === 'rank' || col.key === 'district' ? '' : 'font-[family-name:var(--font-mono)]'}`}
                  >
                    {col.key === 'rank' ? i + 1 : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="p-[24px] text-center text-[var(--muted)]">
                  No data available
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {footerNote && (
        <div className="p-[16px] text-[10px] font-[family-name:var(--font-mono)] text-[var(--muted)] uppercase tracking-widest bg-[rgba(0,0,0,0.05)]">
          {footerNote}
        </div>
      )}
    </div>
  );
}
