'use client';

import { Fragment, useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FilterProvider, useFilters } from '@dashboards/ui';
import { LayoutDashboard, Users, Map as MapIcon, Shield, Menu, X, Info, FileText, Folder, Image as ImageIcon, Video, FileCode, Link2, File, FileSpreadsheet, Presentation, Globe, PenTool, FileType, School, Search, ChevronRight } from 'lucide-react';
import Footer from '../components/Footer';
import { SCHOOL_DISPLAY_NAMES } from '../lib/schoolNames';

// -----------------------------------------------------------------------------
// Network A dashboard entry
// -----------------------------------------------------------------------------

export default function Page() {
  return (
    <FilterProvider>
      <PectaDashboard />
    </FilterProvider>
  );
}

// -----------------------------------------------------------------------------
// Tooltip Helper
// -----------------------------------------------------------------------------

function InfoTooltip({ text, textColor }: { text: string, textColor?: string }) {
  const [show, setShow] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const ref = useRef<HTMLSpanElement>(null);

  const handleMouseEnter = () => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      let left = rect.left + rect.width / 2;
      const tooltipWidth = 224; // w-56 is 224px
      
      if (left - tooltipWidth / 2 < 10) left = tooltipWidth / 2 + 10;
      if (typeof window !== 'undefined' && left + tooltipWidth / 2 > window.innerWidth - 10) {
        left = window.innerWidth - tooltipWidth / 2 - 10;
      }

      setCoords({
        top: rect.top - 10,
        left: left,
      });
      setShow(true);
    }
  };

  return (
    <>
      <span 
        ref={ref}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={() => setShow(false)}
        className="relative inline-flex items-center ml-1.5 align-middle w-4 h-4 rounded-full text-[10px] font-bold justify-center cursor-help select-none"
        style={{ 
          backgroundColor: textColor ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.08)',
          color: textColor || '#9AA0A6'
        }}
      >
        i
      </span>
      {show && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed z-[9999] bg-[#202124] text-white text-[11px] font-[family-name:var(--font-body)] leading-snug rounded-md px-3 py-2 shadow-lg text-center w-56 pointer-events-none"
          style={{
            top: coords.top,
            left: coords.left,
            transform: 'translate(-50%, -100%)',
          }}
        >
          {text}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#202124]" />
        </div>,
        document.body
      )}
    </>
  );
}

function UnrelatedNotice({ text }: { text: string }) {
  return (
    <div className="absolute inset-0 bg-white/70 backdrop-blur-[1px] flex items-center justify-center rounded-[20px] z-10">
      <span className="bg-[#F1F3F4] text-[#5F6368] text-[12px] font-medium px-4 py-2 rounded-full shadow-sm text-center">
        {text}
      </span>
    </div>
  );
}


// -----------------------------------------------------------------------------
// Custom SVG Trend Chart
// -----------------------------------------------------------------------------

function formatChartDate(isoDate: string): string {
  const d = new Date(isoDate + 'T00:00:00');
  const day = d.getDate();
  const month = d.toLocaleString('en-US', { month: 'short' });
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

function TrendChartSVG({ 
  cumulativeData, dailyData, labels, mode, trueLatestDataDate 
}: { 
  cumulativeData: number[], dailyData: number[], labels: string[], 
  mode: 'daily' | 'cumulative', trueLatestDataDate?: string 
}) {
  const data = mode === 'daily' ? dailyData : cumulativeData;
  const isDaily = mode === 'daily';

  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(700);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(entries => {
      for (let entry of entries) {
        if (entry.contentRect.width > 0) {
          setWidth(entry.contentRect.width);
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  if (!data || data.length === 0) return (
    <div className="h-[280px] flex flex-col items-center justify-center text-[#9AA0A6] text-sm text-center px-8">
      <div>No data available for the selected date range.</div>
      {trueLatestDataDate && <div className="mt-1">Try a range ending on or before {trueLatestDataDate}.</div>}
    </div>
  );

  const height = 320;
  const paddingLeft = 60, paddingRight = 20, paddingTop = 20, paddingBottom = 50;
  const innerWidth = width - paddingLeft - paddingRight;
  const innerHeight = height - paddingTop - paddingBottom;

  const maxVal = Math.max(...data, 10);
  const minVal = Math.min(...data, 0);
  const yRange = maxVal - minVal || 1;
  const yMax = maxVal + yRange * 0.1;
  const yMin = isDaily ? Math.min(0, minVal - yRange * 0.1) : Math.max(0, minVal - yRange * 0.1);
  const yDiff = yMax - yMin || 1;

  const points = data.map((val, i) => {
    const x = paddingLeft + (i / Math.max(1, data.length - 1)) * innerWidth;
    const y = paddingTop + innerHeight - ((val - yMin) / yDiff) * innerHeight;
    return { x, y, val, label: labels[i] };
  });

  const polylineStr = points.map(p => `${p.x},${p.y}`).join(' ');
  const areaStr = `${points[0]?.x},${paddingTop + innerHeight} ${polylineStr} ${points[points.length - 1]?.x},${paddingTop + innerHeight}`;

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map(pct => ({
    y: paddingTop + innerHeight * pct,
    val: yMax - (yMax - yMin) * pct
  }));

  const minLabelSpacingPx = 85; // in the 700-unit viewBox coordinate space
  const xLabels: typeof points = [];
  let lastLabelX = -Infinity;
  points.forEach((p, i) => {
    const isLast = i === points.length - 1;
    if (p.x - lastLabelX >= minLabelSpacingPx || isLast) {
      // If this is forced-last but too close to the previous label, 
      // replace the previous label instead of adding both
      if (isLast && xLabels.length > 0 && p.x - xLabels[xLabels.length - 1].x < minLabelSpacingPx) {
        xLabels[xLabels.length - 1] = p;
      } else {
        xLabels.push(p);
        lastLabelX = p.x;
      }
    }
  });

  const hp = hoverIdx !== null ? points[hoverIdx] : null;
  const tooltipW = 150, tooltipH = 44;
  let tipX = hp ? hp.x - tooltipW / 2 : 0;
  tipX = Math.max(0, Math.min(tipX, width - tooltipW));
  const tipY = hp ? Math.max(4, hp.y - tooltipH - 12) : 0;

  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-[700px] w-full" ref={containerRef}>
        <svg width="100%" height={height} className="block">
        <defs>
          <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4285F4" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#4285F4" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Y-axis title */}
        <text x={16} y={paddingTop + innerHeight / 2} fill="#5F6368" fontSize="11" fontWeight="600"
          transform={`rotate(-90, 16, ${paddingTop + innerHeight / 2})`} textAnchor="middle">
          {isDaily ? "New Logins per Day" : "Users Ever Logged In (Cumulative)"}
        </text>

        {/* Grid lines + y-axis value labels */}
        {gridLines.map((line, i) => (
          <g key={i}>
            <line x1={paddingLeft} y1={line.y} x2={width - paddingRight} y2={line.y} stroke="#EDEDED" strokeWidth="1" />
            <text x={paddingLeft - 10} y={line.y + 4} textAnchor="end" fill="#9AA0A6" fontSize="11">
              {Math.round(line.val).toLocaleString()}
            </text>
          </g>
        ))}

        {/* X-axis date labels */}
        {xLabels.map((p, i) => (
          <text key={i} x={p.x} y={height - paddingBottom + 20} textAnchor="middle" fill="#9AA0A6" fontSize="10">
            {formatChartDate(p.label)}
          </text>
        ))}
        {/* X-axis title */}
        <text x={paddingLeft + innerWidth / 2} y={height - 4} textAnchor="middle" fill="#5F6368" fontSize="11" fontWeight="600">
          Date
        </text>

        {isDaily ? (
          points.map((p, i) => {
            const barW = Math.max(4, (innerWidth / Math.max(1, points.length)) * 0.6);
            const baselineY = paddingTop + innerHeight - ((0 - yMin) / yDiff) * innerHeight;
            let h = baselineY - p.y;
            let y = p.y;
            if (h < 0) {
              h = -h;
              y = baselineY;
            }
            h = Math.max(h, 2); // visible sliver minimum
            
            return (
              <g key={i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} className="cursor-pointer">
                <rect x={p.x - barW / 2} y={y} width={barW} height={h} fill="#4285F4" rx="3" />
                <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                <circle cx={p.x} cy={p.y} r={hoverIdx === i ? 7 : 0} fill="#fff" stroke="#4285F4" strokeWidth={hoverIdx === i ? 2 : 0} />
              </g>
            );
          })
        ) : (
          <>
            {points.length > 1 && <polygon points={areaStr} fill="url(#trendGradient)" />}
            {points.length > 1 && <polyline points={polylineStr} fill="none" stroke="#4285F4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
            {points.map((p, i) => (
              <g key={i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} className="cursor-pointer">
                <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                <circle cx={p.x} cy={p.y} r={hoverIdx === i ? 7 : 5} fill="#fff" stroke="#4285F4" strokeWidth="2" />
              </g>
            ))}
          </>
        )}

        {/* Tooltip rendered natively in SVG - no more positioning bugs */}
        {hp && (
          <g pointerEvents="none">
            <rect x={tipX} y={tipY} width={tooltipW} height={tooltipH} rx="8" fill="#202124" />
            <text x={tipX + tooltipW / 2} y={tipY + 18} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">
              {formatChartDate(hp.label)}
            </text>
            <text x={tipX + tooltipW / 2} y={tipY + 33} textAnchor="middle" fill="#fff" fontSize="11">
              {hp.val.toLocaleString()} {isDaily ? 'new logins' : 'total ever logged in'}
            </text>
          </g>
        )}
      </svg>
      {/* Simple legend */}
      <div className="flex items-center gap-2 mt-2 text-[12px] text-[#5F6368]">
        {isDaily ? (
          <span className="w-3 h-3 rounded-[3px] bg-[#4285F4] inline-block" />
        ) : (
          <span className="w-3 h-[3px] rounded-full bg-[#4285F4] inline-block" />
        )}
        <span>{isDaily ? 'New logins per day' : 'Ever Logged In (cumulative)'}</span>
      </div>
      </div>
    </div>
  );
}

function AppUsageBarChart({ data, totalLicensed, unitLabel = 'accounts' }: { data: { app: string, activeUsers: number }[], totalLicensed: number, unitLabel?: string }) {
  if (!data || data.length === 0) {
    return <div className="h-[200px] flex items-center justify-center text-[#9AA0A6] text-sm">No data for this range</div>;
  }
  const COLORS = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  const formatName = (str: string) => str.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  const maxVal = Math.max(...data.map(d => d.activeUsers), 1);

  return (
    <div className="flex flex-col gap-3">
      {data.map((d, i) => {
        const pct = (d.activeUsers / maxVal) * 100;
        return (
          <div key={d.app} className="flex items-center gap-3">
            <div className="w-40 flex-shrink-0 text-[13px] font-medium text-[#202124] truncate">
              {formatName(d.app)}
            </div>
            <div className="flex-1 relative h-7 bg-[#F1F3F4] rounded-md overflow-hidden">
              <div
                className="absolute left-0 top-0 h-full rounded-md transition-all duration-300"
                style={{ width: `${Math.max(pct, 3)}%`, backgroundColor: COLORS[i % COLORS.length] }}
              />
              <div className="absolute inset-0 flex items-center justify-end pr-2">
                <span className="text-[12px] font-bold text-[#202124] bg-white/70 px-1.5 rounded">
                  {d.activeUsers.toLocaleString()} of {totalLicensed.toLocaleString()} {unitLabel}
                </span>
              </div>
            </div>
            <div className="w-12 flex-shrink-0 text-right text-[13px] font-bold text-[#202124]">
              {totalLicensed > 0 ? ((d.activeUsers / totalLicensed) * 100).toFixed(1) : '0.0'}%
            </div>
          </div>
        );
      })}
    </div>
  );
}

const APP_ICON_MAP: Record<string, { icon: string; accent: string }> = {
  'Gmail': { icon: '/icons/apps/gmail.svg', accent: '#EA4335' },
  'Drive': { icon: '/icons/apps/drive.svg', accent: '#4285F4' },
  'Calendar': { icon: '/icons/apps/calendar.svg', accent: '#4285F4' },
  'Classroom': { icon: '/icons/apps/classroom.svg', accent: '#34A853' },
  'Meet': { icon: '/icons/apps/meet.svg', accent: '#00897B' },
  'Chat': { icon: '/icons/apps/chat.svg', accent: '#34A853' },
  'Read Along': { icon: '/icons/apps/read-along.svg', accent: '#4285F4' },
  'Gemini For Workspace': { icon: '/icons/apps/gemini.svg', accent: '#8E75B2' },
  'Google Forms': { icon: '/icons/content-types/forms.svg', accent: '#7248B9' },
  'Gemini (Standalone)': { icon: '/icons/apps/gemini.svg', accent: '#8E75B2' },
  'Gemini (In-App Only)': { icon: '/icons/apps/gemini.svg', accent: '#6A4C93' },
};

function AppSparkline({ data, labels, color }: { data: number[]; labels: string[]; color: string }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length < 2) {
    return <div className="h-7 flex items-center text-[10px] text-[#BDC1C6]">Not enough data</div>;
  }

  const w = 200;
  const h = 28;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const stepX = w / (data.length - 1);
  const points = data.map((v, i) => ({
    x: i * stepX,
    y: h - ((v - min) / range) * h,
  }));
  const linePath = `M${points.map(p => `${p.x},${p.y}`).join(' L')}`;
  const areaPath = `M0,${h} L${points.map(p => `${p.x},${p.y}`).join(' L')} L${w},${h} Z`;

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * w;
    const idx = Math.round(relX / stepX);
    setHoverIdx(Math.min(Math.max(idx, 0), data.length - 1));
  };

  const hovered = hoverIdx !== null ? points[hoverIdx] : null;
  const formatDate = (d: string) => {
    const dt = new Date(d);
    return isNaN(dt.getTime()) ? d : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="relative w-full h-7">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        className="w-full h-7 cursor-crosshair"
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <path d={areaPath} fill={color} opacity={0.12} />
        <path d={linePath} fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
        {hovered && (
          <>
            <line x1={hovered.x} y1={0} x2={hovered.x} y2={h} stroke={color} strokeWidth={0.75} strokeDasharray="2,2" opacity={0.5} />
            <circle cx={hovered.x} cy={hovered.y} r={2.5} fill={color} stroke="#fff" strokeWidth={1} />
          </>
        )}
      </svg>
      {hovered && hoverIdx !== null && (
        <div
          className="absolute -top-9 px-2 py-1 rounded-md bg-[#202124] text-white text-[10px] font-medium whitespace-nowrap pointer-events-none shadow-lg z-10"
          style={{
            left: `${(hovered.x / w) * 100}%`,
            transform: `translateX(${hovered.x < w * 0.15 ? '0%' : hovered.x > w * 0.85 ? '-100%' : '-50%'})`,
          }}
        >
          <span className="text-[#9AA0A6]">{formatDate(labels[hoverIdx])}</span>{' '}
          <span className="font-bold">{data[hoverIdx].toLocaleString()}</span>
        </div>
      )}
    </div>
  );
}

function AppRing({ pct, color }: { pct: number; color: string }) {
  const size = 44;
  const strokeWidth = 4;
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, Math.max(0, pct)) / 100) * circ;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#E8EAED" strokeWidth={strokeWidth} fill="transparent" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          fill="transparent"
        />
      </svg>
      <span className="absolute text-[9px] font-bold text-[#202124]">{pct.toFixed(1)}%</span>
    </div>
  );
}

function AppUsageScorecards({ data, totalLicensed, unitLabel = 'accounts', dailyUsage = [] }: { data: { app: string, activeUsers: number }[], totalLicensed: number, unitLabel?: string, dailyUsage?: any[] }) {
  if (!data || data.length === 0) {
    return <div className="h-[200px] flex items-center justify-center text-[#9AA0A6] text-sm">No data for this range</div>;
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {data.map((d) => {
        const pct = totalLicensed > 0 ? (d.activeUsers / totalLicensed) * 100 : 0;
        const meta = APP_ICON_MAP[d.app] || { icon: '/icons/apps/generic.svg', accent: '#9AA0A6' };
        const trendRows = dailyUsage
          .filter((r: any) => r.app_name === d.app)
          .sort((a: any, b: any) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
        const trend = trendRows.map((r: any) => Number(r.distinct_active_users) || 0);
        const trendLabels = trendRows.map((r: any) => r.event_date);

        return (
          <div key={d.app} className="bg-white rounded-2xl border border-[#E8EAED] p-4 flex flex-col gap-1 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <img
                src={meta.icon}
                alt={d.app}
                className="h-9 w-9 object-contain"
                onError={(e) => { (e.target as HTMLImageElement).src = '/icons/apps/generic.svg'; }}
              />
              <AppRing pct={pct} color={meta.accent} />
            </div>
            <div className="text-[13px] font-semibold text-[#202124] truncate mt-2">{d.app}</div>
            <div className="text-[24px] font-bold text-[#202124] leading-none">{d.activeUsers.toLocaleString()}</div>
            <div className="text-[11px] text-[#9AA0A6] mb-2">of {totalLicensed.toLocaleString()} {unitLabel}</div>
            <div className="border-t border-[#F1F3F4] pt-2">
              <AppSparkline data={trend} labels={trendLabels} color={meta.accent} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

const CONTENT_TYPE_ICON_MAP: Record<string, { type: 'image' | 'lucide'; src?: string; Icon?: any; color: string }> = {
  'Google Docs':     { type: 'image',  src: '/icons/content-types/docs.svg',   color: '#4285F4' },
  'Google Sheets':   { type: 'image',  src: '/icons/content-types/sheets.svg', color: '#34A853' },
  'Google Slides':   { type: 'image',  src: '/icons/content-types/slides.svg', color: '#FBBC04' },
  'Google Forms':    { type: 'image',  src: '/icons/content-types/forms.svg',  color: '#7248B9' },
  'Google Sites':    { type: 'lucide', Icon: Globe,           color: '#009688' },
  'Google Drawings': { type: 'lucide', Icon: PenTool,         color: '#EA4335' },
  'PDFs':            { type: 'lucide', Icon: FileText,        color: '#EA4335' },
  'Folders':         { type: 'lucide', Icon: Folder,          color: '#FBBC04' },
  'JPEG Images':     { type: 'lucide', Icon: ImageIcon,       color: '#4285F4' },
  'PNG Images':      { type: 'lucide', Icon: ImageIcon,       color: '#4285F4' },
  'MS Word':         { type: 'lucide', Icon: FileText,        color: '#2B579A' },
  'MS Excel':        { type: 'lucide', Icon: FileSpreadsheet, color: '#217346' },
  'MS PowerPoint':   { type: 'lucide', Icon: Presentation,    color: '#D24726' },
  'MP4 Videos':      { type: 'lucide', Icon: Video,           color: '#EA4335' },
  'Other Videos':    { type: 'lucide', Icon: Video,           color: '#9AA0A6' },
  'Text Files':      { type: 'lucide', Icon: FileType,        color: '#5F6368' },
  'HTML Files':      { type: 'lucide', Icon: FileCode,        color: '#FBBC04' },
  'Shortcuts':       { type: 'lucide', Icon: Link2,           color: '#4285F4' },
  'Other':           { type: 'lucide', Icon: File,            color: '#9AA0A6' },
};

function ContentTypeScorecards({ data, totalItems, dailyTrend = [], contentTypesList }: { data: { app: string, activeUsers: number }[], totalItems: number, dailyTrend?: any[], contentTypesList: { key: string, label: string }[] }) {
  if (!data || data.length === 0) {
    return <div className="h-[200px] flex items-center justify-center text-[#9AA0A6] text-sm">No data for this range</div>;
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {data.map((d) => {
        const pct = totalItems > 0 ? (d.activeUsers / totalItems) * 100 : 0;
        const meta = CONTENT_TYPE_ICON_MAP[d.app] || { type: 'lucide' as const, Icon: File, color: '#9AA0A6' };
        const ctDef = contentTypesList.find(ct => ct.label === d.app);
        const trend = ctDef ? dailyTrend.map((r: any) => Number(r[ctDef.key]) || 0) : [];
        const trendLabels = ctDef ? dailyTrend.map((r: any) => r.event_date) : [];

        // HIDE ALL BUT 4 (Folders, PDFs, Other, MS Word etc. are hidden here to preserve grandTotal percentage calculation)
        if (!['Google Docs', 'Google Sheets', 'Google Slides', 'Google Forms'].includes(d.app)) {
          return null;
        }

        return (
          <div key={d.app} className="bg-white rounded-2xl border border-[#E8EAED] p-4 flex flex-col gap-1 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              {meta.type === 'image' ? (
                <img
                  src={meta.src}
                  alt={d.app}
                  className="h-9 w-9 object-contain"
                  onError={(e) => { (e.target as HTMLImageElement).src = '/icons/apps/generic.svg'; }}
                />
              ) : (
                <div className="h-9 w-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${meta.color}1A` }}>
                  <meta.Icon className="h-5 w-5" style={{ color: meta.color }} />
                </div>
              )}
              <AppRing pct={pct} color={meta.color} />
            </div>
            <div className="text-[13px] font-semibold text-[#202124] truncate mt-2">{d.app}</div>
            <div className="text-[24px] font-bold text-[#202124] leading-none">{d.activeUsers.toLocaleString()}</div>
            <div className="text-[11px] text-[#9AA0A6] mb-2">of {totalItems.toLocaleString()} items</div>
            <div className="border-t border-[#F1F3F4] pt-2">
              <AppSparkline data={trend} labels={trendLabels} color={meta.color} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ContentTypeUsageSummary({ startStr, endStr, districts }: { startStr: string, endStr: string, districts: string[] }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchContentTypes() {
      if (!startStr) return;
      const effectiveStart = startStr === '1970-01-01' ? '2023-01-01' : startStr;
      setLoading(true);
      try {
        const distQuery = districts.length > 0 ? '&' + districts.map(d => `district=${encodeURIComponent(d)}`).join('&') : '';
        const res = await fetch(`/api/pecta-content-type-detail?start_date=${effectiveStart}&end_date=${endStr}${distQuery}`);
        const json = await res.json();
        setData(json);
      } catch (e) {
        console.error('Failed to load Content Type summary', e);
      } finally {
        setLoading(false);
      }
    }
    fetchContentTypes();
  }, [startStr, endStr, districts]);

  const contentTypesList = [
    { key: 'google_docs', label: 'Google Docs' },
    { key: 'google_sheets', label: 'Google Sheets' },
    { key: 'google_slides', label: 'Google Slides' },
    { key: 'google_forms', label: 'Google Forms' },
    { key: 'google_sites', label: 'Google Sites' },
    { key: 'google_drawings', label: 'Google Drawings' },
    { key: 'pdfs', label: 'PDFs' },
    { key: 'folders', label: 'Folders' },
    { key: 'jpeg_images', label: 'JPEG Images' },
    { key: 'png_images', label: 'PNG Images' },
    { key: 'ms_word', label: 'MS Word' },
    { key: 'ms_excel', label: 'MS Excel' },
    { key: 'ms_powerpoint', label: 'MS PowerPoint' },
    { key: 'mp4_videos', label: 'MP4 Videos' },
    { key: 'other_videos', label: 'Other Videos' },
    { key: 'text_files', label: 'Text Files' },
    { key: 'html_files', label: 'HTML Files' },
    { key: 'shortcuts', label: 'Shortcuts' },
    { key: 'other', label: 'Other' }
  ];

  const totals = contentTypesList.map(ct => ({
    app: ct.label,
    activeUsers: (data?.dailyTrend || []).reduce((sum: number, d: any) => sum + (Number(d[ct.key]) || 0), 0)
  }));

  const grandTotal = totals.reduce((sum, t) => sum + t.activeUsers, 0);
  const ranked = [...totals].sort((a, b) => b.activeUsers - a.activeUsers).slice(0, 8);

  return (
    <div className="mt-8 pt-6 border-t border-[#E8EAED]">
      <p className="text-[12px] text-[#9AA0A6] mb-4 flex items-center gap-2">
        Number of items of each content type in Google Drive during the selected date range, out of all content items in that range
        <InfoTooltip text="Count of items of each content type created or touched at least once in the selected date range, out of all content items across every type. Different from App Usage above — this counts items, not distinct users." />
        {loading && (
          <span className="text-[10px] font-normal text-[#9AA0A6] flex items-center gap-1 bg-[#F1F3F4] px-1.5 py-0.5 rounded-full ml-2">
            <svg className="animate-spin h-2.5 w-2.5 text-[#1A73E8]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Updating...
          </span>
        )}
      </p>
      <div className="flex-1 flex flex-col justify-center">
        <ContentTypeScorecards data={ranked} totalItems={grandTotal} dailyTrend={data?.dailyTrend || []} contentTypesList={contentTypesList} />
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Custom CSS Donut Chart
// -----------------------------------------------------------------------------

function DonutChart({ data }: { data: any[] }) {
  if (!data || data.length === 0) return <div className="h-[240px] flex items-center justify-center text-[#9AA0A6] text-sm">No app data available</div>;

  const COLORS = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  
  // Sort and take top 6
  const sorted = [...data].sort((a, b) => b.approx_active_users - a.approx_active_users).slice(0, 6);
  const total = sorted.reduce((sum, item) => sum + item.approx_active_users, 0);

  let currentAngle = 0;
  const conicStops = sorted.map((item, i) => {
    const pct = item.approx_active_users / total;
    const startAngle = currentAngle;
    const endAngle = currentAngle + (pct * 360);
    currentAngle = endAngle;
    return `${COLORS[i % COLORS.length]} ${startAngle}deg ${endAngle}deg`;
  });

  const formatName = (str: string) => str.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  return (
    <div className="flex flex-col items-center">
      <div 
        className="relative w-[180px] h-[180px] rounded-full mt-4 mb-6 shadow-sm"
        style={{ background: `conic-gradient(${conicStops.join(', ')})` }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[96px] h-[96px] bg-white rounded-full shadow-inner" />
      </div>
      
      <div className="w-full flex flex-col gap-2">
        {sorted.map((item, i) => (
          <div key={item.record_type} className="flex items-center justify-between text-[12px] font-[family-name:var(--font-body)]">
            <div className="flex items-center gap-2 text-[#5F6368]">
              <div className="w-3 h-3 rounded-[2px]" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
              <span className="truncate max-w-[150px]">{formatName(item.record_type)}</span>
            </div>
            <div className="font-bold text-[#202124]">
              {total > 0 ? Math.round((item.approx_active_users / total) * 100) : 0}%
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Custom Filter Bar
// -----------------------------------------------------------------------------

function PectaFilterBar({ availableDistricts, availableApps, lastUpdated, maxDate, onMenuClick }: { availableDistricts: string[], availableApps: string[], lastUpdated: number, maxDate?: string, onMenuClick?: () => void }) {
  const { activeDateRange, setActiveDateRange, activeDistricts, setActiveDistricts, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate, activeApps, setActiveApps } = useFilters();
  const [openDropdown, setOpenDropdown] = useState<'period' | 'district' | 'app' | null>(null);
  const [districtSearch, setDistrictSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    }
    if (openDropdown !== null) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openDropdown]);

  const toggleDistrict = (d: string) => {
    if (activeDistricts.includes(d)) {
      setActiveDistricts(activeDistricts.filter(x => x !== d));
    } else {
      setActiveDistricts([...activeDistricts, d]);
    }
  };
  
  const toggleApp = (a: string) => {
    if (activeApps.includes(a)) {
      setActiveApps(activeApps.filter(x => x !== a));
    } else {
      setActiveApps([...activeApps, a]);
    }
  };

  let periodLabel = activeDateRange;
  if (activeDateRange === 'Custom' && customStartDate && customEndDate) {
    const sDate = new Date(customStartDate);
    const eDate = new Date(customEndDate);
    periodLabel = `${sDate.toLocaleString('default', { month: 'short' })} ${sDate.getDate()} – ${eDate.toLocaleString('default', { month: 'short' })} ${eDate.getDate()}`;
  }

  const districtLabel = activeDistricts.length === 0 || activeDistricts.length === availableDistricts.length 
    ? 'All Districts' 
    : `${activeDistricts.length} District${activeDistricts.length > 1 ? 's' : ''}`;
    
  const CONTENT_TYPES_FILTER = [
    'Google Docs', 'Google Sheets', 'Google Slides', 'Google Forms',
    'Google Sites', 'Google Drawings', 'PDFs', 'Folders'
  ];

  const totalAvailableLength = availableApps.length + CONTENT_TYPES_FILTER.length;
  const appLabel = activeApps.length === 0 || activeApps.length === totalAvailableLength 
    ? 'All Apps & Types' 
    : activeApps.length === 1 
      ? activeApps[0] 
      : `${activeApps.length} Selected`;

  return (
    <div className="bg-white rounded-[20px] shadow-sm px-6 py-4 flex flex-wrap items-center justify-between gap-3 font-[family-name:var(--font-body)] relative mb-8">
      
      {/* Left side: Filter Triggers */}
      <div className="flex items-center gap-4 flex-wrap" ref={containerRef}>
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="md:hidden p-2 rounded-lg text-[#5F6368] hover:bg-[#F1F3F4] transition-colors -ml-1"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <span className="text-[11px] font-bold text-[#9AA0A6] tracking-wider">FILTERS</span>
        
        {/* Period Dropdown */}
        <div className="relative">
          <button 
            onClick={() => setOpenDropdown(openDropdown === 'period' ? null : 'period')}
            className={`transition-colors rounded-full px-4 py-1.5 flex items-center gap-2 text-[13px] font-medium ${openDropdown === 'period' ? 'bg-[#E8F0FE] text-[#1A73E8]' : 'bg-[#F1F3F4] text-[#202124] hover:bg-[#E8EAED]'}`}
          >
            {periodLabel}
            <svg className={`w-4 h-4 transition-transform ${openDropdown === 'period' ? 'rotate-180 text-[#1A73E8]' : 'text-[#5F6368]'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {openDropdown === 'period' && (
            <div className="absolute top-full left-0 mt-2 w-[340px] bg-white rounded-[16px] shadow-xl border border-[#E8EAED] z-50 p-5 flex flex-col gap-5">
              <div>
                <div className="text-[11px] font-bold text-[#9AA0A6] tracking-wider mb-2">PERIOD</div>
                <div className="flex flex-wrap gap-2">
                  {['MTD', 'QTD', 'YTD', '30D', '60D', '90D', '6M', 'All Time', 'Custom'].map(p => (
                    <button
                      key={p}
                      onClick={() => {
                        setActiveDateRange(p);
                        if (p !== 'Custom') setOpenDropdown(null);
                      }}
                      className={`px-3 py-1 text-[12px] rounded-full border transition-colors ${
                        activeDateRange === p 
                          ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#D2E3FC] font-semibold' 
                          : 'bg-white text-[#5F6368] border-[#DADCE0] hover:bg-[#F8F9FA]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                {activeDateRange === 'Custom' && (
                  <div className="mt-3 flex items-center gap-2">
                    <input 
                      type="date" 
                      max={maxDate}
                      value={customStartDate || ''} 
                      onChange={e => setCustomStartDate(e.target.value)}
                      className="border border-[#DADCE0] rounded-lg px-3 py-1.5 text-[13px] text-[#202124] flex-1 outline-none focus:border-[#1A73E8]"
                    />
                    <span className="text-[#5F6368] text-[13px]">to</span>
                    <input 
                      type="date" 
                      max={maxDate}
                      value={customEndDate || ''} 
                      onChange={e => setCustomEndDate(e.target.value)}
                      className="border border-[#DADCE0] rounded-lg px-3 py-1.5 text-[13px] text-[#202124] flex-1 outline-none focus:border-[#1A73E8]"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* District Dropdown */}
        <div className="relative">
          <button 
            onClick={() => {
              setOpenDropdown(openDropdown === 'district' ? null : 'district');
              if (openDropdown !== 'district') setDistrictSearch('');
            }}
            className={`transition-colors rounded-full px-4 py-1.5 flex items-center gap-2 text-[13px] font-medium ${openDropdown === 'district' ? 'bg-[#E8F0FE] text-[#1A73E8]' : 'bg-[#F1F3F4] text-[#202124] hover:bg-[#E8EAED]'}`}
          >
            {districtLabel}
            <svg className={`w-4 h-4 transition-transform ${openDropdown === 'district' ? 'rotate-180 text-[#1A73E8]' : 'text-[#5F6368]'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {openDropdown === 'district' && (
            <div className="absolute top-full left-0 mt-2 w-[300px] bg-white rounded-[16px] shadow-xl border border-[#E8EAED] z-50 p-5 flex flex-col gap-5">
              <div>
                <div className="text-[11px] font-bold text-[#9AA0A6] tracking-wider mb-2 flex justify-between items-center">
                  <span>DISTRICTS</span>
                  {activeDistricts.length > 0 && (
                    <button 
                      onClick={() => setActiveDistricts([])}
                      className="text-[#1A73E8] hover:underline normal-case tracking-normal"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="px-1 mb-2">
                  <input
                    type="text"
                    placeholder="Search districts..."
                    value={districtSearch}
                    onChange={(e) => setDistrictSearch(e.target.value)}
                    className="w-full text-[13px] border border-[#DADCE0] rounded px-3 py-1.5 focus:outline-none focus:border-[#1A73E8]"
                  />
                </div>
                <div className="max-h-[160px] overflow-y-auto pr-2 flex flex-col gap-1 no-scrollbar">
                  <label className="flex items-center gap-2 text-[13px] text-[#202124] p-1.5 hover:bg-[#F8F9FA] rounded cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={activeDistricts.length === 0}
                      onChange={() => setActiveDistricts([])}
                      className="rounded border-[#DADCE0] text-[#1A73E8] focus:ring-[#1A73E8]"
                    />
                    All Districts
                  </label>
                  {availableDistricts
                    .filter(d => d.toLowerCase().includes(districtSearch.toLowerCase()))
                    .map(d => (
                    <label key={d} className="flex items-center gap-2 text-[13px] text-[#202124] p-1.5 hover:bg-[#F8F9FA] rounded cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={activeDistricts.includes(d)}
                        onChange={() => {
                          if (activeDistricts.length === 0) setActiveDistricts([d]);
                          else toggleDistrict(d);
                        }}
                        className="rounded border-[#DADCE0] text-[#1A73E8] focus:ring-[#1A73E8]"
                      />
                      {d}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* App Dropdown */}
        <div className="relative">
          <button 
            onClick={() => setOpenDropdown(openDropdown === 'app' ? null : 'app')}
            className={`transition-colors rounded-full px-4 py-1.5 flex items-center gap-2 text-[13px] font-medium ${openDropdown === 'app' ? 'bg-[#E8F0FE] text-[#1A73E8]' : 'bg-[#F1F3F4] text-[#202124] hover:bg-[#E8EAED]'}`}
          >
            {appLabel}
            <svg className={`w-4 h-4 transition-transform ${openDropdown === 'app' ? 'rotate-180 text-[#1A73E8]' : 'text-[#5F6368]'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {openDropdown === 'app' && (
            <div className="absolute top-full left-0 mt-2 w-[300px] bg-white rounded-[16px] shadow-xl border border-[#E8EAED] z-50 p-5 flex flex-col gap-5">
              <div>
                <div className="text-[11px] font-bold text-[#9AA0A6] tracking-wider mb-2 flex justify-between items-center">
                  <span>APPS</span>
                  {activeApps.length > 0 && (
                    <button 
                      onClick={() => setActiveApps([])}
                      className="text-[#1A73E8] hover:underline normal-case tracking-normal"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="max-h-[280px] overflow-y-auto pr-2 flex flex-col gap-1 no-scrollbar">
                  <label className="flex items-center gap-2 text-[13px] text-[#202124] p-1.5 hover:bg-[#F8F9FA] rounded cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={activeApps.length === 0}
                      onChange={() => setActiveApps([])}
                      className="rounded border-[#DADCE0] text-[#1A73E8] focus:ring-[#1A73E8]"
                    />
                    All Apps & Types
                  </label>
                  {availableApps.map(a => (
                    <label key={a} className="flex items-center gap-2 text-[13px] text-[#202124] p-1.5 hover:bg-[#F8F9FA] rounded cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={activeApps.includes(a)}
                        onChange={() => {
                          if (activeApps.length === 0) setActiveApps([a]);
                          else toggleApp(a);
                        }}
                        className="rounded border-[#DADCE0] text-[#1A73E8] focus:ring-[#1A73E8]"
                      />
                      {a}
                    </label>
                  ))}
                  <div className="border-t border-[#E8EAED] my-1.5 pt-1.5">
                    <div className="text-[11px] font-bold text-[#9AA0A6] tracking-wider mb-2">CONTENT TYPES</div>
                    {CONTENT_TYPES_FILTER.map(a => (
                      <label key={a} className="flex items-center gap-2 text-[13px] text-[#202124] p-1.5 hover:bg-[#F8F9FA] rounded cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={activeApps.includes(a)}
                          onChange={() => {
                            if (activeApps.length === 0) setActiveApps([a]);
                            else toggleApp(a);
                          }}
                          className="rounded border-[#DADCE0] text-[#1A73E8] focus:ring-[#1A73E8]"
                        />
                        {a}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right side: Live indicator */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#34A853] opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#34A853]"></span>
        </span>
        <span className="text-[11px] font-bold text-[#34A853] tracking-wider uppercase">
          LIVE · {Math.floor((Date.now() - lastUpdated) / 1000)}s
        </span>
      </div>
    </div>
  );
}

function DistrictBarChart({ 
  data, sortKey, sortDir, onSortChange, onDistrictClick, isSchoolView
}: { 
  data: any[], sortKey: string, sortDir: 'asc' | 'desc', 
  onSortChange: (key: string) => void, onDistrictClick?: (district: string) => void,
  isSchoolView?: boolean
}) {
  if (!data || data.length === 0) {
    return <div className="py-12 text-center text-[#9AA0A6] text-sm">No districts match filters</div>;
  }

  const getSortVal = (row: any) => {
    if (sortKey === 'district') return row.district;
    if (sortKey === 'licensed') return row.licensed;
    if (sortKey === 'loggedIn') return row.loggedIn;
    return row.activationRate;
  };

  const sorted = [...data].sort((a, b) => {
    const av = getSortVal(a), bv = getSortVal(b);
    const cmp = typeof av === 'string' ? av.localeCompare(bv) : av - bv;
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const maxLoggedIn = Math.max(...sorted.map(d => d.loggedIn), 1);

  const sortOptions = [
    { key: 'loggedIn', label: 'Logged In (Period)', tooltip: 'Sort districts by number of accounts that have logged in during this period' },
    { key: 'licensed', label: 'Total Licensed', tooltip: 'Sort districts by total provisioned accounts' },
    { key: 'activationRate', label: 'Login Rate', tooltip: 'Sort districts by percentage of licensed accounts that have logged in' },
    { key: 'district', label: isSchoolView ? 'School Name' : 'District Name', tooltip: isSchoolView ? 'Sort schools alphabetically by name' : 'Sort districts alphabetically by name' }
  ];

  return (
    <div className="py-4">
      <div className="flex items-center gap-3 text-[11px] text-[#5F6368] font-bold uppercase tracking-wider mb-3 px-6 pr-8">
        <span className={`${isSchoolView ? 'w-56' : 'w-32'} flex-shrink-0`}>{isSchoolView ? 'School' : 'District'}</span>
        <span className="flex-1 text-right pr-2">Logged In (Period)</span>
        <span className="w-24 flex-shrink-0 text-right">Total Licensed</span>
        <span className="w-24 flex-shrink-0 text-right">Login Rate</span>
        {!isSchoolView ? (
          <>
            <span className="w-20 flex-shrink-0 text-right">Total Schools</span>
            <span className="w-20 flex-shrink-0 text-right">Students</span>
            <span className="w-20 flex-shrink-0 text-right">Faculty</span>
          </>
        ) : (
          <>
            <span className="w-20 flex-shrink-0 text-right">Students</span>
            <span className="w-20 flex-shrink-0 text-right">Student Rate</span>
            <span className="w-20 flex-shrink-0 text-right">Faculty</span>
            <span className="w-20 flex-shrink-0 text-right">Faculty Rate</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 mb-4 flex-wrap px-6">
        <span className="text-[12px] font-bold text-[#5F6368] uppercase tracking-wide">Sort by:</span>
        {sortOptions.map(opt => (
          <button
            key={opt.key}
            title={opt.tooltip}
            onClick={() => onSortChange(opt.key)}
            className={`px-3 py-1 rounded-full text-[12px] font-semibold border transition-colors ${
              sortKey === opt.key
                ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#D2E3FC]'
                : 'bg-white text-[#5F6368] border-[#DADCE0] hover:bg-[#F8F9FA]'
            }`}
          >
            {opt.label} {sortKey === opt.key && (sortDir === 'desc' ? '↓' : '↑')}
          </button>
        ))}
      </div>

      <div className="max-h-[560px] overflow-y-auto px-6 pr-8 flex flex-col gap-3">
        {sorted.map((row, i) => {
          const loggedInNum = row.loggedIn;
          const barPct = (loggedInNum / maxLoggedIn) * 100;
          let rateColor = '#188038', rateBg = '#E6F4EA';
          if (row.activationRate < 80) { rateColor = '#C5221F'; rateBg = '#FCE8E6'; }
          else if (row.activationRate < 100) { rateColor = '#B06000'; rateBg = '#FEF7E0'; }

          let sRateColor = '#188038', sRateBg = '#E6F4EA';
          if (row.studentLoginRate < 80) { sRateColor = '#C5221F'; sRateBg = '#FCE8E6'; }
          else if (row.studentLoginRate < 100) { sRateColor = '#B06000'; sRateBg = '#FEF7E0'; }

          let fRateColor = '#188038', fRateBg = '#E6F4EA';
          if (row.facultyLoginRate < 80) { fRateColor = '#C5221F'; fRateBg = '#FCE8E6'; }
          else if (row.facultyLoginRate < 100) { fRateColor = '#B06000'; fRateBg = '#FEF7E0'; }

          return (
            <div 
              key={row.district} 
              className={`flex items-center gap-3 ${!isSchoolView ? 'cursor-pointer hover:bg-[#F8F9FA] rounded transition-colors -mx-2 px-2 py-1' : ''}`}
              onClick={() => { if (!isSchoolView && onDistrictClick) onDistrictClick(row.district); }}
            >
              <div 
                className={`max-w-[280px] break-words whitespace-normal ${isSchoolView ? '' : 'group-hover:text-[#1A73E8]'} flex-shrink-0 text-[13px] font-medium text-[#202124]`}
              >
                {row.district}
              </div>
              <div className="flex-1 relative h-8 bg-[#F1F3F4] rounded-md overflow-hidden pointer-events-none">
                <div
                  className="absolute left-0 top-0 h-full rounded-md transition-all duration-300"
                  style={{ 
                    width: `${Math.max(barPct, 3)}%`,
                    background: 'linear-gradient(90deg, #4285F4 0%, #EA4335 35%, #FBBC04 65%, #34A853 100%)'
                  }}
                />
                <div className="absolute inset-0 flex items-center justify-end pr-2 gap-1.5">
                  {row.delta !== null && row.delta !== 0 && (
                    <span className={`text-[10px] font-bold px-1 rounded ${row.delta > 0 ? 'text-[#188038]' : 'text-[#C5221F]'}`}>
                      {row.delta > 0 ? '+' : ''}{row.delta}
                    </span>
                  )}
                  <span className="text-[12px] font-bold text-[#202124] bg-white/70 px-1.5 rounded">
                    {row.loggedIn.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="w-24 flex-shrink-0 text-right text-[12px] text-[#5F6368] font-[family-name:var(--font-mono)] pointer-events-none">
                {row.licensed.toLocaleString()}
              </div>
              <div className="w-24 flex-shrink-0 text-right pointer-events-none">
                <span className="inline-block px-2 py-0.5 rounded-[4px] text-[11px] font-bold" style={{ backgroundColor: rateBg, color: rateColor }}>
                  {row.activationRate.toFixed(1)}%
                </span>
              </div>
              {!isSchoolView ? (
                <>
                  <div className="w-20 flex-shrink-0 text-right text-[12px] text-[#5F6368] font-[family-name:var(--font-mono)] pointer-events-none">
                    {row.totalSchools.toLocaleString()}
                  </div>
                  <div className="w-20 flex-shrink-0 text-right text-[12px] text-[#5F6368] font-[family-name:var(--font-mono)] pointer-events-none">
                    {row.numStudents.toLocaleString()}
                  </div>
                  <div className="w-20 flex-shrink-0 text-right text-[12px] text-[#5F6368] font-[family-name:var(--font-mono)] pointer-events-none">
                    {row.numFaculty.toLocaleString()}
                  </div>
                </>
              ) : (
                <>
                  <div className="w-20 flex-shrink-0 text-right text-[12px] text-[#5F6368] font-[family-name:var(--font-mono)] pointer-events-none">
                    {row.numStudents?.toLocaleString()}
                  </div>
                  <div className="w-20 flex-shrink-0 text-right pointer-events-none">
                    <span className="inline-block px-2 py-0.5 rounded-[4px] text-[11px] font-bold" style={{ backgroundColor: sRateBg, color: sRateColor }}>
                      {row.studentLoginRate?.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-20 flex-shrink-0 text-right text-[12px] text-[#5F6368] font-[family-name:var(--font-mono)] pointer-events-none">
                    {row.numFaculty?.toLocaleString()}
                  </div>
                  <div className="w-20 flex-shrink-0 text-right pointer-events-none">
                    <span className="inline-block px-2 py-0.5 rounded-[4px] text-[11px] font-bold" style={{ backgroundColor: fRateBg, color: fRateColor }}>
                      {row.facultyLoginRate?.toFixed(1)}%
                    </span>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

    </div>
  );
}

// -----------------------------------------------------------------------------
// Main Dashboard
// -----------------------------------------------------------------------------

const TAB_CONFIG = [
  { name: 'Overview', color: '#4285F4', icon: LayoutDashboard },
  { name: 'App Engagement', color: '#34A853', icon: Users, subItems: ['Overview', 'Read Along', 'Google Classroom'] },
  { name: 'Schools', color: '#EA4335', icon: School },
];

// Display-only labels — internal keys stay 'Overview' everywhere else in the file.
// Keyed separately because the top-level tab and the App Engagement sub-tab both
// use the literal string 'Overview' as their key but need different display text.
const TAB_DISPLAY_NAMES: Record<string, string> = {
  'Overview': 'Highlights',
};
const SUBTAB_DISPLAY_NAMES: Record<string, string> = {
  'Overview': 'Apps Summary',
};

const APP_LIST = [
  { key: 'gmail', appName: 'Gmail' },
  { key: 'drive', appName: 'Drive' },
  { key: 'calendar', appName: 'Calendar' },
  { key: 'gemini', appName: 'Gemini For Workspace' },
  { key: 'classroom', appName: 'Classroom' },
  { key: 'meet', appName: 'Meet' },
  { key: 'chat', appName: 'Chat' },
  { key: 'read_along', appName: 'Read Along' },
  { key: 'forms', appName: 'Google Forms' },
];

function PectaDashboard() {
  const { activeDateRange, activeDistricts, customStartDate, customEndDate, activeApps } = useFilters();

  const REAL_APPS = ['Gmail', 'Drive', 'Calendar', 'Gemini For Workspace', 'Classroom', 'Meet', 'Chat', 'Read Along'];
  const CONTENT_TYPES = ['Google Docs', 'Google Sheets', 'Google Slides', 'Google Forms', 'Google Sites', 'Google Drawings', 'PDFs', 'Folders'];

  const hasRealAppsSelected = activeApps.some(a => REAL_APPS.includes(a));
  const hasContentTypesSelected = activeApps.some(a => CONTENT_TYPES.includes(a));
  const onlyContentTypesSelected = activeApps.length > 0 && !hasRealAppsSelected;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number>(Date.now());
  const [activeTab, setActiveTab] = useState('Overview');
  const [activeSubTab, setActiveSubTab] = useState('Overview');
  const [isAppEngagementOpen, setIsAppEngagementOpen] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  
  
  const [districtSortKey, setDistrictSortKey] = useState<string>('loggedIn');
  const [districtSortDir, setDistrictSortDir] = useState<'asc' | 'desc'>('desc');
  const [trendView, setTrendView] = useState<'daily' | 'cumulative'>('cumulative');
  const [drillDistrict, setDrillDistrict] = useState<string | null>(null);
  const [rankFilter, setRankFilter] = useState<'all' | 'top5' | 'top10' | 'bottom5' | 'bottom10'>('top10');
  const [appUsageDistinct, setAppUsageDistinct] = useState<any[]>([]);
  const [appUsageDaily, setAppUsageDaily] = useState<any[]>([]);
  const [appUsageLoading, setAppUsageLoading] = useState(false);

  const handleSortChange = (key: string) => {
    if (key === districtSortKey) {
      setDistrictSortDir(d => d === 'desc' ? 'asc' : 'desc');
    } else {
      setDistrictSortKey(key);
      setDistrictSortDir('desc');
    }
  };

  // Refresh timer for LIVE indicator
  useEffect(() => {
    const timer = setInterval(() => {
      // Force re-render for the 'Xs ago' logic
      setLastUpdated(prev => prev);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const { effectiveDateStartStr, effectiveDateEndStr, latestDateStr } = useMemo(() => {
    if (!data || !data.trend) return { effectiveDateStartStr: '1970-01-01', effectiveDateEndStr: '', latestDateStr: '' };
    
    const sortedGlobalDates = [...data.trend.map((d: any) => d.date)].sort();
    const latestDateStr = sortedGlobalDates[sortedGlobalDates.length - 1];
    
    let start = '1970-01-01';
    let end = latestDateStr;
    
    if (activeDateRange === 'Custom' && customStartDate && customEndDate) {
      start = customStartDate;
      end = customEndDate;
    } else if (activeDateRange !== 'All Time' && activeDateRange !== 'Custom') {
      const latestDateObj = new Date(latestDateStr);
      let offsetDate = new Date(latestDateObj);
      if (activeDateRange === 'MTD') offsetDate.setDate(1);
      else if (activeDateRange === 'QTD') {
        const currentMonth = offsetDate.getMonth();
        const quarterStartMonth = Math.floor(currentMonth / 3) * 3;
        offsetDate.setMonth(quarterStartMonth, 1);
      }
      else if (activeDateRange === 'YTD') offsetDate.setMonth(0, 1);
      else if (activeDateRange === '30D') offsetDate.setDate(offsetDate.getDate() - 30);
      else if (activeDateRange === '60D') offsetDate.setDate(offsetDate.getDate() - 60);
      else if (activeDateRange === '90D') offsetDate.setDate(offsetDate.getDate() - 90);
      else if (activeDateRange === '6M') offsetDate.setDate(offsetDate.getDate() - 180);
      start = offsetDate.toISOString().split('T')[0];
    }
    return { effectiveDateStartStr: start, effectiveDateEndStr: end, latestDateStr };
  }, [data, activeDateRange, customStartDate, customEndDate]);

  useEffect(() => {
    async function fetchData() {
      try {
        const start = effectiveDateStartStr !== '1970-01-01' ? effectiveDateStartStr : '2023-01-01';
        const end = effectiveDateEndStr || latestDateStr || new Date().toISOString().split('T')[0];
        const distQuery = activeDistricts.length > 0 ? '&' + activeDistricts.map(d => `district=${encodeURIComponent(d)}`).join('&') : '';
        const url = `/api/pecta-data?start_date=${start}&end_date=${end}${distQuery}`;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Error: ${response.status}`);
        const json = await response.json();
        setData(json);
        setLastUpdated(Date.now());
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [effectiveDateStartStr, effectiveDateEndStr, latestDateStr, activeDistricts]);

  useEffect(() => {
    async function fetchAppUsage() {
      const effectiveStart = effectiveDateStartStr === '1970-01-01' ? '2023-01-01' : effectiveDateStartStr;
      setAppUsageLoading(true);
      try {
        const distQuery = activeDistricts.length > 0 
          ? '&' + activeDistricts.map(d => `district=${encodeURIComponent(d)}`).join('&') 
          : '';
        const res = await fetch(`/api/pecta-app-usage?start=${effectiveStart}&end=${effectiveDateEndStr || latestDateStr}${distQuery}`);
        const json = await res.json();
        setAppUsageDistinct(json.appUsageDistinct || []);
        setAppUsageDaily(json.appDailyUsage || []);
      } catch (err) {
        console.error('Failed to fetch app usage data', err);
      } finally {
        setAppUsageLoading(false);
      }
    }
    if (effectiveDateStartStr && (effectiveDateEndStr || latestDateStr)) fetchAppUsage();
  }, [effectiveDateStartStr, effectiveDateEndStr, latestDateStr, activeDistricts]);


  const derived = useMemo(() => {
    if (!data || !data.districtTrend || !data.trend) return null;

    const allDistricts = Array.from(new Set(data.districtTrend.map((d: any) => d.district))) as string[];
    const allApps = ['Gmail', 'Drive', 'Calendar', 'Gemini For Workspace', 'Classroom', 'Meet', 'Chat', 'Read Along'];
    
    const noDistrictFilter = activeDistricts.length === 0;
    const selectedDistricts = noDistrictFilter ? allDistricts : activeDistricts;

    const trueLatestDataDate = latestDateStr;

    const latestGlobalRow = data.trend.find((d: any) => d.date === latestDateStr) || {};

    const filteredDistrictTrend = data.districtTrend.filter((d: any) =>
      selectedDistricts.includes(d.district) && d.date >= effectiveDateStartStr && d.date <= effectiveDateEndStr
    );
    const districtDatesInRange = [...new Set(filteredDistrictTrend.map((d: any) => d.date))].sort();
    const districtLatestDateInRange = districtDatesInRange[districtDatesInRange.length - 1] as string | undefined;
    const latestFilteredDistrictTrend = districtLatestDateInRange 
      ? filteredDistrictTrend.filter((d: any) => d.date === districtLatestDateInRange)
      : [];

    const startDateRows = data.districtTrend.filter((d: any) => d.date === effectiveDateStartStr);
    const startValueByDistrict: Record<string, number> = {};
    startDateRows.forEach((d: any) => {
      startValueByDistrict[d.district] = Number(d.ever_logged_in) || 0;
    });

    if (Object.keys(startValueByDistrict).length === 0 && activeDateRange !== 'All Time') {
      const nearestStartDate = [...new Set(data.districtTrend.map((d: any) => d.date))]
        .filter(d => d >= effectiveDateStartStr)
        .sort()[0] as string | undefined;
      if (nearestStartDate) {
        data.districtTrend.filter((d: any) => d.date === nearestStartDate).forEach((d: any) => {
          startValueByDistrict[d.district] = Number(d.ever_logged_in) || 0;
        });
      }
    }

    let totalLicensed: number;
    let everLoggedIn: number;
    let districtSumCaveat = false;

    if (noDistrictFilter) {
      totalLicensed = Number(latestGlobalRow.total_licensed) || 0;
      everLoggedIn = Number(latestGlobalRow.ever_logged_in) || 0;
    } else {
      totalLicensed = 0;
      everLoggedIn = 0;
      latestFilteredDistrictTrend.forEach((d: any) => {
        totalLicensed += Number(d.total_licensed) || 0;
        everLoggedIn += Number(d.ever_logged_in) || 0;
      });
      districtSumCaveat = true;
    }

    const activationRate = totalLicensed > 0 ? ((everLoggedIn / totalLicensed) * 100).toFixed(1) : '0.0';
    const mfaEnrolled = Number(latestGlobalRow.users_2sv_enrolled) || 0;
    const weakPasswords = Number(latestGlobalRow.users_weak_password) || 0;

    const kpiData = [
      { 
        label: 'TOTAL USERS', value: totalLicensed, bg: '#4285F4', textColor: '#fff', dot: '#fff',
        tooltip: 'Count of all provisioned Google Workspace accounts as of the latest available date.'
      },
      { 
        label: 'EVER LOGGED IN', value: everLoggedIn, bg: '#34A853', textColor: '#fff', dot: '#fff',
        tooltip: 'Formula: accounts where last_login_time > 0. Anyone who has signed in at least once, regardless of recent activity.'
      },
      { 
        label: 'NEVER LOGGED IN', value: totalLicensed - everLoggedIn, bg: '#EA4335', textColor: '#fff', dot: '#fff',
        tooltip: 'Formula: Total Users − Ever Logged In. The number of provisioned accounts that have never been touched — the concrete outreach gap.' 
      },
      { 
        label: 'LOGIN RATE', value: activationRate, unit: '%', bg: '#4285F4', textColor: '#fff', dot: '#fff',
        tooltip: 'Formula: (Ever Logged In ÷ Total Users) × 100. The single headline number for whether this rollout is reaching people.' 
      }
    ];

    let trendData: number[] = [];
    let trendLabels: string[] = [];
    if (!noDistrictFilter) {
      const trendByDate: Record<string, number> = {};
      filteredDistrictTrend.forEach((d: any) => {
        trendByDate[d.date] = (trendByDate[d.date] || 0) + (Number(d.ever_logged_in) || 0);
      });
      const sortedDates = Object.keys(trendByDate).sort();
      trendLabels = sortedDates;
      trendData = sortedDates.map(date => trendByDate[date]);
    } else {
      const filteredGlobalTrend = data.trend.filter((d: any) => d.date >= effectiveDateStartStr && d.date <= effectiveDateEndStr);
      const sortedDates = filteredGlobalTrend.map((d: any) => d.date).sort();
      trendLabels = sortedDates;
      trendData = sortedDates.map(date => {
        const row = filteredGlobalTrend.find((d: any) => d.date === date);
        return Number(row?.ever_logged_in) || 0;
      });
    }

    // Filtered Global Row at Range End
    const filteredGlobalTrendForKPI = data.trend.filter((d: any) => 
      d.date >= effectiveDateStartStr && d.date <= effectiveDateEndStr
    );
    const sortedFilteredDates = filteredGlobalTrendForKPI.map((d: any) => d.date).sort();
    const rowAtRangeEnd = data.trend.find((d: any) => d.date === sortedFilteredDates[sortedFilteredDates.length - 1]) 
      || latestGlobalRow;

    let totalLicensedFiltered = 0;
    if (noDistrictFilter) {
      totalLicensedFiltered = Number(rowAtRangeEnd.total_licensed) || 0;
    } else {
      latestFilteredDistrictTrend.forEach((d: any) => {
        totalLicensedFiltered += Number(d.total_licensed) || 0;
      });
    }
    const loginsInPeriod = noDistrictFilter
      ? Number(data.loginsInPeriod) || 0
      : (data.loginsByDistrict || [])
          .filter((d: any) => activeDistricts.includes(d.district))
          .reduce((sum: number, d: any) => sum + (Number(d.distinctLogins) || 0), 0);
    const notLoggedInDuringPeriod = totalLicensedFiltered - loginsInPeriod;
    const loginRateDuringPeriod = totalLicensedFiltered > 0 ? ((loginsInPeriod / totalLicensedFiltered) * 100).toFixed(1) : '0.0';

    const kpiDataFiltered = [
      {
        label: 'TOTAL USERS', value: totalLicensedFiltered, bg: '#4285F4', textColor: '#fff', dot: '#fff',
        tooltip: `Total provisioned accounts as of ${effectiveDateEndStr}, reflecting the currently selected date range — unlike the card above, which always shows the absolute latest snapshot.`
      },
      {
        label: 'LOGGED IN (SELECTED PERIOD)', value: loginsInPeriod, bg: '#34A853', textColor: '#fff', dot: '#fff',
        tooltip: `Distinct accounts with a fresh sign-in event between ${effectiveDateStartStr} and ${effectiveDateEndStr}. This counts new authentications only — someone already signed in who keeps using apps without re-authenticating won't be counted again. This is typically much lower than the number of active users shown in App Usage below, since most returning users don't need to sign in fresh each session.`
      },
      {
        label: 'DID NOT LOG IN (SELECTED PERIOD)', value: notLoggedInDuringPeriod, bg: '#EA4335', textColor: '#fff', dot: '#fff',
        tooltip: `Formula: Total Users − Logged In (Selected Period). Number of provisioned accounts that did not perform a fresh login during this period.`
      },
      {
        label: 'LOGIN RATE (SELECTED PERIOD)', value: loginRateDuringPeriod, unit: '%', bg: '#4285F4', textColor: '#fff', dot: '#fff',
        tooltip: `Formula: (Logged In in Period ÷ Total Users) × 100. Percentage of provisioned accounts that performed a fresh login during the selected date range.`
      }
    ];

    const dailyDeltas = trendData.map((val, i) => 
      i === 0 ? 0 : val - trendData[i - 1]
    );

    const districtRankings = latestFilteredDistrictTrend.map((d: any) => {
      const licensed = Number(d.total_licensed) || 0;
      const loginRow = (data.loginsByDistrict || []).find((l: any) => l.district?.toUpperCase() === d.district?.toUpperCase());
      const loggedIn = loginRow?.distinctLogins || 0;
      const rate = licensed > 0 ? ((loggedIn / licensed) * 100) : 0;
      return { 
        district: d.district, 
        licensed: licensed, 
        loggedIn: loggedIn, 
        activationRate: rate,
        delta: null, // Disabled delta badge since logins are period-scoped
        numStudents: Number(d.num_students) || 0,
        numFaculty: Number(d.num_faculty) || 0,
        totalSchools: Number(d.total_schools) || 0,
        _sortVal: licensed 
      };
    }).sort((a: any, b: any) => b.loggedIn - a.loggedIn);

    const top10Licensed = districtRankings.slice(0, 10).reduce((acc: number, cur: any) => acc + cur._sortVal, 0);
    const top10Percent = totalLicensed > 0 ? Math.round((top10Licensed / totalLicensed) * 100) : 0;

    const appUsageRanked = appUsageDistinct
      .map((row: any) => ({
        app: row.app,
        activeUsers: Number(row.activeUsers),
        orgWide: !!row.orgWide
      }))
      .sort((a, b) => b.activeUsers - a.activeUsers)
      .slice(0, 8); // top 8 apps, enough to be useful without crowding

    return { allDistricts, allApps, kpiData, kpiDataFiltered, trendData, trendLabels, districtRankings, top10Percent, appEngagement: data.appEngagement || [], trueLatestDataDate, dailyDeltas, appUsageRanked, schoolsLatest: data.schoolsLatest || [], totalLicensed };
  }, [data, activeDateRange, activeDistricts, customStartDate, customEndDate]);

  if (loading) return <div className="min-h-screen bg-[#F8F9FA] p-8 font-[family-name:var(--font-mono)] text-[#9AA0A6] flex items-center justify-center">Loading Network A Data...</div>;
  if (error) return <div className="min-h-screen bg-[#F8F9FA] p-8 text-[#EA4335] flex items-center justify-center">Error loading dashboard: {error}</div>;
  if (!derived) return null;

  const schoolRankings = drillDistrict 
    ? derived.schoolsLatest
        .filter((s: any) => s.district === drillDistrict)
        .map((s: any) => {
          const licensed = Number(s.total_licensed) || 0;
          const loggedIn = Number(s.ever_logged_in) || 0;
          const rate = licensed > 0 ? ((loggedIn / licensed) * 100) : 0;
          
          const numStudents = Number(s.num_students) || 0;
          const studentsLoggedIn = Number(s.students_logged_in) || 0;
          const studentLoginRate = numStudents > 0 ? ((studentsLoggedIn / numStudents) * 100) : 0;
          
          const numFaculty = Number(s.num_faculty) || 0;
          const facultyLoggedIn = Number(s.faculty_logged_in) || 0;
          const facultyLoginRate = numFaculty > 0 ? ((facultyLoggedIn / numFaculty) * 100) : 0;

          return {
            district: s.school_name,
            licensed,
            loggedIn,
            activationRate: rate,
            delta: null, // school delta was not asked for
            numStudents,
            studentLoginRate,
            numFaculty,
            facultyLoginRate,
            _sortVal: licensed
          };
        }).sort((a: any, b: any) => b.loggedIn - a.loggedIn)
    : [];

  const activeRankings = drillDistrict ? schoolRankings : derived.districtRankings;
  let rankingsSliced = activeRankings;
  if (rankFilter === 'all') rankingsSliced = activeRankings;
  else if (rankFilter === 'top5') rankingsSliced = activeRankings.slice(0, 5);
  else if (rankFilter === 'top10') rankingsSliced = activeRankings.slice(0, 10);
  else if (rankFilter === 'bottom5') rankingsSliced = [...activeRankings].reverse().slice(0, 5);
  else if (rankFilter === 'bottom10') rankingsSliced = [...activeRankings].reverse().slice(0, 10);

  const sliceSum = rankingsSliced.reduce((sum, d) => sum + (d.licensed || 0), 0);
  const totalLicensed = derived.totalLicensed || 0;
  const sliceTotalPercent = totalLicensed > 0 ? Math.round((sliceSum / totalLicensed) * 100) : 0;

  const rankLabel = {
    all: 'All districts shown',
    top5: `Top ${Math.min(5, rankingsSliced.length)} districts`,
    top10: `Top ${Math.min(10, rankingsSliced.length)} districts`,
    bottom5: `Bottom ${Math.min(5, rankingsSliced.length)} districts`,
    bottom10: `Bottom ${Math.min(10, rankingsSliced.length)} districts`,
  }[rankFilter];

  return (
    <div className="min-h-screen flex font-[family-name:var(--font-body)]" style={{
      background: `
        radial-gradient(1100px 550px at 8% -8%, rgba(66,133,244,0.16), transparent 60%),
        radial-gradient(1000px 520px at 105% 0%, rgba(234,67,53,0.13), transparent 58%),
        radial-gradient(950px 520px at 50% 105%, rgba(52,168,83,0.13), transparent 58%),
        radial-gradient(800px 420px at 95% 55%, rgba(251,188,4,0.14), transparent 55%),
        #F8F9FA
      `
    }}>
      {/* Mobile Drawer */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setIsDrawerOpen(false)}
          />
          <aside className="relative flex flex-col w-[280px] max-w-[80vw] h-full bg-white py-8 px-5 shadow-2xl z-10 overflow-y-auto">
            <button
              onClick={() => setIsDrawerOpen(false)}
              className="absolute right-4 top-4 text-[#5F6368] hover:text-[#202124] p-1.5 rounded-lg hover:bg-[#F8F9FA]"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-1">
              <img src="/logos/pectaa-logo.png" alt="Network A" className="w-12 h-10 object-contain flex-shrink-0" />
              <h2 className="font-[family-name:var(--font-display)] font-bold text-[16px] tracking-tight leading-tight">
                <span className="text-[#4285F4]">D</span><span className="text-[#EA4335]">E</span>
                <span className="text-[#FBBC04]">M</span><span className="text-[#34A853]">O</span><br/>
                <span className="text-[#202124]">Workspace Analytics</span>
              </h2>
            </div>
            <p className="text-[#5F6368] text-[11px] mb-6 mt-1 leading-snug">Workspace usage &amp; security overview</p>
            <div className="h-[3px] rounded-full bg-gradient-to-r from-[#4285F4] via-[#EA4335] via-[#FBBC04] to-[#34A853] mb-6 w-full" />
            <nav className="flex flex-col gap-2">
              {TAB_CONFIG.map(tab => {
                const isActive = activeTab === tab.name;
                const hasSubItems = !!tab.subItems?.length;
                return (
                  <div key={tab.name} className="flex flex-col gap-1">
                    <button
                      onClick={() => {
                        setActiveTab(tab.name);
                        setIsDrawerOpen(false);
                        if (hasSubItems && tab.name === 'App Engagement') {
                          setIsAppEngagementOpen(!isAppEngagementOpen);
                        } else if (hasSubItems) {
                          setActiveSubTab(tab.subItems![0]);
                        }
                      }}
                      className={`text-left rounded-xl font-semibold transition-all duration-200 flex items-center w-full px-4 py-3 text-[14px] justify-between`}
                      style={isActive ? {
                        backgroundColor: tab.color,
                        color: '#fff',
                        boxShadow: `0 4px 14px -2px ${tab.color}59`
                      } : {
                        backgroundColor: '#fff',
                        color: tab.color,
                      }}
                    >
                      <div className="flex items-center gap-3">{TAB_DISPLAY_NAMES[tab.name] || tab.name}</div>
                      {hasSubItems && (
                        <svg className={`w-4 h-4 transition-transform ${isAppEngagementOpen && isActive ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      )}
                    </button>
                    {hasSubItems && isAppEngagementOpen && (
                      <div className="flex flex-col gap-1 ml-4 mt-1 border-l-2 border-[#F1F3F4] pl-2">
                        {tab.subItems!.map(sub => {
                          const isSubActive = isActive && activeSubTab === sub;
                          return (
                            <button
                              key={sub}
                              onClick={() => { setActiveTab(tab.name); setActiveSubTab(sub); setIsDrawerOpen(false); }}
                              className={`text-left px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                                isSubActive ? 'bg-[#F1F3F4] text-[#202124]' : 'text-[#5F6368] hover:bg-[#F8F9FA] hover:text-[#202124]'
                              }`}
                              style={isSubActive ? { borderLeft: `3px solid ${tab.color}` } : { borderLeft: '3px solid transparent' }}
                            >
                              {SUBTAB_DISPLAY_NAMES[sub] || sub}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Sidebar */}
      <aside 
        className={`hidden md:flex flex-shrink-0 bg-white border-r border-[#E8EAED] h-screen sticky top-0 self-start overflow-y-auto py-8 flex-col transition-all duration-300 relative ${isSidebarOpen ? 'w-64 px-5' : 'w-20 px-3'}`}
      >
        {/* Toggle Button */}
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="absolute -right-3 top-9 bg-white border border-[#E8EAED] rounded-full w-6 h-6 flex items-center justify-center shadow-sm text-[#5F6368] hover:bg-[#F8F9FA] z-10"
        >
          <svg className={`w-3 h-3 transition-transform ${!isSidebarOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className={`flex items-center gap-3 mb-1 ${!isSidebarOpen ? 'justify-center' : ''}`}>
          <img src="/logos/pectaa-logo.png" alt="Network A" className="w-12 h-10 object-contain flex-shrink-0" />
          {isSidebarOpen && (
            <h1 className="font-[family-name:var(--font-display)] font-bold text-[16px] tracking-tight leading-tight">
              <span className="text-[#4285F4]">D</span><span className="text-[#EA4335]">E</span>
              <span className="text-[#FBBC04]">M</span><span className="text-[#34A853]">O</span><br/>
              <span className="text-[#202124]">Workspace Analytics</span>
            </h1>
          )}
        </div>
        
        {isSidebarOpen && (
          <p className="text-[#5F6368] text-[11px] mb-6 mt-1 leading-snug">Workspace usage & security overview</p>
        )}
        
        <div className={`h-[3px] rounded-full bg-gradient-to-r from-[#4285F4] via-[#EA4335] via-[#FBBC04] to-[#34A853] mb-6 ${isSidebarOpen ? 'w-full' : 'w-10 mx-auto mt-6'}`} />

        <nav className="flex flex-col gap-2">
          {TAB_CONFIG.map(tab => {
            const isActive = activeTab === tab.name;
            const hasSubItems = !!tab.subItems?.length;
            
            return (
              <div key={tab.name} className="flex flex-col gap-1">
                <button
                  onClick={() => {
                    setActiveTab(tab.name);
                    if (hasSubItems && tab.name === 'App Engagement') {
                      setIsAppEngagementOpen(!isAppEngagementOpen);
                    } else if (hasSubItems) {
                      setActiveSubTab(tab.subItems![0]);
                    }
                  }}
                  title={!isSidebarOpen ? (TAB_DISPLAY_NAMES[tab.name] || tab.name) : undefined}
                  className={`text-left rounded-xl font-semibold transition-all duration-200 flex items-center ${isSidebarOpen ? 'w-full px-4 py-3 text-[14px] justify-between' : 'w-12 h-12 mx-auto justify-center text-[12px]'}`}
                  style={isActive ? {
                    backgroundColor: tab.color,
                    color: '#fff',
                    boxShadow: `0 4px 14px -2px ${tab.color}59`
                  } : {
                    backgroundColor: '#fff',
                    color: tab.color,
                  }}
                  onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = `${tab.color}14`; }}
                  onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = '#fff'; }}
                >
                  {isSidebarOpen ? (
                    <>
                      <div className="flex items-center gap-3">
                        {TAB_DISPLAY_NAMES[tab.name] || tab.name}
                      </div>
                      {hasSubItems && (
                        <svg className={`w-4 h-4 transition-transform ${isAppEngagementOpen && isActive ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      )}
                    </>
                  ) : (
                    <tab.icon className="w-5 h-5 mx-auto" />
                  )}
                </button>
                {hasSubItems && isAppEngagementOpen && isSidebarOpen && (
                  <div className="flex flex-col gap-1 ml-4 mt-1 border-l-2 border-[#F1F3F4] pl-2">
                    {tab.subItems!.map(sub => {
                      const isSubActive = isActive && activeSubTab === sub;
                      return (
                        <button
                          key={sub}
                          onClick={() => { setActiveTab(tab.name); setActiveSubTab(sub); }}
                          className={`text-left px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                            isSubActive ? 'bg-[#F1F3F4] text-[#202124]' : 'text-[#5F6368] hover:bg-[#F8F9FA] hover:text-[#202124]'
                          }`}
                          style={isSubActive ? { borderLeft: `3px solid ${tab.color}` } : { borderLeft: '3px solid transparent' }}
                        >
                          {SUBTAB_DISPLAY_NAMES[sub] || sub}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-h-screen pb-20 overflow-x-auto">
        <div className="max-w-[1600px] px-6 md:px-10 py-8 mx-auto">

        {activeTab !== 'Overview' && activeTab !== 'App Engagement' && activeTab !== 'Schools' ? (
          /* Coming Soon State */
          <div className="bg-white rounded-[24px] shadow-sm p-16 flex flex-col items-center text-center mt-4 border border-[#E8EAED]">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mb-6 relative"
                 style={{ backgroundColor: `${TAB_CONFIG.find(t => t.name === activeTab)?.color}1F` }}>
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: TAB_CONFIG.find(t => t.name === activeTab)?.color }} />
            </div>
            <h2 className="font-[family-name:var(--font-display)] font-bold text-[20px] text-[#202124] mb-2">
              {activeTab} is on its way
            </h2>
            <p className="text-[#5F6368] text-[14px]">We're building out this view. Check back soon for more data insights.</p>
          </div>
        ) : (
          /* Overview Content */
          <>
            <PectaFilterBar 
              availableDistricts={derived.allDistricts}
              availableApps={derived.allApps}
              lastUpdated={lastUpdated}
              maxDate={derived.trueLatestDataDate}
              onMenuClick={() => setIsDrawerOpen(true)}
            />

            {activeTab === 'Overview' && (
              <div className="mt-6">
                {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 relative">
              {activeApps.length > 0 && <UnrelatedNotice text="Unrelated to App filter" />}
              {derived.kpiData.map((kpi: any, i: number) => (
                <div key={i} 
                  className="rounded-[20px] px-5 py-5 flex flex-col shadow-sm"
                  style={{ backgroundColor: kpi.bg }}
                >
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mb-3">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: kpi.dot }} />
                    <span className="text-[11px] font-bold tracking-wider" style={{ color: kpi.textColor }}>{kpi.label}</span>
                    <InfoTooltip text={kpi.tooltip} textColor={kpi.textColor} />
                    {kpi.badge && (
                      <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] font-semibold tracking-normal ml-auto"
                        style={{ backgroundColor: 'rgba(255,255,255,0.25)', color: kpi.textColor }}>
                        {kpi.badge}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline mt-auto">
                    <span className="font-[family-name:var(--font-display)] text-[28px] font-bold tracking-tight leading-none" style={{ color: kpi.textColor }}>
                      {typeof kpi.value === 'number' ? kpi.value.toLocaleString() : kpi.value}
                    </span>
                    {kpi.unit && <span className="text-[14px] ml-1" style={{ color: kpi.textColor }}>{kpi.unit}</span>}
                  </div>
                </div>
              ))}
            </div>

            {/* Second Row Label */}
            <div className="text-[11px] font-bold text-[#9AA0A6] tracking-wider mt-6 mb-2">
              DURING SELECTED PERIOD ({effectiveDateStartStr} — {effectiveDateEndStr})
            </div>

            {/* Second Row KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 relative">
              {activeApps.length > 0 && <UnrelatedNotice text="Unrelated to App filter" />}
              {derived.kpiDataFiltered.map((kpi: any, i: number) => (
                <div key={i} 
                  className="rounded-[20px] px-5 py-5 flex flex-col shadow-sm"
                  style={{ backgroundColor: kpi.bg }}
                >
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mb-3">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: kpi.dot }} />
                    <span className="text-[11px] font-bold tracking-wider" style={{ color: kpi.textColor }}>{kpi.label}</span>
                    <InfoTooltip text={kpi.tooltip} textColor={kpi.textColor} />
                  </div>
                  <div className="flex items-baseline mt-auto">
                    <span className="font-[family-name:var(--font-display)] text-[28px] font-bold tracking-tight leading-none" style={{ color: kpi.textColor }}>
                      {typeof kpi.value === 'number' ? kpi.value.toLocaleString() : kpi.value}
                    </span>
                    {kpi.unit && <span className="text-[14px] ml-1" style={{ color: kpi.textColor }}>{kpi.unit}</span>}
                  </div>
                </div>
              ))}
            </div>

            {/* District Table */}
            <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] relative mb-8">
              {activeApps.length > 0 && <UnrelatedNotice text="Unrelated to App filter" />}
              <div className="absolute top-0 left-0 right-0 h-[4px] bg-gradient-to-r from-[#4285F4] via-[#EA4335] via-[#FBBC04] to-[#34A853] rounded-t-[20px]" />
              <div className="p-6 pb-4 border-b border-[#E8EAED]">
                <h3 className="font-[family-name:var(--font-display)] font-bold text-[18px] text-[#202124] mb-1">District-wise Activation</h3>
                <p className="text-[13px] text-[#5F6368]">
                  {drillDistrict ? `Schools in ${drillDistrict}, ranked by Ever Logged In.` : 'All districts, ranked by Ever Logged In. Click a district to see its schools.'}
                </p>
                {drillDistrict && (
                  <button onClick={() => setDrillDistrict(null)} 
                    className="flex items-center gap-1 text-[13px] text-[#1A73E8] font-semibold mt-3 hover:underline">
                    ← Back to all districts — Showing schools in {drillDistrict}
                  </button>
                )}
                <div className="flex items-center gap-2 mt-4 flex-wrap">
                  <span className="text-[12px] font-bold text-[#5F6368] uppercase tracking-wide">Show:</span>
                  {[
                    { key: 'all', label: 'All' }, { key: 'top5', label: 'Top 5' }, 
                    { key: 'top10', label: 'Top 10' }, { key: 'bottom5', label: 'Bottom 5' }, 
                    { key: 'bottom10', label: 'Bottom 10' }
                  ].map(opt => (
                    <button key={opt.key} onClick={() => setRankFilter(opt.key as any)}
                      className={`px-3 py-1 rounded-full text-[12px] font-semibold border transition-colors ${
                        rankFilter === opt.key ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#D2E3FC]' : 'bg-white text-[#5F6368] border-[#DADCE0] hover:bg-[#F8F9FA]'
                      }`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              
              <DistrictBarChart 
                data={rankingsSliced} 
                sortKey={districtSortKey} 
                sortDir={districtSortDir} 
                onSortChange={handleSortChange}
                onDistrictClick={setDrillDistrict}
                isSchoolView={!!drillDistrict}
              />

              {derived.districtRankings.length > 0 && (
                <div className="bg-[#F8F9FA] px-6 py-4 text-[12px] text-[#5F6368] font-medium border-t border-[#E8EAED]">
                  <div>
                    {rankFilter === 'all' 
                      ? `All ${rankingsSliced.length} districts shown account for 100% of all licensed users.`
                      : `${rankLabel} account for ${sliceTotalPercent}% of all licensed users in this selection.`}
                  </div>
                  <div className="mt-1 opacity-70">Login Rate per district = (Logged In (Period) ÷ Total Licensed) × 100, using fresh sign-ins within the selected date range — not cumulative all-time logins.</div>
                </div>
              )}
            </div>

            {/* Trend Chart */}
            <div className="mb-7">
              <div className="bg-white rounded-[20px] shadow-sm p-6 border border-[#E8EAED] relative">
                {activeApps.length > 0 && <UnrelatedNotice text="Unrelated to App filter" />}
                <div className="absolute top-0 left-0 right-0 h-[4px] bg-gradient-to-r from-[#4285F4] to-[#34A853] rounded-t-[20px]" />
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-[family-name:var(--font-display)] font-bold text-[18px] text-[#202124] flex items-center">
                    Trend — {trendView === 'daily' ? 'New Logins per Day' : 'Ever Logged In (Cumulative)'}
                    <InfoTooltip text="New per Day shows how many additional accounts logged in for the first time on each date. Cumulative shows the running total of all accounts that have ever logged in, up to each date." />
                  </h3>
                  <div className="flex gap-1 bg-[#F1F3F4] rounded-full p-1">
                    <button
                      onClick={() => setTrendView('daily')}
                      className={`px-3 py-1 text-[12px] font-semibold rounded-full transition-colors ${
                        trendView === 'daily' ? 'bg-white text-[#1A73E8] shadow-sm' : 'text-[#5F6368]'
                      }`}
                    >
                      New per Day
                    </button>
                    <button
                      onClick={() => setTrendView('cumulative')}
                      className={`px-3 py-1 text-[12px] font-semibold rounded-full transition-colors ${
                        trendView === 'cumulative' ? 'bg-white text-[#1A73E8] shadow-sm' : 'text-[#5F6368]'
                      }`}
                    >
                      Cumulative
                    </button>
                  </div>
                </div>
                <TrendChartSVG 
                  cumulativeData={derived.trendData} 
                  dailyData={derived.dailyDeltas}
                  labels={derived.trendLabels} 
                  mode={trendView} 
                  trueLatestDataDate={derived.trueLatestDataDate}
                />
              </div>
            </div>

            {/* App Usage */}
            <div className="mb-7">
              <div className="bg-white rounded-[20px] shadow-sm p-6 border border-[#E8EAED] relative">
                <div className="absolute top-0 left-0 right-0 h-[4px] bg-gradient-to-r from-[#EA4335] to-[#FBBC04] rounded-t-[20px]" />
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <h3 className="font-[family-name:var(--font-display)] font-bold text-[18px] text-[#202124] flex items-center gap-3">
                      App Usage — Distinct Users (Selected Period)
                      {appUsageLoading && (
                        <span className="text-[12px] font-normal text-[#9AA0A6] flex items-center gap-1.5 bg-[#F1F3F4] px-2 py-0.5 rounded-full">
                          <svg className="animate-spin h-3 w-3 text-[#1A73E8]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Updating...
                        </span>
                      )}
                    </h3>
                    <InfoTooltip text="Number of distinct accounts that used each app at least once during the selected Date Range, out of all provisioned accounts. Deduplicated per app across the whole range (not a sum of daily counts) — approximate (BigQuery HLL_COUNT), accurate within a small margin." />
                  </div>
                </div>
                <p className="text-[12px] text-[#9AA0A6] mb-4 mt-1">
                  Number of distinct accounts that used each app at least once in the selected date range, out of all provisioned accounts
                </p>
                 {onlyContentTypesSelected && (
                    <div className="bg-[#F8F9FA] border border-[#E8EAED] rounded-xl p-3 mb-4 text-[12px] text-[#5F6368] flex items-center gap-2">
                      <Info className="h-4 w-4 text-[#1A73E8]" />
                      <span>Content type filters apply to the Content Types section under App Engagement &gt; Overview — this chart shows app-level usage only.</span>
                    </div>
                  )}
                  <div className="flex-1 flex flex-col justify-center">
                    <AppUsageScorecards 
                      data={(() => {
                        let rows = derived.appUsageRanked;
                        if (activeDistricts.length > 0) {
                          rows = rows.filter((d: any) => !d.orgWide);
                        }
                        if (activeApps.length > 0 && !onlyContentTypesSelected) {
                          rows = rows.filter((d: any) => {
                            const formatted = d.app.split('_').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                            return activeApps.includes(formatted) || activeApps.includes(d.app);
                          });
                        }
                        return rows;
                      })()} 
                      totalLicensed={derived.totalLicensed} 
                      dailyUsage={appUsageDaily}
                    />
                  </div>
                  {activeDistricts.length > 0 && appUsageDistinct.some((r: any) => r.orgWide) && (
                    <p className="text-[11px] text-[#9AA0A6] mt-3 pt-3 border-t border-[#E8EAED]">
                      Chat isn't broken down by district yet, so it's hidden while a district filter is applied.
                    </p>
                  )}
                  
                  <ContentTypeUsageSummary 
                    startStr={effectiveDateStartStr} 
                    endStr={effectiveDateEndStr || latestDateStr} 
                    districts={activeDistricts} 
                  />
              </div>
            </div>
              </div>
            )}
            
            {activeTab === 'App Engagement' && (
              <div className="mt-6">
                <h2 className="font-[family-name:var(--font-display)] font-bold text-[24px] text-[#202124] mb-6">
                  {SUBTAB_DISPLAY_NAMES[activeSubTab] || activeSubTab}
                </h2>
                
                {activeSubTab === 'Overview' ? (
                  <>
                    {!data ? (
                      <div className="flex items-center justify-center py-20">
                        <svg className="animate-spin h-8 w-8 text-[#1A73E8]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-8">
                        {!onlyContentTypesSelected && (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            {(() => {
                              const visibleApps = activeApps.length > 0 
                                ? APP_LIST.filter(a => activeApps.includes(a.appName))
                                : APP_LIST;
                              const cards = visibleApps.map((appItem) => {
                                const originalIndex = APP_LIST.findIndex(a => a.key === appItem.key);
                                const appColor = COLORS[originalIndex % COLORS.length];
                                
                                // Source numbers from appCardsSummary
                                const summaryRow = data.appCardsSummary?.find((r: any) => r.app_name === appItem.appName);
                                const activeUsers = summaryRow ? Number(summaryRow.distinct_active_users) : 0;
                                const totalLicensed = derived?.totalLicensed || 0;
                                const adoptionPct = totalLicensed > 0 ? ((activeUsers / totalLicensed) * 100).toFixed(1) : '0.0';

                                return (
                                  <AppEngagementCard
                                    key={appItem.key}
                                    app={appItem.appName}
                                    color={appColor}
                                    activeUsers={activeUsers}
                                    adoptionPct={adoptionPct}
                                    totalLicensed={totalLicensed}
                                    periodLabel={activeDateRange}
                                  />
                                );
                              });

                              const showGeminiSplit = activeApps.length === 0 || activeApps.includes('Gemini For Workspace');
                              if (showGeminiSplit) {
                                const totalLicensed = derived?.totalLicensed || 0;
                                const standaloneUsers = Number(data.geminiSplit?.find((r: any) => r.bucket === 'standalone')?.activeUsers) || 0;
                                const standaloneAdoptionPct = totalLicensed > 0 ? ((standaloneUsers / totalLicensed) * 100).toFixed(1) : '0.0';
                                cards.push(
                                  <AppEngagementCard
                                    key="gemini-standalone"
                                    app="Gemini (Standalone)"
                                    color="#8E75B2"
                                    activeUsers={standaloneUsers}
                                    adoptionPct={standaloneAdoptionPct}
                                    totalLicensed={totalLicensed}
                                    periodLabel={activeDateRange}
                                  />
                                );

                                const inAppOnlyUsers = Number(data.geminiSplit?.find((r: any) => r.bucket === 'in_app_only')?.activeUsers) || 0;
                                const inAppOnlyAdoptionPct = totalLicensed > 0 ? ((inAppOnlyUsers / totalLicensed) * 100).toFixed(1) : '0.0';
                                cards.push(
                                  <AppEngagementCard
                                    key="gemini-in-app-only"
                                    app="Gemini (In-App Only)"
                                    color="#6A4C93"
                                    activeUsers={inAppOnlyUsers}
                                    adoptionPct={inAppOnlyAdoptionPct}
                                    totalLicensed={totalLicensed}
                                    periodLabel={activeDateRange}
                                  />
                                );
                              }

                              return cards;
                            })()}
                          </div>
                        )}
                        
                        <div className="mt-8 border-t border-[#E8EAED] pt-8">
                          <h3 className="font-[family-name:var(--font-display)] font-bold text-[20px] text-[#202124] mb-6">Detailed Apps Metrics</h3>
                          
                          {(() => {
                            const appsWithoutDetailSection = ['Classroom', 'Read Along'];
                            const selectedAppsLackDetail = activeApps.length > 0 && activeApps.every(a => appsWithoutDetailSection.includes(a));
                            const selectedLackDetailApps = activeApps.filter(a => appsWithoutDetailSection.includes(a));

                            if (selectedAppsLackDetail) {
                              return (
                                <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-8 text-center">
                                  <p className="text-[14px] text-[#5F6368]">
                                    {activeApps.join(' and ')} {activeApps.length > 1 ? 'have' : 'has'}{' '}
                                    dedicated tabs with full detail — see{' '}
                                    {activeApps.includes('Classroom') && (
                                      <button onClick={() => { setActiveSubTab('Google Classroom'); }} 
                                        className="text-[#1A73E8] font-semibold hover:underline">
                                        Google Classroom
                                      </button>
                                    )}
                                    {activeApps.includes('Classroom') && activeApps.includes('Read Along') && ' and '}
                                    {activeApps.includes('Read Along') && (
                                      <button onClick={() => { setActiveSubTab('Read Along'); }} 
                                        className="text-[#1A73E8] font-semibold hover:underline">
                                        Read Along
                                      </button>
                                    )}
                                    {' '}in the sidebar.
                                  </p>
                                </div>
                              );
                            }

                            return (
                              <>
                                {selectedLackDetailApps.length > 0 && (
                                  <div className="mb-6 p-4 bg-[#F8F9FA] rounded-xl border border-[#E8EAED] text-[13px] text-[#5F6368] flex items-center gap-2">
                                    <span>
                                      Note: {selectedLackDetailApps.join(' and ')} {selectedLackDetailApps.length > 1 ? 'have' : 'has'}{' '}
                                      dedicated tabs — see{' '}
                                      {selectedLackDetailApps.includes('Classroom') && (
                                        <button onClick={() => { setActiveSubTab('Google Classroom'); }} 
                                          className="text-[#1A73E8] font-semibold hover:underline">
                                          Google Classroom
                                        </button>
                                      )}
                                      {selectedLackDetailApps.includes('Classroom') && selectedLackDetailApps.includes('Read Along') && ' and '}
                                      {selectedLackDetailApps.includes('Read Along') && (
                                        <button onClick={() => { setActiveSubTab('Read Along'); }} 
                                          className="text-[#1A73E8] font-semibold hover:underline">
                                          Read Along
                                        </button>
                                      )}
                                      {' '}in the sidebar.
                                    </span>
                                  </div>
                                )}

                                 {(activeApps.length === 0 || activeApps.includes('Gmail')) && !onlyContentTypesSelected && (
                                   <GmailDetailSection startStr={effectiveDateStartStr} endStr={effectiveDateEndStr} districts={activeDistricts} />
                                 )}
                                 {(activeApps.length === 0 || activeApps.includes('Drive')) && !onlyContentTypesSelected && (
                                   <DriveDetailSection startStr={effectiveDateStartStr} endStr={effectiveDateEndStr} districts={activeDistricts} />
                                 )}
                                 {(activeApps.length === 0 || activeApps.includes('Drive') || hasContentTypesSelected) && (
                                   <ContentTypeDetailSection startStr={effectiveDateStartStr} endStr={effectiveDateEndStr} districts={activeDistricts} activeApps={activeApps} />
                                 )}
                                 {(activeApps.length === 0 || activeApps.includes('Calendar')) && !onlyContentTypesSelected && (
                                   <CalendarDetailSection startStr={effectiveDateStartStr} endStr={effectiveDateEndStr} districts={activeDistricts} />
                                 )}
                                 {(activeApps.length === 0 || activeApps.includes('Google Forms')) && (
                                   <FormsDetailSection startStr={effectiveDateStartStr} endStr={effectiveDateEndStr} districts={activeDistricts} />
                                 )}
                                 {(activeApps.length === 0 || activeApps.includes('Gemini For Workspace')) && !onlyContentTypesSelected && (
                                   <GeminiDetailSection startStr={effectiveDateStartStr} endStr={effectiveDateEndStr} districts={activeDistricts} />
                                 )}
                                 {(activeApps.length === 0 || activeApps.includes('Meet')) && !onlyContentTypesSelected && (
                                   <MeetDetailSection startStr={effectiveDateStartStr} endStr={effectiveDateEndStr} districts={activeDistricts} />
                                 )}

                                 {!onlyContentTypesSelected && (() => {
                                   const visibleApps = activeApps.length > 0 
                                     ? APP_LIST.filter(a => activeApps.includes(a.appName))
                                     : APP_LIST;
                                   return visibleApps.slice(0, 6).filter(a => a.key !== 'gmail' && a.key !== 'drive' && a.key !== 'calendar' && a.key !== 'gemini' && a.key !== 'meet' && a.key !== 'classroom' && a.key !== 'forms').map((appItem) => {
                                     const originalIndex = APP_LIST.findIndex(a => a.key === appItem.key);
                                     const appTrend = appUsageDaily
                                       .filter((d: any) => d.app_name === appItem.appName)
                                       .sort((a: any, b: any) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
                                     
                                     const labels = appTrend.map((d: any) => d.event_date);
                                     const dailyData = appTrend.map((d: any) => Number(d.distinct_active_users) || 0);
                                     const appColor = COLORS[originalIndex % COLORS.length];

                                     return (
                                       <div key={appItem.key} className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6 mb-6">
                                         <div className="flex items-center gap-2 mb-4">
                                           <h4 className="font-bold text-[18px]">{appItem.appName}</h4>
                                           <InfoTooltip text={`Detailed engagement metrics for ${appItem.appName}`} />
                                         </div>
                                         <p className="text-[13px] text-[#5F6368] mb-6">Daily distinct active users over the selected date range.</p>
                                         
                                         <div className="h-[320px] w-full bg-white flex items-center justify-center">
                                           {dailyData.length > 0 ? (
                                             <AppTrendChartSVG 
                                               data={dailyData} 
                                               labels={labels} 
                                               color={appColor} 
                                             />
                                           ) : (
                                             <span className="text-[#9AA0A6] text-sm">No trend data available for this app</span>
                                           )}
                                         </div>
                                       </div>
                                     );
                                   });
                                 })()}
                              </>
                            );
                          })()}
                        </div>
                      </div>
                    )}
                  </>
                ) : activeSubTab === 'Read Along' ? (
                  <ReadAlongDetailTab startStr={effectiveDateStartStr} endStr={effectiveDateEndStr} districts={activeDistricts} />
                ) : activeSubTab === 'Google Classroom' ? (
                  <ClassroomDetailTab startStr={effectiveDateStartStr} endStr={effectiveDateEndStr} districts={activeDistricts} />
                ) : (
                  <div className="bg-white rounded-[24px] shadow-sm p-16 flex flex-col items-center text-center mt-4 border border-[#E8EAED]">
                    <div className="w-16 h-16 rounded-full flex items-center justify-center mb-6 relative"
                         style={{ backgroundColor: `${TAB_CONFIG.find(t => t.name === activeTab)?.color}1F` }}>
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: TAB_CONFIG.find(t => t.name === activeTab)?.color }} />
                    </div>
                    <h2 className="font-[family-name:var(--font-display)] font-bold text-[20px] text-[#202124] mb-2">
                      {SUBTAB_DISPLAY_NAMES[activeSubTab] || activeSubTab} is on its way
                    </h2>
                    <p className="text-[#5F6368] text-[14px]">We're building out this view. Check back soon for more data insights.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'Schools' && (
              <div className="mt-6">
                <SchoolsTab schools={derived.schoolsLatest} districts={activeDistricts} />
              </div>
            )}
          </>
        )}
        </div>
        <Footer />
      </main>
    </div>
  );
}

// -----------------------------------------------------------------------------
// App Engagement Trend Chart Component
// -----------------------------------------------------------------------------

function AppTrendChartSVG({ data, labels, color }: { data: number[], labels: string[], color: string }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(700);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(entries => {
      for (let entry of entries) {
        if (entry.contentRect.width > 0) {
          setWidth(entry.contentRect.width);
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const height = 320;
  const paddingLeft = 60, paddingRight = 20, paddingTop = 20, paddingBottom = 50;
  const innerWidth = width - paddingLeft - paddingRight;
  const innerHeight = height - paddingTop - paddingBottom;

  const maxVal = Math.max(...data, 10);
  const minVal = Math.min(...data, 0);
  const yRange = maxVal - minVal || 1;
  const yMax = maxVal + yRange * 0.1;
  const yMin = Math.max(0, minVal - yRange * 0.1);
  const yDiff = yMax - yMin || 1;

  const points = data.map((val, i) => {
    const x = paddingLeft + (i / Math.max(1, data.length - 1)) * innerWidth;
    const y = paddingTop + innerHeight - ((val - yMin) / yDiff) * innerHeight;
    return { x, y, val, label: labels[i] };
  });

  const polylineStr = points.map(p => `${p.x},${p.y}`).join(' ');
  const areaStr = `${points[0]?.x},${paddingTop + innerHeight} ${polylineStr} ${points[points.length - 1]?.x},${paddingTop + innerHeight}`;

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map(pct => ({
    y: paddingTop + innerHeight * pct,
    val: yMax - (yMax - yMin) * pct
  }));

  const minLabelSpacingPx = 85; 
  const xLabels: typeof points = [];
  let lastLabelX = -Infinity;
  points.forEach((p, i) => {
    const isLast = i === points.length - 1;
    if (p.x - lastLabelX >= minLabelSpacingPx || isLast) {
      if (isLast && xLabels.length > 0 && p.x - xLabels[xLabels.length - 1].x < minLabelSpacingPx) {
        xLabels[xLabels.length - 1] = p;
      } else {
        xLabels.push(p);
        lastLabelX = p.x;
      }
    }
  });

  const hp = hoverIdx !== null ? points[hoverIdx] : null;
  const tooltipW = 150, tooltipH = 44;
  let tipX = hp ? hp.x - tooltipW / 2 : 0;
  tipX = Math.max(0, Math.min(tipX, width - tooltipW));
  const tipY = hp ? Math.max(4, hp.y - tooltipH - 12) : 0;

  return (
    <div className="w-full" ref={containerRef}>
      <svg width="100%" height={height} className="block">
        <defs>
          <linearGradient id={`trendGradient-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <text x={16} y={paddingTop + innerHeight / 2} fill="#5F6368" fontSize="11" fontWeight="600"
          transform={`rotate(-90, 16, ${paddingTop + innerHeight / 2})`} textAnchor="middle">
          Daily Active Users
        </text>

        {gridLines.map((line, i) => (
          <g key={i}>
            <line x1={paddingLeft} y1={line.y} x2={width - paddingRight} y2={line.y} stroke="#EDEDED" strokeWidth="1" />
            <text x={paddingLeft - 10} y={line.y + 4} textAnchor="end" fill="#9AA0A6" fontSize="11">
              {Math.round(line.val).toLocaleString()}
            </text>
          </g>
        ))}

        {xLabels.map((p, i) => (
          <text key={i} x={p.x} y={height - paddingBottom + 20} textAnchor="middle" fill="#9AA0A6" fontSize="10">
            {formatChartDate(p.label)}
          </text>
        ))}
        <text x={paddingLeft + innerWidth / 2} y={height - 4} textAnchor="middle" fill="#5F6368" fontSize="11" fontWeight="600">
          Date
        </text>

        <>
          {points.length > 1 && <polygon points={areaStr} fill={`url(#trendGradient-${color.replace('#','')})`} />}
          {points.length > 1 && <polyline points={polylineStr} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
          {points.map((p, i) => (
            <circle key={`dot-${i}`} cx={p.x} cy={p.y} r={3.5} fill={color} stroke="#fff" strokeWidth="1" />
          ))}
          {points.map((p, i) => (
            <g key={i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} className="cursor-pointer">
              <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
              {hoverIdx === i && <circle cx={p.x} cy={p.y} r={6} fill="#fff" stroke={color} strokeWidth="2" />}
            </g>
          ))}
        </>

        {hp && (
          <g pointerEvents="none">
            <rect x={tipX} y={tipY} width={tooltipW} height={tooltipH} rx="8" fill="#202124" />
            <text x={tipX + tooltipW / 2} y={tipY + 18} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">
              {formatChartDate(hp.label)}
            </text>
            <text x={tipX + tooltipW / 2} y={tipY + 33} textAnchor="middle" fill="#fff" fontSize="11">
              {hp.val.toLocaleString()} active users
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

// -----------------------------------------------------------------------------
// App Engagement Card Component
// -----------------------------------------------------------------------------

const COLORS = ['#4285F4', '#EA4335', '#FBBC04', '#34A853', '#1A73E8', '#E37400', '#A142F4', '#009688'];


function AppEngagementCard({ app, color, activeUsers, adoptionPct, totalLicensed, periodLabel }: any) {
  const iconMeta = APP_ICON_MAP[app] || { icon: '/icons/apps/generic.svg' };
  return (
    <div className="rounded-[20px] px-5 py-5 flex flex-col shadow-sm" style={{ backgroundColor: color }}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="bg-white/90 rounded-lg p-1 flex items-center justify-center shrink-0 w-7 h-7">
            <img
              src={iconMeta.icon}
              alt={app}
              className="h-5 w-5 object-contain"
              onError={(e) => { (e.target as HTMLImageElement).src = '/icons/apps/generic.svg'; }}
            />
          </div>
          <span className="font-bold text-[14px] text-white">{app}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-white/70">{periodLabel}</span>
        </div>
        <InfoTooltip 
          text={`Distinct accounts that used ${app} at least once during the currently selected date range (${periodLabel}), out of ${totalLicensed.toLocaleString()} total provisioned accounts. Adoption % is relative to this period only, not lifetime usage. Deduplicated per app — approximate (BigQuery HLL_COUNT).`} 
          textColor="#fff" 
        />
      </div>
      <div className="text-[28px] font-bold leading-none mb-1 text-white">
        {activeUsers.toLocaleString()} <span className="text-[16px] font-medium text-white/80">users</span>
      </div>
      <div className="text-[12px] text-white/80">
        <span className="font-bold text-white">{adoptionPct}%</span> adoption this period
      </div>
    </div>
  );
}
// -----------------------------------------------------------------------------
// Multi-series Trend Chart Component
// -----------------------------------------------------------------------------

function MultiTrendChartSVG({ series, labels, leftAxisLabel = "Daily Active Users", rightAxisLabel }: { series: { label: string, color: string, data: number[], axis?: 'left'|'right' }[], labels: string[], leftAxisLabel?: string, rightAxisLabel?: string }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(700);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(entries => {
      for (let entry of entries) {
        if (entry.contentRect.width > 0) {
          setWidth(entry.contentRect.width);
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const height = 320;
  const paddingTop = 20, paddingBottom = 50;

  const leftSeries = series.filter(s => s.axis !== 'right');
  const rightSeries = series.filter(s => s.axis === 'right');

  const paddingLeft = 60;
  const paddingRight = rightSeries.length > 0 ? 75 : 20;

  const innerWidth = width - paddingLeft - paddingRight;
  const innerHeight = height - paddingTop - paddingBottom;

  const leftVals = leftSeries.flatMap(s => s.data);
  const rightVals = rightSeries.flatMap(s => s.data);

  const leftMax = Math.max(...leftVals, 10);
  const rightMax = rightSeries.length > 0 ? Math.max(...rightVals, 10) : 0;
  const leftMin = Math.min(...leftVals, 0);
  const rightMin = rightSeries.length > 0 ? Math.min(...rightVals, 0) : 0;

  const leftYRange = leftMax - leftMin || 1;
  const leftYMax = leftMax + leftYRange * 0.1;
  const leftYMin = Math.max(0, leftMin - leftYRange * 0.1);
  const leftYDiff = leftYMax - leftYMin || 1;

  const rightYRange = rightMax - rightMin || 1;
  const rightYMax = rightMax + rightYRange * 0.1;
  const rightYMin = Math.max(0, rightMin - rightYRange * 0.1);
  const rightYDiff = rightYMax - rightYMin || 1;

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map(pct => ({
    y: paddingTop + innerHeight * pct,
    leftVal: leftYMax - (leftYMax - leftYMin) * pct,
    rightVal: rightYMax - (rightYMax - rightYMin) * pct
  }));

  const minLabelSpacingPx = 85; 
  const xLabels: { x: number, y: number, label: string }[] = [];
  let lastLabelX = -Infinity;
  const numPoints = labels.length;
  labels.forEach((label, i) => {
    const x = paddingLeft + (i / Math.max(1, numPoints - 1)) * innerWidth;
    const isLast = i === numPoints - 1;
    if (x - lastLabelX >= minLabelSpacingPx || isLast) {
      if (isLast && xLabels.length > 0 && x - xLabels[xLabels.length - 1].x < minLabelSpacingPx) {
        xLabels[xLabels.length - 1] = { x, y: paddingTop + innerHeight, label };
      } else {
        xLabels.push({ x, y: paddingTop + innerHeight, label });
        lastLabelX = x;
      }
    }
  });

  return (
    <div className="w-full" ref={containerRef}>
      <div className="flex gap-4 mb-2 justify-end mr-4 flex-wrap">
        {series.map(s => (
          <div key={s.label} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
            <span className="text-[12px] text-[#5F6368] font-medium">{s.label}</span>
          </div>
        ))}
      </div>
      <svg width="100%" height={height} className="block">
        <text x={16} y={paddingTop + innerHeight / 2} fill="#5F6368" fontSize="11" fontWeight="600"
          transform={`rotate(-90, 16, ${paddingTop + innerHeight / 2})`} textAnchor="middle">
          {leftAxisLabel}
        </text>

        {rightSeries.length > 0 && rightAxisLabel && (
          <text x={width - 16} y={paddingTop + innerHeight / 2} fill="#5F6368" fontSize="11" fontWeight="600"
            transform={`rotate(90, ${width - 16}, ${paddingTop + innerHeight / 2})`} textAnchor="middle">
            {rightAxisLabel}
          </text>
        )}

        {gridLines.map((line, i) => (
          <g key={i}>
            <line x1={paddingLeft} y1={line.y} x2={width - paddingRight} y2={line.y} stroke="#EDEDED" strokeWidth="1" />
            <text x={paddingLeft - 10} y={line.y + 4} textAnchor="end" fill="#9AA0A6" fontSize="11">
              {Math.round(line.leftVal).toLocaleString()}
            </text>
            {rightSeries.length > 0 && (
              <text x={width - paddingRight + 10} y={line.y + 4} textAnchor="start" fill={rightSeries[0].color} fontSize="11">
                {Math.round(line.rightVal).toLocaleString()}
              </text>
            )}
          </g>
        ))}

        {xLabels.map((p, i) => (
          <text key={i} x={p.x} y={height - paddingBottom + 20} textAnchor="middle" fill="#9AA0A6" fontSize="10">
            {formatChartDate(p.label)}
          </text>
        ))}
        <text x={paddingLeft + innerWidth / 2} y={height - 4} textAnchor="middle" fill="#5F6368" fontSize="11" fontWeight="600">
          Date
        </text>

        {series.map(s => {
          const sMin = s.axis === 'right' ? rightYMin : leftYMin;
          const sDiff = s.axis === 'right' ? rightYDiff : leftYDiff;

          const points = s.data.map((val, i) => {
            const x = paddingLeft + (i / Math.max(1, s.data.length - 1)) * innerWidth;
            const y = paddingTop + innerHeight - ((val - sMin) / sDiff) * innerHeight;
            return { x, y, val };
          });
          const polylineStr = points.map(p => `${p.x},${p.y}`).join(' ');
          
          return (
            <g key={s.label}>
              <polyline points={polylineStr} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              {points.map((p, i) => (
                <circle key={`dot-${i}`} cx={p.x} cy={p.y} r={3.5} fill={s.color} stroke="#fff" strokeWidth="1" />
              ))}
              {points.map((p, i) => (
                <g key={i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} className="cursor-pointer">
                  <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                  {hoverIdx === i && <circle cx={p.x} cy={p.y} r={5.5} fill="#fff" stroke={s.color} strokeWidth="2" />}
                </g>
              ))}
            </g>
          );
        })}

        {hoverIdx !== null && (() => {
          const tooltipW = 200;
          const tooltipH = 34 + series.length * 15;
          let tipX = paddingLeft + (hoverIdx / Math.max(1, numPoints - 1)) * innerWidth - tooltipW / 2;
          tipX = Math.max(10, Math.min(tipX, width - tooltipW - 10));
          const tipY = paddingTop - 20;

          return (
            <g pointerEvents="none">
              <rect x={tipX} y={tipY} width={tooltipW} height={tooltipH} rx="8" fill="#202124" />
              <text x={tipX + tooltipW / 2} y={tipY + 18} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">
                {formatChartDate(labels[hoverIdx])}
              </text>
              {series.map((s, i) => (
                <text key={s.label} x={tipX + tooltipW / 2} y={tipY + 34 + i * 15} textAnchor="middle" fill="#fff" fontSize="11">
                  {s.label}: {s.data[hoverIdx].toLocaleString()}
                </text>
              ))}
            </g>
          );
        })()}
      </svg>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Gmail Detail Section
// -----------------------------------------------------------------------------

function GmailDetailSection({ startStr, endStr, districts }: { startStr: string, endStr: string, districts: string[] }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<'sent' | 'received'>('received');
  const [districtRankFilter, setDistrictRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');
  const [schoolRankFilter, setSchoolRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');

  useEffect(() => {
    async function fetchGmail() {
      if (!startStr) return;
      const effectiveStart = startStr === '1970-01-01' ? '2023-01-01' : startStr;
      setLoading(true);
      try {
        const distQuery = districts.length > 0 ? '&' + districts.map(d => `district=${encodeURIComponent(d)}`).join('&') : '';
        const res = await fetch(`/api/pecta-gmail-detail?start_date=${effectiveStart}&end_date=${endStr}${distQuery}`);
        const json = await res.json();
        setData(json);
      } catch (e) {
        console.error('Failed to load Gmail data', e);
      } finally {
        setLoading(false);
      }
    }
    fetchGmail();
  }, [startStr, endStr, districts]);

  if (loading) {
    return <div className="p-10 flex justify-center"><svg className="animate-spin h-8 w-8 text-[#1A73E8]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg></div>;
  }
  if (!data) return null;

  const labels = data.dailyTrend.map((d: any) => d.event_date);
  const sentData = data.dailyTrend.map((d: any) => Number(d.distinct_active_users_sent) || 0);
  const receivedData = data.dailyTrend.map((d: any) => Number(d.distinct_active_users_received) || 0);

  const totalSent = sentData.reduce((a: number, b: number) => a + b, 0);
  const totalReceived = receivedData.reduce((a: number, b: number) => a + b, 0);

  const formatNum = (num: number) => num.toLocaleString();

  const getDistrictRows = () => {
    let rows = data.byDistrict
      .map((d: any) => ({
        name: d.district,
        sent: Number(d.sent_emails) || 0,
        received: Number(d.received_emails) || 0,
      }))
      .sort((a: any, b: any) => b[sortKey] - a[sortKey]);
      
    if (districtRankFilter === 'top5') return rows.slice(0, 5);
    if (districtRankFilter === 'top10') return rows.slice(0, 10);
    if (districtRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (districtRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const getSchoolRows = () => {
    let rows = data.bySchool
      .map((d: any) => ({
        name: d.school_name,
        sent: Number(d.sent_emails) || 0,
        received: Number(d.received_emails) || 0,
      }))
      .sort((a: any, b: any) => b[sortKey] - a[sortKey]);
      
    if (schoolRankFilter === 'top5') return rows.slice(0, 5);
    if (schoolRankFilter === 'top10') return rows.slice(0, 10);
    if (schoolRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (schoolRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const roleData = data.byRole.reduce((acc: any, curr: any) => {
    acc[curr.user_role || 'Unknown'] = {
      sent: Number(curr.sent_emails) || 0,
      received: Number(curr.received_emails) || 0,
    };
    return acc;
  }, {});

  const faculty = roleData['Faculty'] || { sent: 0, received: 0 };
  const student = roleData['Student'] || { sent: 0, received: 0 };
  const unknown = roleData['Unknown'] || { sent: 0, received: 0 };

  const maxValueDistrict = Math.max(...getDistrictRows().map((d: any) => d[sortKey]), 1);
  const maxValueSchool = Math.max(...getSchoolRows().map((d: any) => d[sortKey]), 1);

  return (
    <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6 mb-6">
      <div className="flex items-center gap-2 border-b border-t-4 border-[#E8EAED] border-t-[#EA4335] pt-4 pb-4 -mt-6 -mx-6 px-6 mb-6 rounded-t-[20px]">
        <img src="/icons/apps/gmail.svg" alt="Gmail" className="h-6 w-6 object-contain" onError={(e) => { (e.target as HTMLImageElement).src = '/icons/apps/generic.svg'; }} />
        <h4 className="font-bold text-[18px]">Gmail</h4>
      </div>
      
      {/* (a) & (b) Trend Chart & Summary Stats */}
      <div className="mb-10">
        <div className="flex gap-8 mb-6">
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Total Sent <InfoTooltip text="Total emails sent across all accounts in the selected date range." /></div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalSent)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Total Received <InfoTooltip text="Total emails received across all accounts in the selected date range." /></div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalReceived)}</div>
          </div>
        </div>
        
        <MultiTrendChartSVG 
          series={[
            { label: 'Received', color: '#4285F4', data: receivedData, axis: 'left' },
            { label: 'Sent', color: '#34A853', data: sentData, axis: 'right' }
          ]} 
          labels={labels} 
        />
      </div>

      {/* (c) & (d) District & School Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By District</h5>
              <InfoTooltip text="Total emails sent or received by accounts in each district during the selected date range, based on Google Workspace delivery logs." />
            </div>
            <div className="flex bg-[#F1F3F4] rounded-lg p-1">
              <button onClick={() => setSortKey('received')} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors ${sortKey === 'received' ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>Received</button>
              <button onClick={() => setSortKey('sent')} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors ${sortKey === 'sent' ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>Sent</button>
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setDistrictRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${districtRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getDistrictRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className={`h-full ${sortKey === 'received' ? 'bg-[#4285F4]' : 'bg-[#34A853]'}`} style={{ width: `${Math.max((row[sortKey] / maxValueDistrict) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[sortKey])}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By School</h5>
              <InfoTooltip text="Total emails sent or received by accounts in each school during the selected date range, based on Google Workspace delivery logs." />
            </div>
            <div className="flex bg-[#F1F3F4] rounded-lg p-1">
              <button onClick={() => setSortKey('received')} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors ${sortKey === 'received' ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>Received</button>
              <button onClick={() => setSortKey('sent')} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors ${sortKey === 'sent' ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>Sent</button>
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setSchoolRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${schoolRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getSchoolRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className={`h-full ${sortKey === 'received' ? 'bg-[#4285F4]' : 'bg-[#34A853]'}`} style={{ width: `${Math.max((row[sortKey] / maxValueSchool) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[sortKey])}</div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#9AA0A6] mt-3">
            {schoolRankFilter === 'all' 
              ? `Showing all ${data.bySchool.length} schools by email volume.` 
              : `Showing ${schoolRankFilter.replace('top', 'top ').replace('bottom', 'bottom ')} of ${data.bySchool.length} schools by email volume.`}
          </p>
        </div>
      </div>

      {/* (e) Role Breakdown */}
      <div>
        <div className="flex items-center gap-1 mb-4">
          <h5 className="font-bold text-[15px] text-[#202124]">By Role</h5>
          <InfoTooltip text="Total emails sent and received by account role during the selected date range, based on Google Workspace delivery logs." />
        </div>
        <div className="flex gap-4 mb-4">
          {[
            { label: 'Faculty', data: faculty },
            { label: 'Student', data: student },
            { label: 'Unknown', data: unknown }
          ].map(role => (
            <div key={role.label} className="bg-[#F8F9FA] border border-[#E8EAED] rounded-[12px] p-4 flex-1">
              <div className="text-[13px] font-semibold text-[#202124] mb-1">{role.label}</div>
              <div className="text-[20px] font-bold text-[#1A73E8] mb-1">{formatNum(role.data.sent + role.data.received)}</div>
              <div className="text-[11px] text-[#5F6368]">Sent {formatNum(role.data.sent)} &middot; Received {formatNum(role.data.received)}</div>
            </div>
          ))}
        </div>
        <p className="text-[12px] text-[#5F6368] bg-[#F1F3F4] rounded-[8px] p-3 inline-block">
          Note: all email volumes on this dashboard are generated sample data, so figures are illustrative only.
        </p>
      </div>

    </div>
  );
}

// -----------------------------------------------------------------------------
// Drive Detail Section
// -----------------------------------------------------------------------------

function DriveDetailSection({ startStr, endStr, districts }: { startStr: string, endStr: string, districts: string[] }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<string>('files_added');
  const [districtRankFilter, setDistrictRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');
  const [schoolRankFilter, setSchoolRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');

  useEffect(() => {
    async function fetchDrive() {
      if (!startStr) return;
      const effectiveStart = startStr === '1970-01-01' ? '2023-01-01' : startStr;
      setLoading(true);
      try {
        const distQuery = districts.length > 0 ? '&' + districts.map(d => `district=${encodeURIComponent(d)}`).join('&') : '';
        const res = await fetch(`/api/pecta-drive-detail?start_date=${effectiveStart}&end_date=${endStr}${distQuery}`);
        const json = await res.json();
        setData(json);
      } catch (e) {
        console.error('Failed to load Drive data', e);
      } finally {
        setLoading(false);
      }
    }
    fetchDrive();
  }, [startStr, endStr, districts]);

  if (loading) {
    return <div className="p-10 flex justify-center"><svg className="animate-spin h-8 w-8 text-[#1A73E8]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg></div>;
  }
  if (!data) return null;

  const labels = data.dailyTrend.map((d: any) => d.event_date);
  
  const filesAddedData = data.dailyTrend.map((d: any) => Number(d.files_added) || 0);
  const editsData = data.dailyTrend.map((d: any) => Number(d.edits) || 0);
  const viewsData = data.dailyTrend.map((d: any) => Number(d.views) || 0);
  const downloadsData = data.dailyTrend.map((d: any) => Number(d.downloads) || 0);
  const externalSharesData = data.dailyTrend.map((d: any) => Number(d.external_shares) || 0);
  const internalSharesData = data.dailyTrend.map((d: any) => Number(d.internal_shares) || 0);
  const otherPermData = data.dailyTrend.map((d: any) => Number(d.other_permission_changes) || 0);

  const totalFilesAdded = filesAddedData.reduce((a: number, b: number) => a + b, 0);
  const totalEdits = editsData.reduce((a: number, b: number) => a + b, 0);
  const totalViews = viewsData.reduce((a: number, b: number) => a + b, 0);
  const totalDownloads = downloadsData.reduce((a: number, b: number) => a + b, 0);
  const totalExternalShares = externalSharesData.reduce((a: number, b: number) => a + b, 0);

  const formatNum = (num: number) => num.toLocaleString();

  const getDistrictRows = () => {
    let rows = data.byDistrict
      .map((d: any) => ({
        name: d.district,
        files_added: Number(d.files_added) || 0,
        edits: Number(d.edits) || 0,
        views: Number(d.views) || 0,
        downloads: Number(d.downloads) || 0,
        external_shares: Number(d.external_shares) || 0,
        internal_shares: Number(d.internal_shares) || 0,
        other_permission_changes: Number(d.other_permission_changes) || 0
      }))
      .sort((a: any, b: any) => b[sortKey] - a[sortKey]);
      
    if (districtRankFilter === 'top5') return rows.slice(0, 5);
    if (districtRankFilter === 'top10') return rows.slice(0, 10);
    if (districtRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (districtRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const getSchoolRows = () => {
    let rows = data.bySchool
      .map((d: any) => ({
        name: d.school_name,
        files_added: Number(d.files_added) || 0,
        edits: Number(d.edits) || 0,
        views: Number(d.views) || 0,
        downloads: Number(d.downloads) || 0,
        external_shares: Number(d.external_shares) || 0,
        internal_shares: Number(d.internal_shares) || 0,
        other_permission_changes: Number(d.other_permission_changes) || 0
      }))
      .sort((a: any, b: any) => b[sortKey] - a[sortKey]);
      
    if (schoolRankFilter === 'top5') return rows.slice(0, 5);
    if (schoolRankFilter === 'top10') return rows.slice(0, 10);
    if (schoolRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (schoolRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const roleData = data.byRole.reduce((acc: any, curr: any) => {
    acc[curr.role || 'Unknown'] = {
      files_added: Number(curr.files_added) || 0,
      edits: Number(curr.edits) || 0,
      views: Number(curr.views) || 0,
      downloads: Number(curr.downloads) || 0,
      external_shares: Number(curr.external_shares) || 0,
      internal_shares: Number(curr.internal_shares) || 0,
      other_permission_changes: Number(curr.other_permission_changes) || 0,
    };
    return acc;
  }, {});

  const faculty = roleData['Faculty'] || { files_added: 0, edits: 0, views: 0, downloads: 0, external_shares: 0, internal_shares: 0, other_permission_changes: 0 };
  const student = roleData['Student'] || { files_added: 0, edits: 0, views: 0, downloads: 0, external_shares: 0, internal_shares: 0, other_permission_changes: 0 };
  const unknown = roleData['Unknown'] || { files_added: 0, edits: 0, views: 0, downloads: 0, external_shares: 0, internal_shares: 0, other_permission_changes: 0 };

  const maxValueDistrict = Math.max(...getDistrictRows().map((d: any) => d[sortKey]), 1);
  const maxValueSchool = Math.max(...getSchoolRows().map((d: any) => d[sortKey]), 1);

  const filterOptions = [
    { key: 'files_added', label: 'Files Added' },
    { key: 'edits', label: 'Edits' },
    { key: 'views', label: 'Views' },
    { key: 'downloads', label: 'Downloads' },
    { key: 'external_shares', label: 'External Shares' },
    { key: 'internal_shares', label: 'Internal Shares' },
    { key: 'other_permission_changes', label: 'Other Perm Changes' }
  ];

  return (
    <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6 mb-6">
      <div className="flex items-center gap-2 border-b border-t-4 border-[#E8EAED] border-t-[#EA4335] pt-4 pb-4 -mt-6 -mx-6 px-6 mb-6 rounded-t-[20px]">
        <img src="/icons/apps/drive.svg" alt="Drive" className="h-6 w-6 object-contain" onError={(e) => { (e.target as HTMLImageElement).src = '/icons/apps/generic.svg'; }} />
        <h4 className="font-bold text-[18px]">Drive</h4>
      </div>
      
      {/* (a) & (b) Trend Chart & Summary Stats */}
      <div className="mb-10">
        <div className="flex gap-8 mb-6 flex-wrap">
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Files Added</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalFilesAdded)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Edits</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalEdits)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Views</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalViews)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Downloads</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalDownloads)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">External Shares</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalExternalShares)}</div>
          </div>
        </div>
        
        <MultiTrendChartSVG 
          series={[
            { label: 'Files Added', color: '#4285F4', data: filesAddedData, axis: 'left' },
            { label: 'Edits', color: '#1A73E8', data: editsData, axis: 'left' },
            { label: 'Views', color: '#34A853', data: viewsData, axis: 'left' },
            { label: 'Downloads', color: '#009688', data: downloadsData, axis: 'left' },
            { label: 'External Shares', color: '#EA4335', data: externalSharesData, axis: 'right' },
            { label: 'Internal Shares', color: '#FBBC04', data: internalSharesData, axis: 'right' },
            { label: 'Other Permission Changes', color: '#9AA0A6', data: otherPermData, axis: 'right' }
          ]}
          labels={labels} 
          leftAxisLabel="Content Activity (Files, Edits, Views, Downloads)"
          rightAxisLabel="Sharing Activity"
        />
      </div>

      {/* (c) & (d) District & School Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By District</h5>
              <InfoTooltip text="Drive activity by district based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mr-4 overflow-x-auto no-scrollbar">
              {filterOptions.map(opt => (
                <button key={opt.key} onClick={() => setSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${sortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setDistrictRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${districtRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getDistrictRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className="h-full bg-[#EA4335]" style={{ width: `${Math.max((row[sortKey] / maxValueDistrict) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[sortKey])}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By School</h5>
              <InfoTooltip text="Drive activity by school based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mr-4 overflow-x-auto no-scrollbar">
              {filterOptions.map(opt => (
                <button key={opt.key} onClick={() => setSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${sortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setSchoolRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${schoolRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getSchoolRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className="h-full bg-[#EA4335]" style={{ width: `${Math.max((row[sortKey] / maxValueSchool) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[sortKey])}</div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#9AA0A6] mt-3">
            {schoolRankFilter === 'all' 
              ? `Showing all ${data.bySchool.length} schools by volume.` 
              : `Showing ${schoolRankFilter.replace('top', 'top ').replace('bottom', 'bottom ')} of ${data.bySchool.length} schools by volume.`}
          </p>
        </div>
      </div>

      {/* (e) Role Breakdown */}
      <div>
        <div className="flex items-center gap-1 mb-4">
          <h5 className="font-bold text-[15px] text-[#202124]">By Role</h5>
          <InfoTooltip text="Drive activity by account role." />
        </div>
        <div className="flex gap-4 mb-4">
          {[
            { label: 'Faculty', data: faculty },
            { label: 'Student', data: student },
            { label: 'Unknown', data: unknown }
          ].map(role => {
            const total = role.data.files_added + role.data.edits + role.data.views + role.data.downloads + role.data.external_shares + role.data.internal_shares + role.data.other_permission_changes;
            const shares = role.data.external_shares + role.data.internal_shares + role.data.other_permission_changes;
            return (
              <div key={role.label} className="bg-[#F8F9FA] border border-[#E8EAED] rounded-[12px] p-4 flex-1">
                <div className="text-[13px] font-semibold text-[#202124] mb-1">{role.label}</div>
                <div className="text-[20px] font-bold text-[#EA4335] mb-1">{formatNum(total)}</div>
                <div className="text-[11px] text-[#5F6368]">
                  {formatNum(role.data.files_added)} Files &middot; {formatNum(role.data.edits)} Edits &middot; {formatNum(role.data.views)} Views &middot; {formatNum(role.data.downloads)} Downloads &middot; {formatNum(shares)} Shares
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Content Types Detail Section
// -----------------------------------------------------------------------------

function ContentTypeDetailSection({ startStr, endStr, districts, activeApps = [] }: { startStr: string, endStr: string, districts: string[], activeApps?: string[] }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<string>('google_docs');
  const [rankFilter, setRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');
  const [schoolRankFilter, setSchoolRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');

  useEffect(() => {
    async function fetchContentTypes() {
      if (!startStr) return;
      const effectiveStart = startStr === '1970-01-01' ? '2023-01-01' : startStr;
      setLoading(true);
      try {
        const distQuery = districts.length > 0 ? '&' + districts.map(d => `district=${encodeURIComponent(d)}`).join('&') : '';
        const res = await fetch(`/api/pecta-content-type-detail?start_date=${effectiveStart}&end_date=${endStr}${distQuery}`);
        const json = await res.json();
        setData(json);
      } catch (e) {
        console.error('Failed to load Content Type data', e);
      } finally {
        setLoading(false);
      }
    }
    fetchContentTypes();
  }, [startStr, endStr, districts]);

  if (loading) {
    return <div className="p-10 flex justify-center"><svg className="animate-spin h-8 w-8 text-[#1A73E8]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg></div>;
  }
  if (!data) return null;

  const labels = data.dailyTrend.map((d: any) => d.event_date);
  
  const googleDocsData = data.dailyTrend.map((d: any) => Number(d.google_docs) || 0);
  const googleSheetsData = data.dailyTrend.map((d: any) => Number(d.google_sheets) || 0);
  const googleSlidesData = data.dailyTrend.map((d: any) => Number(d.google_slides) || 0);
  const googleFormsData = data.dailyTrend.map((d: any) => Number(d.google_forms) || 0);
  const googleSitesData = data.dailyTrend.map((d: any) => Number(d.google_sites) || 0);
  const googleDrawingsData = data.dailyTrend.map((d: any) => Number(d.google_drawings) || 0);
  const pdfsData = data.dailyTrend.map((d: any) => Number(d.pdfs) || 0);
  const foldersData = data.dailyTrend.map((d: any) => Number(d.folders) || 0);
  const jpegImagesData = data.dailyTrend.map((d: any) => Number(d.jpeg_images) || 0);
  const pngImagesData = data.dailyTrend.map((d: any) => Number(d.png_images) || 0);
  const msWordData = data.dailyTrend.map((d: any) => Number(d.ms_word) || 0);
  const msExcelData = data.dailyTrend.map((d: any) => Number(d.ms_excel) || 0);
  const msPowerpointData = data.dailyTrend.map((d: any) => Number(d.ms_powerpoint) || 0);
  const mp4VideosData = data.dailyTrend.map((d: any) => Number(d.mp4_videos) || 0);
  const otherVideosData = data.dailyTrend.map((d: any) => Number(d.other_videos) || 0);
  const textFilesData = data.dailyTrend.map((d: any) => Number(d.text_files) || 0);
  const htmlFilesData = data.dailyTrend.map((d: any) => Number(d.html_files) || 0);
  const shortcutsData = data.dailyTrend.map((d: any) => Number(d.shortcuts) || 0);
  const otherData = data.dailyTrend.map((d: any) => Number(d.other) || 0);

  const totalGoogleDocs = googleDocsData.reduce((a: number, b: number) => a + b, 0);
  const totalGoogleSheets = googleSheetsData.reduce((a: number, b: number) => a + b, 0);
  const totalGoogleSlides = googleSlidesData.reduce((a: number, b: number) => a + b, 0);
  const totalGoogleForms = googleFormsData.reduce((a: number, b: number) => a + b, 0);

  const formatNum = (num: number) => num.toLocaleString();

  const contentTypesList = [
    { key: 'google_docs', label: 'Google Docs' },
    { key: 'google_sheets', label: 'Google Sheets' },
    { key: 'google_slides', label: 'Google Slides' },
    { key: 'google_forms', label: 'Google Forms' },
    { key: 'google_sites', label: 'Google Sites' },
    { key: 'google_drawings', label: 'Google Drawings' },
    { key: 'pdfs', label: 'PDFs' },
    { key: 'folders', label: 'Folders' },
    { key: 'jpeg_images', label: 'JPEG Images' },
    { key: 'png_images', label: 'PNG Images' },
    { key: 'ms_word', label: 'MS Word' },
    { key: 'ms_excel', label: 'MS Excel' },
    { key: 'ms_powerpoint', label: 'MS PowerPoint' },
    { key: 'mp4_videos', label: 'MP4 Videos' },
    { key: 'other_videos', label: 'Other Videos' },
    { key: 'text_files', label: 'Text Files' },
    { key: 'html_files', label: 'HTML Files' },
    { key: 'shortcuts', label: 'Shortcuts' },
    { key: 'other', label: 'Other' }
  ];

  const CONTENT_TYPES = ['Google Docs', 'Google Sheets', 'Google Slides', 'Google Forms', 'Google Sites', 'Google Drawings', 'PDFs', 'Folders'];
  const selectedTypes = activeApps.filter(a => CONTENT_TYPES.includes(a));
  const hasContentTypesSelected = selectedTypes.length > 0;
  const selectedKeys = selectedTypes.map(a => a.toLowerCase().replace(/[^a-z0-9]+/g, '_'));

  const selectableContentTypes = hasContentTypesSelected
    ? contentTypesList.filter(ct => selectedKeys.includes(ct.key))
    : contentTypesList;

  const currentSortKey = selectableContentTypes.some(ct => ct.key === sortKey)
    ? sortKey
    : selectableContentTypes[0]?.key || 'google_docs';

  const getDistrictRows = () => {
    let rows = data.byDistrict
      .map((d: any) => {
        const item: any = { name: d.district };
        contentTypesList.forEach(ct => {
          item[ct.key] = Number(d[ct.key]) || 0;
        });
        return item;
      })
      .sort((a: any, b: any) => b[currentSortKey] - a[currentSortKey]);
      
    if (rankFilter === 'top5') return rows.slice(0, 5);
    if (rankFilter === 'top10') return rows.slice(0, 10);
    if (rankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (rankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const getSchoolRows = () => {
    let rows = data.bySchool
      .map((d: any) => {
        const item: any = { name: d.school_name };
        contentTypesList.forEach(ct => {
          item[ct.key] = Number(d[ct.key]) || 0;
        });
        return item;
      })
      .sort((a: any, b: any) => b[currentSortKey] - a[currentSortKey]);
      
    if (schoolRankFilter === 'top5') return rows.slice(0, 5);
    if (schoolRankFilter === 'top10') return rows.slice(0, 10);
    if (schoolRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (schoolRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const getRoleCardData = (roleName: string) => {
    const roleRow = (data.byRole || []).find((r: any) => r.role?.toUpperCase() === roleName.toUpperCase()) || {};
    const items = contentTypesList.map(ct => ({
      label: ct.label,
      value: Number(roleRow[ct.key]) || 0
    }));
    const sum = items.reduce((a, b) => a + b.value, 0);
    const top3 = [...items]
      .sort((a, b) => b.value - a.value)
      .filter(item => item.value > 0)
      .slice(0, 3);
    
    return {
      sum,
      top3Str: top3.length > 0
        ? top3.map(item => `${item.label}: ${item.value.toLocaleString()}`).join(', ')
        : 'No activity'
    };
  };

  const faculty = getRoleCardData('Faculty');
  const student = getRoleCardData('Student');
  const unmatched = getRoleCardData('Unmatched');

  const maxValueDistrict = Math.max(...getDistrictRows().map((d: any) => d[currentSortKey]), 1);
  const maxValueSchool = Math.max(...getSchoolRows().map((d: any) => d[currentSortKey]), 1);

  const docSeries = [
    { label: 'Google Docs', color: '#4285F4', data: googleDocsData, axis: 'left', key: 'google_docs' },
    { label: 'Google Sheets', color: '#34A853', data: googleSheetsData, axis: 'left', key: 'google_sheets' },
    { label: 'Google Slides', color: '#FBBC04', data: googleSlidesData, axis: 'left', key: 'google_slides' },
    { label: 'Google Forms', color: '#673AB7', data: googleFormsData, axis: 'left', key: 'google_forms' },
    /* { label: 'Google Sites', color: '#009688', data: googleSitesData, axis: 'left', key: 'google_sites' }, */
    /* { label: 'Google Drawings', color: '#FF5722', data: googleDrawingsData, axis: 'left', key: 'google_drawings' }, */
    /* { label: 'PDFs', color: '#EA4335', data: pdfsData, axis: 'left', key: 'pdfs' }, */
    /* { label: 'Folders', color: '#9E9E9E', data: foldersData, axis: 'left', key: 'folders' } */
  ].filter(s => !hasContentTypesSelected || selectedKeys.includes(s.key));

  const otherSeries = [
    /* { label: 'JPEG Images', color: '#4285F4', data: jpegImagesData, axis: 'left', key: 'jpeg_images' }, */
    /* { label: 'PNG Images', color: '#34A853', data: pngImagesData, axis: 'left', key: 'png_images' }, */
    /* { label: 'MS Word', color: '#FBBC04', data: msWordData, axis: 'left', key: 'ms_word' }, */
    /* { label: 'MS Excel', color: '#673AB7', data: msExcelData, axis: 'left', key: 'ms_excel' }, */
    /* { label: 'MS PowerPoint', color: '#009688', data: msPowerpointData, axis: 'left', key: 'ms_powerpoint' }, */
    /* { label: 'MP4 Videos', color: '#FF5722', data: mp4VideosData, axis: 'left', key: 'mp4_videos' }, */
    /* { label: 'Other Videos', color: '#EA4335', data: otherVideosData, axis: 'left', key: 'other_videos' }, */
    /* { label: 'Text Files', color: '#9E9E9E', data: textFilesData, axis: 'left', key: 'text_files' }, */
    /* { label: 'HTML Files', color: '#03A9F4', data: htmlFilesData, axis: 'left', key: 'html_files' }, */
    /* { label: 'Shortcuts', color: '#E91E63', data: shortcutsData, axis: 'left', key: 'shortcuts' }, */
    /* { label: 'Other', color: '#795548', data: otherData, axis: 'left', key: 'other' } */
  ].filter(s => !hasContentTypesSelected || selectedKeys.includes(s.key));

  const showDocChart = docSeries.length > 0;
  const showOtherChart = otherSeries.length > 0;
  const useSingleColumn = !showDocChart || !showOtherChart;

  const showSummaryCards = !hasContentTypesSelected || selectedKeys.some(k => ['google_docs', 'google_sheets', 'google_slides', 'google_forms'].includes(k));

  return (
    <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6 mb-6">
      <div className="flex items-center gap-2 border-b border-t-4 border-[#E8EAED] border-t-[#673AB7] pt-4 pb-4 -mt-6 -mx-6 px-6 mb-6 rounded-t-[20px]">
        <img src="/icons/apps/drive.svg" alt="Content Types" className="h-6 w-6 object-contain" onError={(e) => { (e.target as HTMLImageElement).src = '/icons/apps/generic.svg'; }} />
        <h4 className="font-bold text-[18px]">Content Types</h4>
      </div>
      
      {/* (a) & (b) Trend Charts & Summary Stats */}
      <div className="mb-10">
        {showSummaryCards && (
          <div className="flex gap-8 mb-6 flex-wrap">
            {(!hasContentTypesSelected || selectedKeys.includes('google_docs')) && (
              <div>
                <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Google Docs</div>
                <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalGoogleDocs)}</div>
              </div>
            )}
            {(!hasContentTypesSelected || selectedKeys.includes('google_sheets')) && (
              <div>
                <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Google Sheets</div>
                <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalGoogleSheets)}</div>
              </div>
            )}
            {(!hasContentTypesSelected || selectedKeys.includes('google_slides')) && (
              <div>
                <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Google Slides</div>
                <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalGoogleSlides)}</div>
              </div>
            )}
            {(!hasContentTypesSelected || selectedKeys.includes('google_forms')) && (
              <div>
                <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Google Forms</div>
                <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalGoogleForms)}</div>
              </div>
            )}
          </div>
        )}

        <div className={useSingleColumn ? "grid grid-cols-1 gap-8" : "grid grid-cols-1 lg:grid-cols-2 gap-8"}>
          {showDocChart && (
            <div>
              <h5 className="font-bold text-[14px] text-[#202124] mb-3">Documents & Media</h5>
              <MultiTrendChartSVG 
                series={docSeries}
                labels={labels} 
                leftAxisLabel="Activity Count"
              />
            </div>
          )}
          {showOtherChart && (
            <div>
              <h5 className="font-bold text-[14px] text-[#202124] mb-3">Files & Other</h5>
              <MultiTrendChartSVG 
                series={otherSeries}
                labels={labels} 
                leftAxisLabel="Activity Count"
              />
            </div>
          )}
        </div>
      </div>

      {/* (c) & (d) District & School Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By District</h5>
              <InfoTooltip text="Drive activity by district based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span className="text-[12px] text-[#5F6368] font-medium">Content Type:</span>
            <select 
              value={currentSortKey} 
              onChange={(e) => setSortKey(e.target.value)}
              className="text-[12px] bg-white border border-[#DADCE0] rounded-[8px] px-3 py-1.5 font-semibold text-[#202124] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
            >
              {selectableContentTypes.map(opt => (
                <option key={opt.key} value={opt.key}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${rankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getDistrictRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className="h-full bg-[#673AB7]" style={{ width: `${Math.max((row[currentSortKey] / maxValueDistrict) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[currentSortKey])}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By School</h5>
              <InfoTooltip text="Drive activity by school based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span className="text-[12px] text-[#5F6368] font-medium">Content Type:</span>
            <select 
              value={currentSortKey} 
              onChange={(e) => setSortKey(e.target.value)}
              className="text-[12px] bg-white border border-[#DADCE0] rounded-[8px] px-3 py-1.5 font-semibold text-[#202124] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
            >
              {selectableContentTypes.map(opt => (
                <option key={opt.key} value={opt.key}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setSchoolRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${schoolRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getSchoolRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className="h-full bg-[#673AB7]" style={{ width: `${Math.max((row[currentSortKey] / maxValueSchool) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[currentSortKey])}</div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#9AA0A6] mt-3">
            {schoolRankFilter === 'all' 
              ? `Showing all ${data.bySchool.length} schools by volume.` 
              : `Showing ${schoolRankFilter.replace('top', 'top ').replace('bottom', 'bottom ')} of ${data.bySchool.length} schools by volume.`}
          </p>
        </div>
      </div>

      {/* (e) Role Breakdown */}
      <div className="mb-6">
        <div className="flex items-center gap-1 mb-4">
          <h5 className="font-bold text-[15px] text-[#202124]">By Role</h5>
          <InfoTooltip text="Drive activity by account role." />
        </div>
        <div className="flex gap-4 mb-4 flex-wrap sm:flex-nowrap">
          {[
            { label: 'Faculty', data: faculty },
            { label: 'Student', data: student },
            { label: 'Unmatched', data: unmatched }
          ].map(role => {
            return (
              <div key={role.label} className="bg-[#F8F9FA] border border-[#E8EAED] rounded-[12px] p-4 flex-1 min-w-[200px]">
                <div className="text-[13px] font-semibold text-[#202124] mb-1">{role.label}</div>
                <div className="text-[20px] font-bold text-[#673AB7] mb-1">{formatNum(role.data.sum)}</div>
                <div className="text-[11px] text-[#5F6368] leading-relaxed">
                  <strong>Top Categories:</strong> {role.data.top3Str}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Factual Note */}
      <div className="mt-4 p-4 bg-[#F8F9FA] border border-[#E8EAED] rounded-xl text-[12px] text-[#5F6368] leading-relaxed">
        <strong>Note:</strong> This breaks down Drive file activity by content type — Google Docs, Sheets, Slides, Forms are Google's native formats; PDFs, Images, MS Office files, and Videos are uploaded/stored files. 'Other' includes uncommon or unidentified file types.
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Calendar Detail Section
// -----------------------------------------------------------------------------

function CalendarDetailSection({ startStr, endStr, districts }: { startStr: string, endStr: string, districts: string[] }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<string>('calendars_created');
  const [districtRankFilter, setDistrictRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');
  const [schoolRankFilter, setSchoolRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');

  useEffect(() => {
    async function fetchCalendar() {
      if (!startStr) return;
      const effectiveStart = startStr === '1970-01-01' ? '2023-01-01' : startStr;
      setLoading(true);
      try {
        const distQuery = districts.length > 0 ? '&' + districts.map(d => `district=${encodeURIComponent(d)}`).join('&') : '';
        const res = await fetch(`/api/pecta-calendar-detail?start_date=${effectiveStart}&end_date=${endStr}${distQuery}`);
        const json = await res.json();
        setData(json);
      } catch (e) {
        console.error('Failed to load Calendar data', e);
      } finally {
        setLoading(false);
      }
    }
    fetchCalendar();
  }, [startStr, endStr, districts]);

  if (loading) {
    return <div className="p-10 flex justify-center"><svg className="animate-spin h-8 w-8 text-[#1A73E8]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg></div>;
  }
  if (!data) return null;

  const labels = data.dailyTrend.map((d: any) => d.event_date);
  
  const createdData = data.dailyTrend.map((d: any) => Number(d.calendars_created) || 0);
  const sharesData = data.dailyTrend.map((d: any) => Number(d.calendar_shares) || 0);
  const timezoneData = data.dailyTrend.map((d: any) => Number(d.timezone_changes) || 0);
  const renamedData = data.dailyTrend.map((d: any) => Number(d.renamed) || 0);
  const deletedData = data.dailyTrend.map((d: any) => Number(d.deleted) || 0);
  const otherData = data.dailyTrend.map((d: any) => Number(d.other) || 0);

  const totalCreated = createdData.reduce((a: number, b: number) => a + b, 0);
  const totalShares = sharesData.reduce((a: number, b: number) => a + b, 0);
  const totalDeleted = deletedData.reduce((a: number, b: number) => a + b, 0);

  const formatNum = (num: number) => num.toLocaleString();

  const getDistrictRows = () => {
    let rows = data.byDistrict
      .map((d: any) => ({
        name: d.district,
        calendars_created: Number(d.calendars_created) || 0,
        calendar_shares: Number(d.calendar_shares) || 0,
        timezone_changes: Number(d.timezone_changes) || 0,
        renamed: Number(d.renamed) || 0,
        deleted: Number(d.deleted) || 0,
        other: Number(d.other) || 0
      }))
      .sort((a: any, b: any) => b[sortKey] - a[sortKey]);
      
    if (districtRankFilter === 'top5') return rows.slice(0, 5);
    if (districtRankFilter === 'top10') return rows.slice(0, 10);
    if (districtRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (districtRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const getSchoolRows = () => {
    let rows = data.bySchool
      .map((d: any) => ({
        name: d.school_name,
        calendars_created: Number(d.calendars_created) || 0,
        calendar_shares: Number(d.calendar_shares) || 0,
        timezone_changes: Number(d.timezone_changes) || 0,
        renamed: Number(d.renamed) || 0,
        deleted: Number(d.deleted) || 0,
        other: Number(d.other) || 0
      }))
      .sort((a: any, b: any) => b[sortKey] - a[sortKey]);
      
    if (schoolRankFilter === 'top5') return rows.slice(0, 5);
    if (schoolRankFilter === 'top10') return rows.slice(0, 10);
    if (schoolRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (schoolRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const roleData = data.byRole.reduce((acc: any, curr: any) => {
    acc[curr.role || 'Unknown'] = {
      calendars_created: Number(curr.calendars_created) || 0,
      calendar_shares: Number(curr.calendar_shares) || 0,
      timezone_changes: Number(curr.timezone_changes) || 0,
      renamed: Number(curr.renamed) || 0,
      deleted: Number(curr.deleted) || 0,
      other: Number(curr.other) || 0,
    };
    return acc;
  }, {});

  const faculty = roleData['Faculty'] || { calendars_created: 0, calendar_shares: 0, timezone_changes: 0, renamed: 0, deleted: 0, other: 0 };
  const student = roleData['Student'] || { calendars_created: 0, calendar_shares: 0, timezone_changes: 0, renamed: 0, deleted: 0, other: 0 };
  const unknown = roleData['Unknown'] || { calendars_created: 0, calendar_shares: 0, timezone_changes: 0, renamed: 0, deleted: 0, other: 0 };

  const maxValueDistrict = Math.max(...getDistrictRows().map((d: any) => d[sortKey]), 1);
  const maxValueSchool = Math.max(...getSchoolRows().map((d: any) => d[sortKey]), 1);

  const filterOptions = [
    { key: 'calendars_created', label: 'Calendars Created' },
    { key: 'calendar_shares', label: 'Calendar Shares' },
    { key: 'timezone_changes', label: 'Timezone Changes' },
    { key: 'renamed', label: 'Renamed' },
    { key: 'deleted', label: 'Deleted' },
    { key: 'other', label: 'Other' }
  ];

  return (
    <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6 mb-6">
      <div className="flex items-center gap-2 border-b border-t-4 border-[#E8EAED] border-t-[#FBBC04] pt-4 pb-4 -mt-6 -mx-6 px-6 mb-6 rounded-t-[20px]">
        <img src="/icons/apps/calendar.svg" alt="Calendar" className="h-6 w-6 object-contain" onError={(e) => { (e.target as HTMLImageElement).src = '/icons/apps/generic.svg'; }} />
        <h4 className="font-bold text-[18px]">Calendar</h4>
      </div>
      
      {/* (a) & (b) Trend Chart & Summary Stats */}
      <div className="mb-10">
        <div className="flex gap-8 mb-6 flex-wrap">
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Calendars Created</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalCreated)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Calendar Shares</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalShares)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Deleted</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalDeleted)}</div>
          </div>
        </div>
        
        <MultiTrendChartSVG 
          series={[
            { label: 'Calendars Created', color: '#FBBC04', data: createdData },
            { label: 'Calendar Shares', color: '#4285F4', data: sharesData },
            { label: 'Timezone Changes', color: '#9AA0A6', data: timezoneData },
            { label: 'Renamed', color: '#34A853', data: renamedData },
            { label: 'Deleted', color: '#EA4335', data: deletedData },
            { label: 'Other', color: '#A142F4', data: otherData }
          ]}
          labels={labels} 
          leftAxisLabel="Calendar Activity"
        />
        <p className="text-[12px] text-[#5F6368] mt-3">
          Note: Calendar sharing on Network A is entirely internal — sampled grantee accounts are all @school-network.example. Google Calendar activity tracked here covers calendar management (creation, sharing, settings), not individual meeting or event scheduling, which isn't captured in this data source.
        </p>
      </div>

      {/* (c) & (d) District & School Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By District</h5>
              <InfoTooltip text="Calendar activity by district based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mr-4 overflow-x-auto no-scrollbar">
              {filterOptions.map(opt => (
                <button key={opt.key} onClick={() => setSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${sortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setDistrictRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${districtRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getDistrictRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className="h-full bg-[#FBBC04]" style={{ width: `${Math.max((row[sortKey] / maxValueDistrict) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[sortKey])}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By School</h5>
              <InfoTooltip text="Calendar activity by school based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mr-4 overflow-x-auto no-scrollbar">
              {filterOptions.map(opt => (
                <button key={opt.key} onClick={() => setSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${sortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setSchoolRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${schoolRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getSchoolRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className="h-full bg-[#FBBC04]" style={{ width: `${Math.max((row[sortKey] / maxValueSchool) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[sortKey])}</div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#9AA0A6] mt-3">
            {schoolRankFilter === 'all' 
              ? `Showing all ${data.bySchool.length} schools by volume.` 
              : `Showing ${schoolRankFilter.replace('top', 'top ').replace('bottom', 'bottom ')} of ${data.bySchool.length} schools by volume.`}
          </p>
        </div>
      </div>

      {/* (e) Role Breakdown */}
      <div>
        <div className="flex items-center gap-1 mb-4">
          <h5 className="font-bold text-[15px] text-[#202124]">By Role</h5>
          <InfoTooltip text="Calendar activity by account role." />
        </div>
        <div className="flex gap-4 mb-4">
          {[
            { label: 'Faculty', data: faculty },
            { label: 'Student', data: student },
            { label: 'Unknown', data: unknown }
          ].map(role => {
            const total = role.data.calendars_created + role.data.calendar_shares + role.data.timezone_changes + role.data.renamed + role.data.deleted + role.data.other;
            return (
              <div key={role.label} className="bg-[#F8F9FA] border border-[#E8EAED] rounded-[12px] p-4 flex-1">
                <div className="text-[13px] font-semibold text-[#202124] mb-1">{role.label}</div>
                <div className="text-[20px] font-bold text-[#FBBC04] mb-1">{formatNum(total)}</div>
                <div className="text-[11px] text-[#5F6368]">
                  {formatNum(role.data.calendars_created)} Created &middot; {formatNum(role.data.calendar_shares)} Shares &middot; {formatNum(role.data.renamed)} Renamed &middot; {formatNum(role.data.deleted)} Deleted
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Schools Tab
// -----------------------------------------------------------------------------

type SchoolSortKey = 'name' | 'district' | 'licensed' | 'students' | 'faculty' | 'loggedIn' | 'rate';

function SchoolsTab({ schools, districts }: { schools: any[], districts: string[] }) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SchoolSortKey>('licensed');
  const [sortDesc, setSortDesc] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 25;

  useEffect(() => { setPage(0); setExpanded(null); }, [search, sortKey, sortDesc, districts]);

  const rows = useMemo(() => schools
    .filter((s: any) => districts.length === 0 || districts.includes(s.district))
    .map((s: any) => {
      const [emis, ...rest] = String(s.school_name || '').split('-');
      const licensed = Number(s.total_licensed) || 0;
      const loggedIn = Number(s.ever_logged_in) || 0;
      const students = Number(s.num_students) || 0;
      const faculty = Number(s.num_faculty) || 0;
      const studentsLoggedIn = Number(s.students_logged_in) || 0;
      const facultyLoggedIn = Number(s.faculty_logged_in) || 0;
      return {
        key: s.school_name,
        emis: rest.length ? emis : '',
        name: SCHOOL_DISPLAY_NAMES[emis] || (rest.length ? rest.join('-') : s.school_name),
        rosterName: s.school_name,
        district: s.district,
        licensed, loggedIn, students, faculty, studentsLoggedIn, facultyLoggedIn,
        rate: licensed > 0 ? (loggedIn / licensed) * 100 : 0,
        studentRate: students > 0 ? (studentsLoggedIn / students) * 100 : 0,
        facultyRate: faculty > 0 ? (facultyLoggedIn / faculty) * 100 : 0,
      };
    }), [schools, districts]);

  const totals = rows.reduce((acc, r) => ({
    licensed: acc.licensed + r.licensed,
    loggedIn: acc.loggedIn + r.loggedIn,
    students: acc.students + r.students,
    faculty: acc.faculty + r.faculty,
  }), { licensed: 0, loggedIn: 0, students: 0, faculty: 0 });
  const totalRate = totals.licensed > 0 ? (totals.loggedIn / totals.licensed) * 100 : 0;

  const q = search.trim().toLowerCase();
  const visible = rows
    .filter(r => !q || r.name.toLowerCase().includes(q) || r.rosterName.toLowerCase().includes(q) || r.emis.includes(q) || String(r.district).toLowerCase().includes(q))
    .sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      const cmp = typeof av === 'string' ? av.localeCompare(String(bv)) : (av as number) - (bv as number);
      return sortDesc ? -cmp : cmp;
    });

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageRows = visible.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  const fmt = (n: number) => n.toLocaleString();
  const rateColor = (r: number) => r >= 50 ? '#34A853' : r >= 20 ? '#F29900' : '#EA4335';

  const onSort = (k: SchoolSortKey) => {
    if (k === sortKey) setSortDesc(!sortDesc);
    else { setSortKey(k); setSortDesc(k !== 'name' && k !== 'district'); }
  };
  const SortHeader = ({ k, label, align = 'right' }: { k: SchoolSortKey, label: string, align?: 'left' | 'right' }) => (
    <th className={`px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-[#5F6368] cursor-pointer select-none whitespace-nowrap hover:text-[#202124] ${align === 'right' ? 'text-right' : 'text-left'}`}
        onClick={() => onSort(k)}>
      {label}{sortKey === k ? (sortDesc ? ' ↓' : ' ↑') : ''}
    </th>
  );

  const kpis = [
    { label: 'Schools', value: fmt(rows.length), color: '#4285F4' },
    { label: 'Licensed Accounts', value: fmt(totals.licensed), color: '#4285F4' },
    { label: 'Students', value: fmt(totals.students), color: '#34A853' },
    { label: 'Faculty', value: fmt(totals.faculty), color: '#34A853' },
    { label: 'Ever Logged In', value: fmt(totals.loggedIn), color: '#F29900' },
    { label: 'Login Rate', value: `${totalRate.toFixed(1)}%`, color: rateColor(totalRate) },
  ];

  return (
    <div>
      <h2 className="font-[family-name:var(--font-display)] font-bold text-[24px] text-[#202124] mb-2">Schools</h2>
      <p className="text-[13px] text-[#5F6368] mb-6">
        Every school on the Network A roster with its latest account and login figures. Click a school to see the student and faculty breakdown.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        {kpis.map(k => (
          <div key={k.label} className="bg-white rounded-[16px] shadow-sm border border-[#E8EAED] p-4">
            <div className="text-[11px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1">{k.label}</div>
            <div className="text-[24px] font-[family-name:var(--font-display)] font-bold" style={{ color: k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] overflow-hidden">
        <div className="p-4 border-b border-[#E8EAED] flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-[340px]">
            <Search className="w-4 h-4 text-[#9AA0A6] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search school, EMIS code or district"
              className="w-full pl-9 pr-3 py-2 text-[13px] rounded-lg border border-[#E8EAED] focus:outline-none focus:border-[#4285F4]"
            />
          </div>
          <div className="text-[12px] text-[#5F6368]">
            {visible.length === 0
              ? 'No schools'
              : `Showing ${currentPage * PAGE_SIZE + 1} to ${currentPage * PAGE_SIZE + pageRows.length} of ${visible.length}`}
            {visible.length !== rows.length ? ` (filtered from ${rows.length})` : ' schools'}{districts.length > 0 ? ` in ${districts.length} selected district${districts.length > 1 ? 's' : ''}` : ''}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="bg-[#F8F9FA] border-b border-[#E8EAED]">
              <tr>
                <SortHeader k="name" label="School" align="left" />
                <SortHeader k="district" label="District" align="left" />
                <SortHeader k="licensed" label="Licensed" />
                <SortHeader k="students" label="Students" />
                <SortHeader k="faculty" label="Faculty" />
                <SortHeader k="loggedIn" label="Ever Logged In" />
                <SortHeader k="rate" label="Login Rate" />
              </tr>
            </thead>
            <tbody>
              {pageRows.map(r => (
                <Fragment key={r.key}>
                  <tr
                      onClick={() => setExpanded(expanded === r.key ? null : r.key)}
                      title={expanded === r.key ? 'Click to hide the breakdown' : 'Click to see the student and faculty breakdown'}
                      className={`group border-b border-[#F1F3F4] cursor-pointer hover:bg-[#F8F9FA] ${expanded === r.key ? 'bg-[#F8F9FA]' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${expanded === r.key ? 'bg-[#1A73E8] text-white' : 'bg-[#E8F0FE] text-[#1A73E8] group-hover:bg-[#D2E3FC]'}`}>
                          <ChevronRight className={`w-4 h-4 transition-transform duration-200 ${expanded === r.key ? 'rotate-90' : ''}`} strokeWidth={2.5} />
                        </span>
                        <div>
                          <div className="font-medium text-[#202124]">{r.name}</div>
                          {r.emis && <div className="text-[11px] text-[#9AA0A6] font-[family-name:var(--font-mono)]">EMIS {r.emis}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#5F6368]">{r.district}</td>
                    <td className="px-4 py-3 text-right font-[family-name:var(--font-mono)]">{fmt(r.licensed)}</td>
                    <td className="px-4 py-3 text-right font-[family-name:var(--font-mono)]">{fmt(r.students)}</td>
                    <td className="px-4 py-3 text-right font-[family-name:var(--font-mono)]">{fmt(r.faculty)}</td>
                    <td className="px-4 py-3 text-right font-[family-name:var(--font-mono)]">{fmt(r.loggedIn)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-block px-2 py-0.5 rounded text-[12px] font-semibold"
                            style={{ color: rateColor(r.rate), backgroundColor: `${rateColor(r.rate)}1A` }}>
                        {r.rate.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                  {expanded === r.key && (
                    <tr className="border-b border-[#E8EAED] bg-[#F8F9FA]">
                      <td colSpan={7} className="px-4 pb-5 pt-1">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {[
                            { label: 'Students', total: r.students, logged: r.studentsLoggedIn, rate: r.studentRate },
                            { label: 'Faculty', total: r.faculty, logged: r.facultyLoggedIn, rate: r.facultyRate },
                          ].map(g => (
                            <div key={g.label} className="bg-white rounded-[12px] border border-[#E8EAED] p-4">
                              <div className="flex items-baseline justify-between mb-2">
                                <span className="text-[13px] font-semibold text-[#202124]">{g.label}</span>
                                <span className="text-[12px] font-semibold" style={{ color: rateColor(g.rate) }}>{g.rate.toFixed(1)}% logged in</span>
                              </div>
                              <div className="h-2.5 bg-[#F1F3F4] rounded-full overflow-hidden mb-2">
                                <div className="h-full rounded-full" style={{ width: `${Math.min(g.rate, 100)}%`, backgroundColor: rateColor(g.rate) }} />
                              </div>
                              <div className="text-[12px] text-[#5F6368]">
                                {fmt(g.logged)} of {fmt(g.total)} have logged in &middot; {fmt(g.total - g.logged)} never logged in
                              </div>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
              {visible.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-[#9AA0A6]">No schools match your search.</td></tr>
              )}
            </tbody>
            <tfoot className="bg-[#F8F9FA] border-t border-[#E8EAED] font-semibold">
              <tr>
                <td className="px-4 py-3" colSpan={2}>Total ({rows.length} schools)</td>
                <td className="px-4 py-3 text-right font-[family-name:var(--font-mono)]">{fmt(totals.licensed)}</td>
                <td className="px-4 py-3 text-right font-[family-name:var(--font-mono)]">{fmt(totals.students)}</td>
                <td className="px-4 py-3 text-right font-[family-name:var(--font-mono)]">{fmt(totals.faculty)}</td>
                <td className="px-4 py-3 text-right font-[family-name:var(--font-mono)]">{fmt(totals.loggedIn)}</td>
                <td className="px-4 py-3 text-right">{totalRate.toFixed(1)}%</td>
              </tr>
            </tfoot>
          </table>
        </div>
        {pageCount > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-[#E8EAED]">
            <div className="text-[12px] text-[#5F6368]">Page {currentPage + 1} of {pageCount}</div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 0}
                className="text-[12px] font-medium px-3 py-1.5 rounded-md border border-[#E8EAED] text-[#5F6368] hover:bg-[#F8F9FA] disabled:opacity-40 disabled:cursor-not-allowed">
                Previous
              </button>
              {Array.from({ length: pageCount }, (_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i)}
                  className={`text-[12px] font-medium w-8 py-1.5 rounded-md border transition-colors ${i === currentPage ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                  {i + 1}
                </button>
              ))}
              <button
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage >= pageCount - 1}
                className="text-[12px] font-medium px-3 py-1.5 rounded-md border border-[#E8EAED] text-[#5F6368] hover:bg-[#F8F9FA] disabled:opacity-40 disabled:cursor-not-allowed">
                Next
              </button>
            </div>
          </div>
        )}
        <p className="text-[11px] text-[#9AA0A6] px-4 py-3 border-t border-[#E8EAED]">
          Figures are the latest roster snapshot and are not affected by the date filter. Accounts that are not on the school roster are not included here.
        </p>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Google Forms Detail Section
// -----------------------------------------------------------------------------

function FormsDetailSection({ startStr, endStr, districts }: { startStr: string, endStr: string, districts: string[] }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<string>('forms_created');
  const [districtRankFilter, setDistrictRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');
  const [schoolRankFilter, setSchoolRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');

  useEffect(() => {
    async function fetchForms() {
      if (!startStr) return;
      const effectiveStart = startStr === '1970-01-01' ? '2023-01-01' : startStr;
      setLoading(true);
      try {
        const distQuery = districts.length > 0 ? '&' + districts.map(d => `district=${encodeURIComponent(d)}`).join('&') : '';
        const res = await fetch(`/api/pecta-forms-detail?start_date=${effectiveStart}&end_date=${endStr}${distQuery}`);
        const json = await res.json();
        setData(json);
      } catch (e) {
        console.error('Failed to load Forms data', e);
      } finally {
        setLoading(false);
      }
    }
    fetchForms();
  }, [startStr, endStr, districts]);

  if (loading) {
    return <div className="p-10 flex justify-center"><svg className="animate-spin h-8 w-8 text-[#1A73E8]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg></div>;
  }
  if (!data || !data.dailyTrend) return null;

  const labels = data.dailyTrend.map((d: any) => d.event_date);
  
  const createdData = data.dailyTrend.map((d: any) => Number(d.forms_created) || 0);
  const editsData = data.dailyTrend.map((d: any) => Number(d.edits) || 0);
  const publishedData = data.dailyTrend.map((d: any) => Number(d.published) || 0);
  const viewsData = data.dailyTrend.map((d: any) => Number(d.views) || 0);
  const sharingData = data.dailyTrend.map((d: any) => Number(d.sharing) || 0);
  const deletedData = data.dailyTrend.map((d: any) => Number(d.deleted) || 0);

  const totalCreated = createdData.reduce((a: number, b: number) => a + b, 0);
  const totalEdits = editsData.reduce((a: number, b: number) => a + b, 0);
  const totalPublished = publishedData.reduce((a: number, b: number) => a + b, 0);

  const formatNum = (num: number) => num.toLocaleString();

  const getDistrictRows = () => {
    let rows = data.byDistrict
      .map((d: any) => ({
        name: d.district,
        forms_created: Number(d.forms_created) || 0,
        edits: Number(d.edits) || 0,
        published: Number(d.published) || 0,
        views: Number(d.views) || 0,
        sharing: Number(d.sharing) || 0,
        deleted: Number(d.deleted) || 0
      }))
      .sort((a: any, b: any) => b[sortKey] - a[sortKey]);
      
    if (districtRankFilter === 'top5') return rows.slice(0, 5);
    if (districtRankFilter === 'top10') return rows.slice(0, 10);
    if (districtRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (districtRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const getSchoolRows = () => {
    let rows = data.bySchool
      .map((d: any) => ({
        name: d.school_name,
        forms_created: Number(d.forms_created) || 0,
        edits: Number(d.edits) || 0,
        published: Number(d.published) || 0,
        views: Number(d.views) || 0,
        sharing: Number(d.sharing) || 0,
        deleted: Number(d.deleted) || 0
      }))
      .sort((a: any, b: any) => b[sortKey] - a[sortKey]);
      
    if (schoolRankFilter === 'top5') return rows.slice(0, 5);
    if (schoolRankFilter === 'top10') return rows.slice(0, 10);
    if (schoolRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (schoolRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const roleData = data.byRole.reduce((acc: any, curr: any) => {
    acc[curr.role || 'Unknown'] = {
      forms_created: Number(curr.forms_created) || 0,
      edits: Number(curr.edits) || 0,
      published: Number(curr.published) || 0,
      views: Number(curr.views) || 0,
      sharing: Number(curr.sharing) || 0,
      deleted: Number(curr.deleted) || 0,
    };
    return acc;
  }, {});

  const faculty = roleData['Faculty'] || { forms_created: 0, edits: 0, published: 0, views: 0, sharing: 0, deleted: 0 };
  const student = roleData['Student'] || { forms_created: 0, edits: 0, published: 0, views: 0, sharing: 0, deleted: 0 };
  const unknown = roleData['Unknown'] || { forms_created: 0, edits: 0, published: 0, views: 0, sharing: 0, deleted: 0 };

  const maxValueDistrict = Math.max(...getDistrictRows().map((d: any) => d[sortKey]), 1);
  const maxValueSchool = Math.max(...getSchoolRows().map((d: any) => d[sortKey]), 1);

  const filterOptions = [
    { key: 'forms_created', label: 'Forms Created' },
    { key: 'edits', label: 'Edits' },
    { key: 'published', label: 'Published' },
    { key: 'views', label: 'Views' },
    { key: 'sharing', label: 'Sharing' },
    { key: 'deleted', label: 'Deleted' }
  ];

  return (
    <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6 mb-6">
      <div className="flex items-center gap-2 border-b border-t-4 border-[#E8EAED] border-t-[#7248B9] pt-4 pb-4 -mt-6 -mx-6 px-6 mb-6 rounded-t-[20px]">
        <img src="/icons/content-types/forms.svg" alt="Google Forms" className="h-6 w-6 object-contain" onError={(e) => { (e.target as HTMLImageElement).src = '/icons/apps/generic.svg'; }} />
        <h4 className="font-bold text-[18px]">Google Forms</h4>
      </div>
      
      {/* (a) & (b) Trend Chart & Summary Stats */}
      <div className="mb-10">
        <div className="flex gap-8 mb-6 flex-wrap">
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Active Users</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(data.activeUsers || 0)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Forms Created</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalCreated)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Edits</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalEdits)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Published</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalPublished)}</div>
          </div>
        </div>
        
        <MultiTrendChartSVG 
          series={[
            { label: 'Forms Created', color: '#7248B9', data: createdData },
            { label: 'Edits', color: '#4285F4', data: editsData },
            { label: 'Published', color: '#34A853', data: publishedData },
            { label: 'Views', color: '#FBBC04', data: viewsData },
            { label: 'Sharing', color: '#9AA0A6', data: sharingData },
            { label: 'Deleted', color: '#EA4335', data: deletedData }
          ]}
          labels={labels} 
          leftAxisLabel="Forms Activity"
        />
        <p className="text-[12px] text-[#5F6368] mt-3">
          Note: Google Forms activity is captured from Drive audit events on form files — creating, editing, publishing, viewing and sharing forms. Form responses and submissions are not included in the Workspace audit export, so this reflects form authoring rather than how many people filled forms in.
        </p>
      </div>

      {/* (c) & (d) District & School Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By District</h5>
              <InfoTooltip text="Google Forms activity by district based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mr-4 overflow-x-auto no-scrollbar">
              {filterOptions.map(opt => (
                <button key={opt.key} onClick={() => setSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${sortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setDistrictRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${districtRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getDistrictRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className="h-full bg-[#7248B9]" style={{ width: `${Math.max((row[sortKey] / maxValueDistrict) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[sortKey])}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By School</h5>
              <InfoTooltip text="Google Forms activity by school based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mr-4 overflow-x-auto no-scrollbar">
              {filterOptions.map(opt => (
                <button key={opt.key} onClick={() => setSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${sortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setSchoolRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${schoolRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getSchoolRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className="h-full bg-[#7248B9]" style={{ width: `${Math.max((row[sortKey] / maxValueSchool) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[sortKey])}</div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#9AA0A6] mt-3">
            {schoolRankFilter === 'all' 
              ? `Showing all ${data.bySchool.length} schools by volume.` 
              : `Showing ${schoolRankFilter.replace('top', 'top ').replace('bottom', 'bottom ')} of ${data.bySchool.length} schools by volume.`}
          </p>
        </div>
      </div>

      {/* (e) Role Breakdown */}
      <div>
        <div className="flex items-center gap-1 mb-4">
          <h5 className="font-bold text-[15px] text-[#202124]">By Role</h5>
          <InfoTooltip text="Google Forms activity by account role." />
        </div>
        <div className="flex gap-4 mb-4">
          {[
            { label: 'Faculty', data: faculty },
            { label: 'Student', data: student },
            { label: 'Unknown', data: unknown }
          ].map(role => {
            const total = role.data.forms_created + role.data.edits + role.data.published + role.data.views + role.data.sharing + role.data.deleted;
            return (
              <div key={role.label} className="bg-[#F8F9FA] border border-[#E8EAED] rounded-[12px] p-4 flex-1">
                <div className="text-[13px] font-semibold text-[#202124] mb-1">{role.label}</div>
                <div className="text-[20px] font-bold text-[#7248B9] mb-1">{formatNum(total)}</div>
                <div className="text-[11px] text-[#5F6368]">
                  {formatNum(role.data.forms_created)} Created &middot; {formatNum(role.data.edits)} Edits &middot; {formatNum(role.data.published)} Published &middot; {formatNum(role.data.sharing)} Sharing
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Gemini Detail Section
// -----------------------------------------------------------------------------

function GeminiDetailSection({ startStr, endStr, districts }: { startStr: string, endStr: string, districts: string[] }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<string>('gemini_chat');
  const [districtRankFilter, setDistrictRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');
  const [schoolRankFilter, setSchoolRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');

  useEffect(() => {
    async function fetchGemini() {
      if (!startStr) return;
      const effectiveStart = startStr === '1970-01-01' ? '2023-01-01' : startStr;
      setLoading(true);
      try {
        const distQuery = districts.length > 0 ? '&' + districts.map(d => `district=${encodeURIComponent(d)}`).join('&') : '';
        const res = await fetch(`/api/pecta-gemini-detail?start_date=${effectiveStart}&end_date=${endStr}${distQuery}`);
        const json = await res.json();
        setData(json);
      } catch (e) {
        console.error('Failed to load Gemini data', e);
      } finally {
        setLoading(false);
      }
    }
    fetchGemini();
  }, [startStr, endStr, districts]);

  if (loading) {
    return <div className="p-10 flex justify-center"><svg className="animate-spin h-8 w-8 text-[#1A73E8]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg></div>;
  }
  if (!data) return null;

  const labels = data.dailyTrend.map((d: any) => d.event_date);
  
  const chatData = data.dailyTrend.map((d: any) => Number(d.gemini_chat) || 0);
  const docsData = data.dailyTrend.map((d: any) => Number(d.docs) || 0);
  const slidesData = data.dailyTrend.map((d: any) => Number(d.slides) || 0);
  const formsData = data.dailyTrend.map((d: any) => Number(d.forms) || 0);
  const classroomData = data.dailyTrend.map((d: any) => Number(d.classroom) || 0);
  const vidsData = data.dailyTrend.map((d: any) => Number(d.vids) || 0);
  const gmailData = data.dailyTrend.map((d: any) => Number(d.gmail) || 0);
  const workflowsData = data.dailyTrend.map((d: any) => Number(d.workflows) || 0);

  const totalChat = chatData.reduce((a: number, b: number) => a + b, 0);
  const totalDocs = docsData.reduce((a: number, b: number) => a + b, 0);
  const totalSlides = slidesData.reduce((a: number, b: number) => a + b, 0);

  const formatNum = (num: number) => num.toLocaleString();

  const getDistrictRows = () => {
    let rows = data.byDistrict
      .map((d: any) => ({
        name: d.district,
        gemini_chat: Number(d.gemini_chat) || 0,
        docs: Number(d.docs) || 0,
        slides: Number(d.slides) || 0,
        forms: Number(d.forms) || 0,
        classroom: Number(d.classroom) || 0,
        vids: Number(d.vids) || 0,
        gmail: Number(d.gmail) || 0,
        workflows: Number(d.workflows) || 0
      }))
      .sort((a: any, b: any) => b[sortKey] - a[sortKey]);
      
    if (districtRankFilter === 'top5') return rows.slice(0, 5);
    if (districtRankFilter === 'top10') return rows.slice(0, 10);
    if (districtRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (districtRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const getSchoolRows = () => {
    let rows = data.bySchool
      .map((d: any) => ({
        name: d.school_name,
        gemini_chat: Number(d.gemini_chat) || 0,
        docs: Number(d.docs) || 0,
        slides: Number(d.slides) || 0,
        forms: Number(d.forms) || 0,
        classroom: Number(d.classroom) || 0,
        vids: Number(d.vids) || 0,
        gmail: Number(d.gmail) || 0,
        workflows: Number(d.workflows) || 0
      }))
      .sort((a: any, b: any) => b[sortKey] - a[sortKey]);
      
    if (schoolRankFilter === 'top5') return rows.slice(0, 5);
    if (schoolRankFilter === 'top10') return rows.slice(0, 10);
    if (schoolRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (schoolRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const roleData = data.byRole.reduce((acc: any, curr: any) => {
    acc[curr.role || 'Unknown'] = {
      gemini_chat: Number(curr.gemini_chat) || 0,
      docs: Number(curr.docs) || 0,
      slides: Number(curr.slides) || 0,
      forms: Number(curr.forms) || 0,
      classroom: Number(curr.classroom) || 0,
      vids: Number(curr.vids) || 0,
      gmail: Number(curr.gmail) || 0,
      workflows: Number(curr.workflows) || 0,
    };
    return acc;
  }, {});

  const faculty = roleData['Faculty'] || { gemini_chat: 0, docs: 0, slides: 0, forms: 0, classroom: 0, vids: 0, gmail: 0, workflows: 0 };
  const student = roleData['Student'] || { gemini_chat: 0, docs: 0, slides: 0, forms: 0, classroom: 0, vids: 0, gmail: 0, workflows: 0 };
  const unknown = roleData['Unknown'] || { gemini_chat: 0, docs: 0, slides: 0, forms: 0, classroom: 0, vids: 0, gmail: 0, workflows: 0 };

  const maxValueDistrict = Math.max(...getDistrictRows().map((d: any) => d[sortKey]), 1);
  const maxValueSchool = Math.max(...getSchoolRows().map((d: any) => d[sortKey]), 1);

  const filterOptions = [
    { key: 'gemini_chat', label: 'Gemini Chat' },
    { key: 'docs', label: 'Docs' },
    { key: 'slides', label: 'Slides' },
    { key: 'forms', label: 'Forms' },
    { key: 'classroom', label: 'Classroom' },
    { key: 'vids', label: 'Vids' },
    { key: 'gmail', label: 'Gmail' },
    { key: 'workflows', label: 'Workflows' }
  ];

  function getTop3Stats(rData: any) {
    const stats = [
      { label: 'Chat', val: rData.gemini_chat },
      { label: 'Docs', val: rData.docs },
      { label: 'Slides', val: rData.slides },
      { label: 'Forms', val: rData.forms },
      { label: 'Classroom', val: rData.classroom },
      { label: 'Vids', val: rData.vids },
      { label: 'Gmail', val: rData.gmail },
      { label: 'Workflows', val: rData.workflows }
    ];
    return stats.sort((a, b) => b.val - a.val).slice(0, 3);
  }

  return (
    <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6 mb-6">
      <div className="flex items-center gap-2 border-b border-t-4 border-[#E8EAED] border-t-[#34A853] pt-4 pb-4 -mt-6 -mx-6 px-6 mb-6 rounded-t-[20px]">
        <img src="/icons/apps/gemini.svg" alt="Gemini AI" className="h-6 w-6 object-contain" onError={(e) => { (e.target as HTMLImageElement).src = '/icons/apps/generic.svg'; }} />
        <h4 className="font-bold text-[18px]">Gemini AI</h4>
      </div>
      
      {/* (a) & (b) Trend Chart & Summary Stats */}
      <div className="mb-10">
        <div className="flex gap-8 mb-6 flex-wrap">
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Gemini Chat</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalChat)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Docs</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalDocs)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Slides</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalSlides)}</div>
          </div>
        </div>
        
        <MultiTrendChartSVG 
          series={[
            { label: 'Gemini Chat', color: '#34A853', data: chatData },
            { label: 'Docs', color: '#4285F4', data: docsData },
            { label: 'Slides', color: '#FBBC04', data: slidesData },
            { label: 'Forms', color: '#673AB7', data: formsData },
            { label: 'Classroom', color: '#1A73E8', data: classroomData },
            { label: 'Vids', color: '#EA4335', data: vidsData },
            { label: 'Gmail', color: '#F28B82', data: gmailData },
            { label: 'Workflows', color: '#9AA0A6', data: workflowsData }
          ]}
          labels={labels} 
          leftAxisLabel="Gemini AI Events"
        />
        <p className="text-[12px] text-[#5F6368] mt-3">
          Note: Gemini Chat accounts for the large majority of AI usage — adoption inside individual apps (Docs, Slides, Forms, Classroom) is still early-stage, and Workflows / Vids usage is minimal (single-digit distinct users).
        </p>
      </div>

      {/* (c) & (d) District & School Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By District</h5>
              <InfoTooltip text="Gemini AI activity by district based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mr-4 overflow-x-auto no-scrollbar">
              {filterOptions.map(opt => (
                <button key={opt.key} onClick={() => setSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${sortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setDistrictRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${districtRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getDistrictRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className="h-full bg-[#34A853]" style={{ width: `${Math.max((row[sortKey] / maxValueDistrict) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[sortKey])}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By School</h5>
              <InfoTooltip text="Gemini AI activity by school based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mr-4 overflow-x-auto no-scrollbar">
              {filterOptions.map(opt => (
                <button key={opt.key} onClick={() => setSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${sortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setSchoolRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${schoolRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getSchoolRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className="h-full bg-[#34A853]" style={{ width: `${Math.max((row[sortKey] / maxValueSchool) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[sortKey])}</div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#9AA0A6] mt-3">
            {schoolRankFilter === 'all' 
              ? `Showing all ${data.bySchool.length} schools by volume.` 
              : `Showing ${schoolRankFilter.replace('top', 'top ').replace('bottom', 'bottom ')} of ${data.bySchool.length} schools by volume.`}
          </p>
        </div>
      </div>

      {/* (e) Role Breakdown */}
      <div>
        <div className="flex items-center gap-1 mb-4">
          <h5 className="font-bold text-[15px] text-[#202124]">By Role</h5>
          <InfoTooltip text="Gemini AI activity by account role." />
        </div>
        <div className="flex gap-4 mb-4">
          {[
            { label: 'Faculty', data: faculty },
            { label: 'Student', data: student },
            { label: 'Unknown', data: unknown }
          ].map(role => {
            const total = role.data.gemini_chat + role.data.docs + role.data.slides + role.data.forms + role.data.classroom + role.data.vids + role.data.gmail + role.data.workflows;
            const top3 = getTop3Stats(role.data);
            return (
              <div key={role.label} className="bg-[#F8F9FA] border border-[#E8EAED] rounded-[12px] p-4 flex-1">
                <div className="text-[13px] font-semibold text-[#202124] mb-1">{role.label}</div>
                <div className="text-[20px] font-bold text-[#34A853] mb-1">{formatNum(total)}</div>
                <div className="text-[11px] text-[#5F6368]">
                  {top3.map((s: any) => `${formatNum(s.val)} ${s.label}`).join(' · ')}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Meet Detail Section
// -----------------------------------------------------------------------------

function MeetDetailSection({ startStr, endStr, districts }: { startStr: string, endStr: string, districts: string[] }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<string>('calls_ended');
  const [districtRankFilter, setDistrictRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');
  const [schoolRankFilter, setSchoolRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');

  useEffect(() => {
    async function fetchMeet() {
      if (!startStr) return;
      const effectiveStart = startStr === '1970-01-01' ? '2023-01-01' : startStr;
      setLoading(true);
      try {
        const distQuery = districts.length > 0 ? '&' + districts.map(d => `district=${encodeURIComponent(d)}`).join('&') : '';
        const res = await fetch(`/api/pecta-meet-detail?start_date=${effectiveStart}&end_date=${endStr}${distQuery}`);
        const json = await res.json();
        setData(json);
      } catch (e) {
        console.error('Failed to load Meet data', e);
      } finally {
        setLoading(false);
      }
    }
    fetchMeet();
  }, [startStr, endStr, districts]);

  if (loading) {
    return <div className="p-10 flex justify-center"><svg className="animate-spin h-8 w-8 text-[#1A73E8]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg></div>;
  }
  if (!data) return null;

  const labels = data.dailyTrend.map((d: any) => d.event_date);
  
  const callsData = data.dailyTrend.map((d: any) => Number(d.calls_ended) || 0);
  const chatData = data.dailyTrend.map((d: any) => Number(d.in_meeting_chat) || 0);
  const reactionsData = data.dailyTrend.map((d: any) => Number(d.reactions_hand_raises) || 0);
  const presentationsData = data.dailyTrend.map((d: any) => Number(d.presentations) || 0);
  const captionsData = data.dailyTrend.map((d: any) => Number(d.captions_translation) || 0);
  const invitationsData = data.dailyTrend.map((d: any) => Number(d.invitations_ringing) || 0);
  const recordingData = data.dailyTrend.map((d: any) => Number(d.recording_streaming) || 0);
  const pollsData = data.dailyTrend.map((d: any) => Number(d.polls_qa) || 0);

  const totalCalls = callsData.reduce((a: number, b: number) => a + b, 0);
  const totalChat = chatData.reduce((a: number, b: number) => a + b, 0);
  const totalRecording = recordingData.reduce((a: number, b: number) => a + b, 0);

  const formatNum = (num: number) => num.toLocaleString();

  const getDistrictRows = () => {
    let rows = data.byDistrict
      .map((d: any) => ({
        name: d.district,
        calls_ended: Number(d.calls_ended) || 0,
        in_meeting_chat: Number(d.in_meeting_chat) || 0,
        reactions_hand_raises: Number(d.reactions_hand_raises) || 0,
        presentations: Number(d.presentations) || 0,
        captions_translation: Number(d.captions_translation) || 0,
        invitations_ringing: Number(d.invitations_ringing) || 0,
        recording_streaming: Number(d.recording_streaming) || 0,
        polls_qa: Number(d.polls_qa) || 0
      }))
      .sort((a: any, b: any) => b[sortKey] - a[sortKey]);
      
    if (districtRankFilter === 'top5') return rows.slice(0, 5);
    if (districtRankFilter === 'top10') return rows.slice(0, 10);
    if (districtRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (districtRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const getSchoolRows = () => {
    let rows = data.bySchool
      .map((d: any) => ({
        name: d.school_name,
        calls_ended: Number(d.calls_ended) || 0,
        in_meeting_chat: Number(d.in_meeting_chat) || 0,
        reactions_hand_raises: Number(d.reactions_hand_raises) || 0,
        presentations: Number(d.presentations) || 0,
        captions_translation: Number(d.captions_translation) || 0,
        invitations_ringing: Number(d.invitations_ringing) || 0,
        recording_streaming: Number(d.recording_streaming) || 0,
        polls_qa: Number(d.polls_qa) || 0
      }))
      .sort((a: any, b: any) => b[sortKey] - a[sortKey]);
      
    if (schoolRankFilter === 'top5') return rows.slice(0, 5);
    if (schoolRankFilter === 'top10') return rows.slice(0, 10);
    if (schoolRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (schoolRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  const roleData = data.byRole.reduce((acc: any, curr: any) => {
    acc[curr.role || 'Unknown'] = {
      calls_ended: Number(curr.calls_ended) || 0,
      in_meeting_chat: Number(curr.in_meeting_chat) || 0,
      reactions_hand_raises: Number(curr.reactions_hand_raises) || 0,
      presentations: Number(curr.presentations) || 0,
      captions_translation: Number(curr.captions_translation) || 0,
      invitations_ringing: Number(curr.invitations_ringing) || 0,
      recording_streaming: Number(curr.recording_streaming) || 0,
      polls_qa: Number(curr.polls_qa) || 0,
    };
    return acc;
  }, {});

  const faculty = roleData['Faculty'] || { calls_ended: 0, in_meeting_chat: 0, reactions_hand_raises: 0, presentations: 0, captions_translation: 0, invitations_ringing: 0, recording_streaming: 0, polls_qa: 0 };
  const student = roleData['Student'] || { calls_ended: 0, in_meeting_chat: 0, reactions_hand_raises: 0, presentations: 0, captions_translation: 0, invitations_ringing: 0, recording_streaming: 0, polls_qa: 0 };
  const unknown = roleData['Unknown'] || { calls_ended: 0, in_meeting_chat: 0, reactions_hand_raises: 0, presentations: 0, captions_translation: 0, invitations_ringing: 0, recording_streaming: 0, polls_qa: 0 };

  const maxValueDistrict = Math.max(...getDistrictRows().map((d: any) => d[sortKey]), 1);
  const maxValueSchool = Math.max(...getSchoolRows().map((d: any) => d[sortKey]), 1);

  const filterOptions = [
    { key: 'calls_ended', label: 'Calls Ended' },
    { key: 'in_meeting_chat', label: 'In-Meeting Chat' },
    { key: 'reactions_hand_raises', label: 'Reactions & Hand Raises' },
    { key: 'presentations', label: 'Presentations' },
    { key: 'captions_translation', label: 'Captions & Translation' },
    { key: 'invitations_ringing', label: 'Invitations & Ringing' },
    { key: 'recording_streaming', label: 'Recording & Streaming' },
    { key: 'polls_qa', label: 'Polls & Q&A' }
  ];

  function getTop3Stats(rData: any) {
    const stats = [
      { label: 'Calls', val: rData.calls_ended },
      { label: 'Chat', val: rData.in_meeting_chat },
      { label: 'Reactions', val: rData.reactions_hand_raises },
      { label: 'Presentations', val: rData.presentations },
      { label: 'Captions', val: rData.captions_translation },
      { label: 'Invitations', val: rData.invitations_ringing },
      { label: 'Recording', val: rData.recording_streaming },
      { label: 'Polls', val: rData.polls_qa }
    ];
    return stats.sort((a, b) => b.val - a.val).slice(0, 3);
  }

  return (
    <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6 mb-6">
      <div className="flex items-center gap-2 border-b border-t-4 border-[#E8EAED] border-t-[#EA4335] pt-4 pb-4 -mt-6 -mx-6 px-6 mb-6 rounded-t-[20px]">
        <img src="/icons/apps/meet.svg" alt="Google Meet" className="h-6 w-6 object-contain" onError={(e) => { (e.target as HTMLImageElement).src = '/icons/apps/generic.svg'; }} />
        <h4 className="font-bold text-[18px]">Google Meet</h4>
      </div>
      
      {/* (a) & (b) Trend Chart & Summary Stats */}
      <div className="mb-10">
        <div className="flex gap-8 mb-6 flex-wrap">
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Calls Ended</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalCalls)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">In-Meeting Chat</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalChat)}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#5F6368] uppercase tracking-wide mb-1 flex items-center gap-1">Recording & Streaming</div>
            <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-[#202124]">{formatNum(totalRecording)}</div>
          </div>
        </div>
        
        <MultiTrendChartSVG 
          series={[
            { label: 'Calls Ended', color: '#EA4335', data: callsData },
            { label: 'In-Meeting Chat', color: '#4285F4', data: chatData },
            { label: 'Reactions & Hand Raises', color: '#FBBC04', data: reactionsData },
            { label: 'Presentations', color: '#34A853', data: presentationsData },
            { label: 'Captions & Translation', color: '#1A73E8', data: captionsData },
            { label: 'Invitations & Ringing', color: '#9AA0A6', data: invitationsData },
            { label: 'Recording & Streaming', color: '#673AB7', data: recordingData },
            { label: 'Polls & Q&A', color: '#F28B82', data: pollsData }
          ]}
          labels={labels} 
          leftAxisLabel="Meet Events"
        />
        <p className="text-[12px] text-[#5F6368] mt-3">
          Note: Meet activity here reflects in-meeting actions (chat, reactions, recording, etc.), not meeting duration or host/attendee counts — Google's export doesn't populate organizer or duration fields for this domain.
        </p>
      </div>

      {/* (c) & (d) District & School Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By District</h5>
              <InfoTooltip text="Meet activity by district based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mr-4 overflow-x-auto no-scrollbar">
              {filterOptions.map(opt => (
                <button key={opt.key} onClick={() => setSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${sortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setDistrictRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${districtRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getDistrictRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className="h-full bg-[#EA4335]" style={{ width: `${Math.max((row[sortKey] / maxValueDistrict) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[sortKey])}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By School</h5>
              <InfoTooltip text="Meet activity by school based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mr-4 overflow-x-auto no-scrollbar">
              {filterOptions.map(opt => (
                <button key={opt.key} onClick={() => setSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${sortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setSchoolRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${schoolRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getSchoolRows().map((row: any) => (
              <div key={row.name} className="flex items-center gap-4 text-[13px]">
                <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                  <div className="h-full bg-[#EA4335]" style={{ width: `${Math.max((row[sortKey] / maxValueSchool) * 100, 2)}%` }} />
                </div>
                <div className="w-[60px] text-right text-[#5F6368] font-medium">{formatNum(row[sortKey])}</div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#9AA0A6] mt-3">
            {schoolRankFilter === 'all' 
              ? `Showing all ${data.bySchool.length} schools by volume.` 
              : `Showing ${schoolRankFilter.replace('top', 'top ').replace('bottom', 'bottom ')} of ${data.bySchool.length} schools by volume.`}
          </p>
        </div>
      </div>

      {/* (e) Role Breakdown */}
      <div>
        <div className="flex items-center gap-1 mb-4">
          <h5 className="font-bold text-[15px] text-[#202124]">By Role</h5>
          <InfoTooltip text="Meet activity by account role." />
        </div>
        <div className="flex gap-4 mb-4">
          {[
            { label: 'Faculty', data: faculty },
            { label: 'Student', data: student },
            { label: 'Unknown', data: unknown }
          ].map(role => {
            const total = role.data.calls_ended + role.data.in_meeting_chat + role.data.reactions_hand_raises + role.data.presentations + role.data.captions_translation + role.data.invitations_ringing + role.data.recording_streaming + role.data.polls_qa;
            const top3 = getTop3Stats(role.data);
            return (
              <div key={role.label} className="bg-[#F8F9FA] border border-[#E8EAED] rounded-[12px] p-4 flex-1">
                <div className="text-[13px] font-semibold text-[#202124] mb-1">{role.label}</div>
                <div className="text-[20px] font-bold text-[#EA4335] mb-1">{formatNum(total)}</div>
                <div className="text-[11px] text-[#5F6368]">
                  {top3.map((s: any) => `${formatNum(s.val)} ${s.label}`).join(' · ')}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Radial Ring Gauge Helper
// -----------------------------------------------------------------------------

function RadialRingGauge({ completionPct, accuracyPct, onDark }: { completionPct: number; accuracyPct: number; onDark?: boolean }) {
  const size = 60;
  const strokeWidth = 5;

  const rOuter = 24;
  const circOuter = 2 * Math.PI * rOuter;
  const offsetOuter = circOuter - (Math.min(100, Math.max(0, completionPct)) / 100) * circOuter;

  const rInner = 16;
  const circInner = 2 * Math.PI * rInner;
  const offsetInner = circInner - (Math.min(100, Math.max(0, accuracyPct)) / 100) * circInner;

  const trackColor = onDark ? 'rgba(255,255,255,0.25)' : '#E8EAED';
  const textColor = onDark ? '#fff' : '#1A73E8';

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        {/* Background Outer */}
        <circle cx={size / 2} cy={size / 2} r={rOuter} stroke={trackColor} strokeWidth={strokeWidth} fill="transparent" />
        {/* Foreground Outer (Completion) - Google Blue */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rOuter}
          stroke="#4285F4"
          strokeWidth={strokeWidth}
          strokeDasharray={circOuter}
          strokeDashoffset={offsetOuter}
          strokeLinecap="round"
          fill="transparent"
        />

        {/* Background Inner */}
        <circle cx={size / 2} cy={size / 2} r={rInner} stroke={trackColor} strokeWidth={strokeWidth - 1} fill="transparent" />
        {/* Foreground Inner (Accuracy) - Google Green */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rInner}
          stroke="#34A853"
          strokeWidth={strokeWidth - 1}
          strokeDasharray={circInner}
          strokeDashoffset={offsetInner}
          strokeLinecap="round"
          fill="transparent"
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center text-center leading-none">
        <span className="text-[10px] font-bold" style={{ color: textColor }}>{Math.round(completionPct)}%</span>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Read Along Detail Tab
// -----------------------------------------------------------------------------

function ReadAlongDetailTab({ startStr, endStr, districts }: { startStr: string, endStr: string, districts: string[] }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<string>('pages_turned');
  const [districtRankFilter, setDistrictRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');
  const [schoolRankFilter, setSchoolRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');

  useEffect(() => {
    async function fetchReadAlong() {
      if (!startStr) return;
      const effectiveStart = startStr === '1970-01-01' ? '2023-01-01' : startStr;
      setLoading(true);
      try {
        const distQuery = districts.length > 0 ? '&' + districts.map(d => `district=${encodeURIComponent(d)}`).join('&') : '';
        const res = await fetch(`/api/pecta-readalong-detail?start_date=${effectiveStart}&end_date=${endStr}${distQuery}`);
        const json = await res.json();
        setData(json);
      } catch (e) {
        console.error('Failed to load Read Along data', e);
      } finally {
        setLoading(false);
      }
    }
    fetchReadAlong();
  }, [startStr, endStr, districts]);

  if (loading) {
    return <div className="p-10 flex justify-center"><svg className="animate-spin h-8 w-8 text-[#009688]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg></div>;
  }
  if (!data) return null;

  const formatNum = (num: number) => num.toLocaleString();

  function formatMicTime(totalMinutes: number) {
    if (!totalMinutes || totalMinutes <= 0) return '0m';
    const mins = Math.round(totalMinutes);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
  }

  // Activity trend data
  const activityLabels = data.dailyTrend.map((d: any) => d.event_date);
  const booksOpenedData = data.dailyTrend.map((d: any) => Number(d.books_opened) || 0);
  const attachmentOpenedData = data.dailyTrend.map((d: any) => Number(d.attachment_books_opened) || 0);
  const booksClosedData = data.dailyTrend.map((d: any) => Number(d.books_closed) || 0);
  const pagesTurnedData = data.dailyTrend.map((d: any) => Number(d.pages_turned) || 0);

  // Performance trend data
  const perfLabels = data.performanceTrend.map((d: any) => d.event_date);
  const completionTrendData = data.performanceTrend.map((d: any) => Number(d.avg_completion_pct) || 0);
  const accuracyTrendData = data.performanceTrend.map((d: any) => Number(d.avg_accuracy_pct) || 0);
  const micTimeTrendData = data.performanceTrend.map((d: any) => Number(d.total_mic_minutes) || 0);

  // Summary Card stats
  const totalReadingSessions = booksOpenedData.reduce((a: number, b: number) => a + b, 0) + attachmentOpenedData.reduce((a: number, b: number) => a + b, 0);
  
  const validCompletion = completionTrendData.filter((v: number) => v > 0);
  const avgCompletionPct = validCompletion.length > 0 ? (validCompletion.reduce((a: number, b: number) => a + b, 0) / validCompletion.length).toFixed(1) : '0.0';

  const validAccuracy = accuracyTrendData.filter((v: number) => v > 0);
  const avgAccuracyPct = validAccuracy.length > 0 ? (validAccuracy.reduce((a: number, b: number) => a + b, 0) / validAccuracy.length).toFixed(1) : '0.0';

  const totalMicMinutes = micTimeTrendData.reduce((a: number, b: number) => a + b, 0);

  // Merge activity & performance for District
  const districtMap = new Map<string, any>();
  for (const d of data.byDistrict) {
    districtMap.set(d.district, {
      name: d.district,
      books_opened: Number(d.books_opened) || 0,
      attachment_books_opened: Number(d.attachment_books_opened) || 0,
      books_closed: Number(d.books_closed) || 0,
      pages_turned: Number(d.pages_turned) || 0,
      avg_completion_pct: 0,
      avg_accuracy_pct: 0
    });
  }
  for (const p of data.performanceByDistrict) {
    const existing = districtMap.get(p.district) || {
      name: p.district,
      books_opened: 0,
      attachment_books_opened: 0,
      books_closed: 0,
      pages_turned: 0
    };
    existing.avg_completion_pct = Number(p.avg_completion_pct) || 0;
    existing.avg_accuracy_pct = Number(p.avg_accuracy_pct) || 0;
    districtMap.set(p.district, existing);
  }
  const mergedDistrictRows = Array.from(districtMap.values());

  const getDistrictRows = () => {
    let rows = [...mergedDistrictRows].sort((a: any, b: any) => (b[sortKey] || 0) - (a[sortKey] || 0));
    if (districtRankFilter === 'top5') return rows.slice(0, 5);
    if (districtRankFilter === 'top10') return rows.slice(0, 10);
    if (districtRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (districtRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  // Merge activity & performance for School
  const schoolMap = new Map<string, any>();
  for (const d of data.bySchool) {
    schoolMap.set(d.school_name, {
      name: d.school_name,
      books_opened: Number(d.books_opened) || 0,
      attachment_books_opened: Number(d.attachment_books_opened) || 0,
      books_closed: Number(d.books_closed) || 0,
      pages_turned: Number(d.pages_turned) || 0,
      avg_completion_pct: 0,
      avg_accuracy_pct: 0
    });
  }
  for (const p of data.performanceBySchool) {
    const existing = schoolMap.get(p.school_name) || {
      name: p.school_name,
      books_opened: 0,
      attachment_books_opened: 0,
      books_closed: 0,
      pages_turned: 0
    };
    existing.avg_completion_pct = Number(p.avg_completion_pct) || 0;
    existing.avg_accuracy_pct = Number(p.avg_accuracy_pct) || 0;
    schoolMap.set(p.school_name, existing);
  }
  const mergedSchoolRows = Array.from(schoolMap.values());

  const getSchoolRows = () => {
    let rows = [...mergedSchoolRows].sort((a: any, b: any) => (b[sortKey] || 0) - (a[sortKey] || 0));
    if (schoolRankFilter === 'top5') return rows.slice(0, 5);
    if (schoolRankFilter === 'top10') return rows.slice(0, 10);
    if (schoolRankFilter === 'bottom5') return [...rows].reverse().slice(0, 5);
    if (schoolRankFilter === 'bottom10') return [...rows].reverse().slice(0, 10);
    return rows;
  };

  // Role Breakdown
  const roleActMap = data.byRole.reduce((acc: any, curr: any) => {
    acc[curr.role || 'Unmatched'] = {
      books_opened: Number(curr.books_opened) || 0,
      attachment_books_opened: Number(curr.attachment_books_opened) || 0,
      books_closed: Number(curr.books_closed) || 0,
      pages_turned: Number(curr.pages_turned) || 0,
    };
    return acc;
  }, {});

  const rolePerfMap = data.performanceByRole.reduce((acc: any, curr: any) => {
    acc[curr.role || 'Unmatched'] = {
      avg_completion_pct: Number(curr.avg_completion_pct) || 0,
      avg_accuracy_pct: Number(curr.avg_accuracy_pct) || 0,
      total_mic_minutes: Number(curr.total_mic_minutes) || 0,
    };
    return acc;
  }, {});

  const roles = ['Faculty', 'Student', 'Unmatched'].map(roleName => {
    const act = roleActMap[roleName] || { books_opened: 0, attachment_books_opened: 0, books_closed: 0, pages_turned: 0 };
    const perf = rolePerfMap[roleName] || { avg_completion_pct: 0, avg_accuracy_pct: 0, total_mic_minutes: 0 };
    const totalEvents = act.books_opened + act.attachment_books_opened + act.books_closed + act.pages_turned;
    return {
      name: roleName,
      totalEvents,
      completionPct: perf.avg_completion_pct.toFixed(1),
      accuracyPct: perf.avg_accuracy_pct.toFixed(1),
      micTime: formatMicTime(perf.total_mic_minutes),
    };
  });

  const filterOptions = [
    { key: 'pages_turned', label: 'Pages Turned' },
    { key: 'books_opened', label: 'Books Opened' },
    { key: 'avg_completion_pct', label: 'Avg Completion %' },
    { key: 'avg_accuracy_pct', label: 'Avg Accuracy %' }
  ];

  const maxValDistrict = Math.max(...getDistrictRows().map((d: any) => Number(d[sortKey]) || 0), 1);
  const maxValSchool = Math.max(...getSchoolRows().map((d: any) => Number(d[sortKey]) || 0), 1);

  return (
    <div className="flex flex-col gap-6">
      {/* Step 8: Factual Note */}
      <div className="bg-[#E0F2F1] border border-[#B2DFDB] rounded-[16px] p-4 text-[13px] text-[#004D40] flex items-start gap-2">
        <span className="font-semibold text-[#00695C] whitespace-nowrap">Note:</span>
        <span>
          Read Along figures on this dashboard are generated sample data, so figures are illustrative only.
        </span>
      </div>

      {/* Step 2: Summary Cards (Matching Overview Tab Solid Colors) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[20px] p-5 shadow-sm bg-[#4285F4] text-white">
          <div className="text-[12px] font-semibold text-white/90 uppercase tracking-wide mb-1 flex items-center gap-1">
            Total Reading Sessions
            <InfoTooltip text="Total books opened plus attachment books opened." textColor="#fff" />
          </div>
          <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-white">
            {formatNum(totalReadingSessions)}
          </div>
        </div>

        <div className="rounded-[20px] p-5 shadow-sm bg-[#34A853] text-white">
          <div className="text-[12px] font-semibold text-white/90 uppercase tracking-wide mb-1 flex items-center gap-1">
            Avg Completion %
            <InfoTooltip text="Average percentage of assigned or opened books completed across sessions." textColor="#fff" />
          </div>
          <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-white">
            {avgCompletionPct}%
          </div>
        </div>

        <div className="rounded-[20px] p-5 shadow-sm bg-[#EA4335] text-white">
          <div className="text-[12px] font-semibold text-white/90 uppercase tracking-wide mb-1 flex items-center gap-1">
            Avg Reading Accuracy %
            <InfoTooltip text="Average speech recognition accuracy percentage for oral reading." textColor="#fff" />
          </div>
          <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-white">
            {avgAccuracyPct}%
          </div>
        </div>

        <div className="rounded-[20px] p-5 shadow-sm bg-[#4285F4] text-white">
          <div className="text-[12px] font-semibold text-white/90 uppercase tracking-wide mb-1 flex items-center gap-1">
            Total Mic Time
            <InfoTooltip text="Cumulative microphone active time during reading sessions." textColor="#fff" />
          </div>
          <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-white">
            {formatMicTime(totalMicMinutes)}
          </div>
        </div>
      </div>

      {/* Step 3: Activity Trend Chart (Google Brand Colors) */}
      <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6">
        <div className="flex items-center gap-2 mb-4">
          <h4 className="font-bold text-[18px]">Activity Trend</h4>
          <InfoTooltip text="Daily breakdown of reading activities." />
        </div>
        <MultiTrendChartSVG 
          series={[
            { label: 'Books Opened', color: '#4285F4', data: booksOpenedData },
            { label: 'Attachment Books Opened', color: '#EA4335', data: attachmentOpenedData },
            { label: 'Books Closed', color: '#FBBC04', data: booksClosedData },
            { label: 'Pages Turned', color: '#34A853', data: pagesTurnedData }
          ]}
          labels={activityLabels}
          leftAxisLabel="Activity Events"
        />
      </div>

      {/* Step 4: Performance Trend Chart (Google Brand Colors) */}
      <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6">
        <div className="flex items-center gap-2 mb-4">
          <h4 className="font-bold text-[18px]">Performance & Reading Time Trend</h4>
          <InfoTooltip text="Daily average completion %, accuracy %, and total microphone minutes." />
        </div>
        <MultiTrendChartSVG 
          series={[
            { label: 'Avg Completion %', color: '#4285F4', data: completionTrendData, axis: 'left' },
            { label: 'Avg Accuracy %', color: '#EA4335', data: accuracyTrendData, axis: 'left' },
            { label: 'Total Mic Minutes', color: '#FBBC04', data: micTimeTrendData, axis: 'right' }
          ]}
          labels={perfLabels}
          leftAxisLabel="% Accuracy / Completion"
          rightAxisLabel="Mic Minutes"
        />
      </div>

      {/* Step 5 & 6: District & School Breakdown (Gradient Bars Matching Overview Tab) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6">
        {/* District */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By District</h5>
              <InfoTooltip text="Read Along metrics by district based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mr-4 overflow-x-auto no-scrollbar">
              {filterOptions.map(opt => (
                <button key={opt.key} onClick={() => setSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${sortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setDistrictRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${districtRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getDistrictRows().map((row: any) => {
              const val = Number(row[sortKey]) || 0;
              const formattedVal = sortKey.includes('pct') ? `${val.toFixed(1)}%` : formatNum(val);
              return (
                <div key={row.name} className="flex items-center gap-4 text-[13px]">
                  <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                  <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                    <div className="h-full rounded" style={{ width: `${Math.max((val / maxValDistrict) * 100, 2)}%`, background: 'linear-gradient(90deg, #4285F4 0%, #EA4335 35%, #FBBC04 65%, #34A853 100%)' }} />
                  </div>
                  <div className="w-[75px] text-right text-[#5F6368] font-medium">{formattedVal}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* School */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1">
              <h5 className="font-bold text-[15px] text-[#202124]">By School</h5>
              <InfoTooltip text="Read Along metrics by school based on demo sample data." />
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mr-4 overflow-x-auto no-scrollbar">
              {filterOptions.map(opt => (
                <button key={opt.key} onClick={() => setSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${sortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
            {['all','top5','top10','bottom5','bottom10'].map(filter => (
              <button key={filter} onClick={() => setSchoolRankFilter(filter as any)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${schoolRankFilter === filter ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
                {filter === 'all' ? 'All' : filter === 'top5' ? 'Top 5' : filter === 'top10' ? 'Top 10' : filter === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {getSchoolRows().map((row: any) => {
              const val = Number(row[sortKey]) || 0;
              const formattedVal = sortKey.includes('pct') ? `${val.toFixed(1)}%` : formatNum(val);
              return (
                <div key={row.name} className="flex items-center gap-4 text-[13px]">
                  <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                  <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                    <div className="h-full rounded" style={{ width: `${Math.max((val / maxValSchool) * 100, 2)}%`, background: 'linear-gradient(90deg, #4285F4 0%, #EA4335 35%, #FBBC04 65%, #34A853 100%)' }} />
                  </div>
                  <div className="w-[75px] text-right text-[#5F6368] font-medium">{formattedVal}</div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-[#9AA0A6] mt-3">
            {schoolRankFilter === 'all'  
              ? `Showing all ${mergedSchoolRows.length} schools by volume.` 
              : `Showing ${schoolRankFilter.replace('top', 'top ').replace('bottom', 'bottom ')} of ${mergedSchoolRows.length} schools by volume.`}
          </p>
        </div>
      </div>

      {/* Step 7: Role Breakdown — Solid colored cards matching Overview KPI style */}
      <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-1">
            <h5 className="font-bold text-[15px] text-[#202124]">By Role</h5>
            <InfoTooltip text="Read Along performance and activity metrics by account role." />
          </div>
          <div className="flex items-center gap-4 text-[11px] text-[#5F6368]">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#4285F4]"></span>Outer Ring: Completion %</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#34A853]"></span>Inner Ring: Accuracy %</span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {roles.map(role => {
            const roleBg = role.name === 'Faculty' ? '#4285F4' : role.name === 'Student' ? '#34A853' : '#FBBC04';
            return (
              <div key={role.name} className="rounded-[20px] p-5 flex flex-col justify-between" style={{ backgroundColor: roleBg }}>
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1 mb-1">
                        <div className="w-2 h-2 rounded-full bg-white/70 flex-shrink-0" />
                        <div className="text-[13px] font-bold text-white uppercase tracking-wider">{role.name}</div>
                      </div>
                      <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-white leading-none mb-0.5">{formatNum(role.totalEvents)}</div>
                      <div className="text-[11px] text-white/75">total events</div>
                    </div>
                    <RadialRingGauge completionPct={Number(role.completionPct) || 0} accuracyPct={Number(role.accuracyPct) || 0} onDark />
                  </div>
                  <div className="text-[12px] text-white/90 flex flex-col gap-1.5 border-t border-white/20 pt-3 mt-3">
                    <div className="flex justify-between">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#4285F4] border border-white/40"></span>Avg Completion:</span>
                      <span className="font-semibold text-white">{role.completionPct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#34A853] border border-white/40"></span>Avg Accuracy:</span>
                      <span className="font-semibold text-white">{role.accuracyPct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/75">Total Mic Time:</span>
                      <span className="font-semibold text-white">{role.micTime}</span>
                    </div>
                  </div>
                </div>
                {role.name === 'Student' && (
                  <div className="text-[11px] text-[#FFF3E0] bg-white/20 rounded-md p-2 mt-4 font-medium border border-white/30">
                    Very small sample — interpret with caution.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Google Classroom Detail Tab
// -----------------------------------------------------------------------------

const RAINBOW_GRADIENT = 'linear-gradient(90deg, #4285F4 0%, #EA4335 35%, #FBBC04 65%, #34A853 100%)';

function ClassroomDetailTab({ startStr, endStr, districts }: { startStr: string, endStr: string, districts: string[] }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [districtSortKey, setDistrictSortKey] = useState<string>('classrooms_created');
  const [schoolSortKey, setSchoolSortKey] = useState<string>('classrooms_created');
  const [teacherSortKey, setTeacherSortKey] = useState<string>('distinct_classrooms');
  const [districtRankFilter, setDistrictRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');
  const [schoolRankFilter, setSchoolRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');
  const [teacherRankFilter, setTeacherRankFilter] = useState<'all'|'top5'|'top10'|'bottom5'|'bottom10'>('top10');

  useEffect(() => {
    async function fetchClassroom() {
      if (!startStr) return;
      const effectiveStart = startStr === '1970-01-01' ? '2023-01-01' : startStr;
      setLoading(true);
      try {
        const distQuery = districts.length > 0 ? '&' + districts.map(d => `district=${encodeURIComponent(d)}`).join('&') : '';
        const res = await fetch(`/api/pecta-classroom-detail?start_date=${effectiveStart}&end_date=${endStr}${distQuery}`);
        const json = await res.json();
        setData(json);
      } catch (e) {
        console.error('Failed to load Classroom data', e);
      } finally {
        setLoading(false);
      }
    }
    fetchClassroom();
  }, [startStr, endStr, districts]);

  if (loading) {
    return <div className="p-10 flex justify-center"><svg className="animate-spin h-8 w-8 text-[#4285F4]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg></div>;
  }
  if (!data) return null;

  // Show a friendly error state if the API returned an error
  if (data.error) {
    return (
      <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-10 flex flex-col items-center text-center">
        <div className="w-12 h-12 rounded-full bg-[#FCE8E6] flex items-center justify-center mb-4">
          <span className="text-[#EA4335] text-xl font-bold">!</span>
        </div>
        <h4 className="font-bold text-[16px] text-[#202124] mb-2">Classroom data unavailable</h4>
        <p className="text-[13px] text-[#5F6368] max-w-sm">The Classroom BigQuery views may not yet be set up. Check that the TVFs exist in the workspace_audit_logs dataset.</p>
        <p className="text-[11px] text-[#9AA0A6] mt-2 font-mono">{data.error}</p>
      </div>
    );
  }

  const formatNum = (n: number) => n.toLocaleString();

  // Normalize all arrays with safe fallbacks
  const safeDailyTrend     = Array.isArray(data.dailyTrend)     ? data.dailyTrend     : [];
  const safeByDistrict     = Array.isArray(data.byDistrict)     ? data.byDistrict     : [];
  const safeBySchool       = Array.isArray(data.bySchool)       ? data.bySchool       : [];
  const safeByRole         = Array.isArray(data.byRole)         ? data.byRole         : [];
  const safeByTeacher      = Array.isArray(data.byTeacher)      ? data.byTeacher      : [];

  // --- Helper to get a field from a row, supporting both wide & pivoted names ---
  const getField = (row: any, ...candidates: string[]) => {
    for (const c of candidates) {
      if (row[c] !== undefined && row[c] !== null) return Number(row[c]) || 0;
    }
    return 0;
  };

  // --- Daily Trend ---
  // Slugified keys from pivotByActivityType:
  //   classrooms_created, assignments_created_published, enrollments,
  //   grading_activity, submission_comments, announcements, course_settings, classrooms_archived_deleted
  const activityLabels    = safeDailyTrend.map((d: any) => d.event_date);
  const classCreatedData  = safeDailyTrend.map((d: any) => getField(d, 'classrooms_created'));
  const assignmentData    = safeDailyTrend.map((d: any) => getField(d, 'assignments_created_published'));
  const enrollmentData    = safeDailyTrend.map((d: any) => getField(d, 'enrollments'));

  // --- Summary KPIs ---
  const totalClassroomsCreated = classCreatedData.reduce((a: number, b: number) => a + b, 0);
  const totalAssignments       = assignmentData.reduce((a: number, b: number) => a + b, 0);
  const totalEnrollments       = enrollmentData.reduce((a: number, b: number) => a + b, 0);
  // distinctActiveClassrooms comes directly as a top-level scalar from the API
  const totalActiveClassrooms  = typeof data.distinctActiveClassrooms === 'number'
    ? data.distinctActiveClassrooms
    : (Number(data.distinctActiveClassrooms) || 0);


  // --- District rows (slugified keys) ---
  const allDistrictRows = safeByDistrict.map((d: any) => ({
    name: d.district,
    classrooms_created: getField(d, 'classrooms_created'),
    assignments_created_published: getField(d, 'assignments_created_published'),
    enrollments: getField(d, 'enrollments'),
  }));

  const getDistrictRows = () => {
    const sorted = [...allDistrictRows].sort((a: any, b: any) => (b[districtSortKey] || 0) - (a[districtSortKey] || 0));
    if (districtRankFilter === 'top5') return sorted.slice(0, 5);
    if (districtRankFilter === 'top10') return sorted.slice(0, 10);
    if (districtRankFilter === 'bottom5') return [...sorted].reverse().slice(0, 5);
    if (districtRankFilter === 'bottom10') return [...sorted].reverse().slice(0, 10);
    return sorted;
  };

  // --- School rows (slugified keys) ---
  const allSchoolRows = safeBySchool.map((d: any) => ({
    name: d.school_name,
    classrooms_created: getField(d, 'classrooms_created'),
    assignments_created_published: getField(d, 'assignments_created_published'),
    enrollments: getField(d, 'enrollments'),
  }));

  const getSchoolRows = () => {
    const sorted = [...allSchoolRows].sort((a: any, b: any) => (b[schoolSortKey] || 0) - (a[schoolSortKey] || 0));
    if (schoolRankFilter === 'top5') return sorted.slice(0, 5);
    if (schoolRankFilter === 'top10') return sorted.slice(0, 10);
    if (schoolRankFilter === 'bottom5') return [...sorted].reverse().slice(0, 5);
    if (schoolRankFilter === 'bottom10') return [...sorted].reverse().slice(0, 10);
    return sorted;
  };

  // --- Teacher rows ---
  const allTeacherRows = safeByTeacher.map((d: any) => ({
    name: d.teacher_email || 'Unknown',
    email: d.teacher_email || '',
    school: d.school_name || '',
    district: d.district || '',
    distinct_classrooms: getField(d, 'distinct_classrooms'),
    total_events: getField(d, 'total_events'),
  }));

  const getTeacherRows = () => {
    const sorted = [...allTeacherRows].sort((a: any, b: any) => (b[teacherSortKey] || 0) - (a[teacherSortKey] || 0));
    if (teacherRankFilter === 'top5') return sorted.slice(0, 5);
    if (teacherRankFilter === 'top10') return sorted.slice(0, 10);
    if (teacherRankFilter === 'bottom5') return [...sorted].reverse().slice(0, 5);
    if (teacherRankFilter === 'bottom10') return [...sorted].reverse().slice(0, 10);
    return sorted;
  };

  // --- Role breakdown (slugified keys) ---
  const roleMap = safeByRole.reduce((acc: any, curr: any) => {
    const role = curr.role || 'Unmatched';
    if (!acc[role]) acc[role] = { classrooms_created: 0, assignments_created_published: 0, enrollments: 0 };
    acc[role].classrooms_created          += getField(curr, 'classrooms_created');
    acc[role].assignments_created_published += getField(curr, 'assignments_created_published');
    acc[role].enrollments                 += getField(curr, 'enrollments');
    return acc;
  }, {});

  const roles = ['Faculty', 'Student', 'Unmatched'].map(roleName => {
    const r = roleMap[roleName] || { classrooms_created: 0, assignments_created_published: 0, enrollments: 0 };
    return {
      name: roleName,
      classrooms_created: r.classrooms_created,
      assignments_created: r.assignments_created_published,
      enrollments: r.enrollments,
      total: r.classrooms_created + r.assignments_created_published + r.enrollments,
    };
  });

  const breakdownOpts = [
    { key: 'classrooms_created',          label: 'Classrooms Created' },
    { key: 'assignments_created_published', label: 'Assignments' },
    { key: 'enrollments',                 label: 'Enrollments' },
  ];
  const teacherOpts = [
    { key: 'distinct_classrooms', label: 'Distinct Classrooms' },
    { key: 'total_events', label: 'Total Events' },
  ];

  const maxDistrict = Math.max(...getDistrictRows().map((d: any) => Number(d[districtSortKey]) || 0), 1);
  const maxSchool   = Math.max(...getSchoolRows().map((d: any) => Number(d[schoolSortKey]) || 0), 1);
  const maxTeacher  = Math.max(...getTeacherRows().map((d: any) => Number(d[teacherSortKey]) || 0), 1);

  const RankButtons = ({ filter, setFilter }: { filter: string, setFilter: (f: any) => void }) => (
    <div className="flex items-center gap-2 mb-4 flex-wrap">
      <span className="text-[12px] text-[#5F6368] font-medium">Show:</span>
      {['all','top5','top10','bottom5','bottom10'].map(f => (
        <button key={f} onClick={() => setFilter(f)} className={`text-[11px] font-medium px-2 py-1 rounded-md transition-colors border ${filter === f ? 'bg-[#E8F0FE] text-[#1A73E8] border-[#1A73E8]' : 'bg-white text-[#5F6368] border-[#E8EAED] hover:bg-[#F8F9FA]'}`}>
          {f === 'all' ? 'All' : f === 'top5' ? 'Top 5' : f === 'top10' ? 'Top 10' : f === 'bottom5' ? 'Bottom 5' : 'Bottom 10'}
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      {/* KPI Cards — solid colored backgrounds matching Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Classrooms Created', value: totalClassroomsCreated, bg: '#4285F4', tooltip: 'Total classroom_created events in the selected date range.', note: null },
          { label: 'Total Assignments Created & Published', value: totalAssignments, bg: '#34A853', tooltip: 'Total assignment creation and publishing events.', note: null },
          { label: 'Total Enrollments', value: totalEnrollments, bg: '#FBBC04', tooltip: 'Total student or user enrollment events in classrooms.', note: null },
          { label: 'Distinct Active Classrooms', value: totalActiveClassrooms, bg: '#EA4335', tooltip: 'Classrooms with at least one event in the selected period.', note: 'Includes classrooms created in earlier periods that are still active now — so this can be higher than Total Classrooms Created.' },
        ].map((kpi, i) => (
          <div key={i} className="rounded-[20px] p-5 shadow-sm text-white" style={{ backgroundColor: kpi.bg }}>
            <div className="flex items-start gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-white/70 flex-shrink-0 mt-[3px]" />
              <span className="text-[11px] font-bold tracking-wider text-white/90 uppercase leading-snug flex-1">{kpi.label}</span>
              <InfoTooltip text={kpi.tooltip} textColor="#fff" />
            </div>
            <div className="font-[family-name:var(--font-display)] text-[28px] font-bold text-white leading-none">
              {formatNum(kpi.value)}
            </div>
            {kpi.note && (
              <p className="text-[11px] text-white/70 mt-2 leading-snug">{kpi.note}</p>
            )}
          </div>
        ))}
      </div>

      {/* Activity Trend Chart — 3 series: Classrooms Created, Assignments, Enrollments */}
      <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6">
        <div className="flex items-center gap-2 mb-4">
          <h4 className="font-bold text-[18px] text-[#202124]">Activity Trend</h4>
          <InfoTooltip text="Daily breakdown of Classroom activity events (Classrooms Created, Assignments Created & Published, Enrollments)." />
        </div>
        <MultiTrendChartSVG
          series={[
            { label: 'Classrooms Created', color: '#4285F4', data: classCreatedData },
            { label: 'Assignments', color: '#34A853', data: assignmentData },
            { label: 'Enrollments', color: '#FBBC04', data: enrollmentData },
          ]}
          labels={activityLabels}
          leftAxisLabel="Events"
        />
      </div>

      {/* District & School Breakdown — rainbow gradient bars */}
      <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] overflow-hidden">
        <div className="h-[4px]" style={{ background: RAINBOW_GRADIENT }} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-6">
          {/* By District */}
          <div>
            <div className="flex items-center gap-1 mb-3">
              <h5 className="font-bold text-[15px] text-[#202124]">By District</h5>
              <InfoTooltip text="Classroom activity broken down by district." />
            </div>
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mb-3 overflow-x-auto no-scrollbar">
              {breakdownOpts.map(opt => (
                <button key={opt.key} onClick={() => setDistrictSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${districtSortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
            <RankButtons filter={districtRankFilter} setFilter={setDistrictRankFilter} />
            <div className="flex flex-col gap-2">
              {getDistrictRows().map((row: any) => {
                const val = Number(row[districtSortKey]) || 0;
                return (
                  <div key={row.name} className="flex items-center gap-4 text-[13px]">
                    <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                    <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                      <div className="h-full rounded" style={{ width: `${Math.max((val / maxDistrict) * 100, 2)}%`, background: RAINBOW_GRADIENT }} />
                    </div>
                    <div className="w-[70px] text-right text-[#5F6368] font-medium">{formatNum(val)}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* By School */}
          <div>
            <div className="flex items-center gap-1 mb-3">
              <h5 className="font-bold text-[15px] text-[#202124]">By School</h5>
              <InfoTooltip text="Classroom activity broken down by school." />
            </div>
            <div className="flex bg-[#F1F3F4] rounded-lg p-1 mb-3 overflow-x-auto no-scrollbar">
              {breakdownOpts.map(opt => (
                <button key={opt.key} onClick={() => setSchoolSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${schoolSortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
              ))}
            </div>
            <RankButtons filter={schoolRankFilter} setFilter={setSchoolRankFilter} />
            <div className="flex flex-col gap-2">
              {getSchoolRows().map((row: any) => {
                const val = Number(row[schoolSortKey]) || 0;
                return (
                  <div key={row.name} className="flex items-center gap-4 text-[13px]">
                    <div className="max-w-[280px] font-medium text-[#3C4043] whitespace-normal break-words">{row.name || 'Unknown'}</div>
                    <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                      <div className="h-full rounded" style={{ width: `${Math.max((val / maxSchool) * 100, 2)}%`, background: RAINBOW_GRADIENT }} />
                    </div>
                    <div className="w-[70px] text-right text-[#5F6368] font-medium">{formatNum(val)}</div>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-[#9AA0A6] mt-3">
              {schoolRankFilter === 'all'
                ? `Showing all ${allSchoolRows.length} schools by volume.`
                : `Showing ${schoolRankFilter.replace('top', 'top ').replace('bottom', 'bottom ')} of ${allSchoolRows.length} schools by volume.`}
            </p>
          </div>
        </div>
      </div>

      {/* Teacher Breakdown — rainbow gradient bars */}
      {false && (
      <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] overflow-hidden">
        <div className="h-[4px]" style={{ background: RAINBOW_GRADIENT }} />
        <div className="p-6">
          <div className="flex items-center gap-1 mb-3">
            <h5 className="font-bold text-[15px] text-[#202124]">By Teacher</h5>
            <InfoTooltip text="Classroom activity by individual teacher accounts." />
          </div>
          <div className="flex bg-[#F1F3F4] rounded-lg p-1 mb-3 overflow-x-auto no-scrollbar">
            {teacherOpts.map(opt => (
              <button key={opt.key} onClick={() => setTeacherSortKey(opt.key)} className={`text-[12px] font-medium px-3 py-1 rounded-md transition-colors whitespace-nowrap ${teacherSortKey === opt.key ? 'bg-white shadow-sm text-[#202124]' : 'text-[#5F6368] hover:text-[#202124]'}`}>{opt.label}</button>
            ))}
          </div>
          <RankButtons filter={teacherRankFilter} setFilter={setTeacherRankFilter} />
          {/* Teacher table header */}
          <div className="flex items-center gap-3 text-[11px] text-[#5F6368] font-bold uppercase tracking-wider mb-2 px-1">
            <span className="max-w-[280px] flex-shrink-0">Teacher Email / School</span>
            <span className="flex-1">Activity</span>
            <span className="w-[70px] text-right">Count</span>
          </div>
          <div className="flex flex-col gap-2">
            {getTeacherRows().map((row: any, i: number) => {
              const val = Number(row[teacherSortKey]) || 0;
              return (
                <div key={row.email || i} className="flex items-center gap-3 text-[13px]">
                  <div className="max-w-[280px] flex-shrink-0">
                    <div className="font-medium text-[#3C4043] whitespace-normal break-words">{row.email || 'Unknown'}</div>
                    <div className="text-[11px] text-[#9AA0A6] whitespace-normal break-words">{row.school || '—'}</div>
                  </div>
                  <div className="flex-1 bg-[#F8F9FA] h-6 rounded overflow-hidden relative">
                    <div className="h-full rounded" style={{ width: `${Math.max((val / maxTeacher) * 100, 2)}%`, background: RAINBOW_GRADIENT }} />
                  </div>
                  <div className="w-[70px] text-right text-[#5F6368] font-medium">{formatNum(val)}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      )}

      {/* Role Breakdown — solid colored cards */}
      <div className="bg-white rounded-[20px] shadow-sm border border-[#E8EAED] p-6">
        <div className="flex items-center gap-1 mb-4">
          <h5 className="font-bold text-[15px] text-[#202124]">By Role</h5>
          <InfoTooltip text="Classroom activity by account role (Faculty, Student, Unmatched)." />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {roles.map(role => {
            const roleBg = role.name === 'Faculty' ? '#4285F4' : role.name === 'Student' ? '#34A853' : '#FBBC04';
            return (
              <div key={role.name} className="rounded-[20px] p-5" style={{ backgroundColor: roleBg }}>
                <div className="flex items-center gap-1 mb-1">
                  <div className="w-2 h-2 rounded-full bg-white/70 flex-shrink-0" />
                  <div className="text-[13px] font-bold text-white uppercase tracking-wider">{role.name}</div>
                </div>
                <div className="text-[28px] font-[family-name:var(--font-display)] font-bold text-white leading-none mb-0.5">{formatNum(role.total)}</div>
                <div className="text-[11px] text-white/75 mb-3">total events</div>
                <div className="text-[12px] flex flex-col gap-1.5 border-t border-white/20 pt-3">
                  <div className="flex justify-between text-white/90">
                    <span>Classrooms Created:</span>
                    <span className="font-semibold text-white">{formatNum(role.classrooms_created)}</span>
                  </div>
                  <div className="flex justify-between text-white/90">
                    <span>Assignments:</span>
                    <span className="font-semibold text-white">{formatNum(role.assignments_created)}</span>
                  </div>
                  <div className="flex justify-between text-white/90">
                    <span>Enrollments:</span>
                    <span className="font-semibold text-white">{formatNum(role.enrollments)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
