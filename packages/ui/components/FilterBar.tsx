'use client';
import React, { useState, useEffect } from 'react';
import { useFilters } from './FilterContext';

const MONTHS = ['All Months', 'Feb', 'Mar'];
const COUNTRIES = ['All Countries', 'Pakistan', 'Philippines', 'Malaysia', 'Singapore'];
const TIERS = ['All Tiers', 'Power Users', 'Active', 'Light', 'Dormant'];
const DATE_RANGES = ['MTD', 'QTD', 'YTD', '30D', '60D', '90D', 'All Time'];

interface FilterBarProps {
  lastUpdated?: number;
  showMonths?: boolean;
  showCountries?: boolean;
  showTiers?: boolean;
  showDateRange?: boolean;
  showDistricts?: boolean;
  availableDistricts?: string[];
}

export default function FilterBar({ 
  lastUpdated,
  showMonths = true,
  showCountries = true,
  showTiers = true,
  showDateRange = false,
  showDistricts = false,
  availableDistricts = []
}: FilterBarProps) {
  const { 
    activeMonth, setActiveMonth, 
    activeCountry, setActiveCountry, 
    activeTier, setActiveTier,
    activeDateRange, setActiveDateRange,
    activeDistricts, setActiveDistricts
  } = useFilters();

  const [countdown, setCountdown] = useState(10);
  const [collapsed, setCollapsed] = useState(true);

  useEffect(() => {
    if (lastUpdated) {
      setCountdown(10);
    }
  }, [lastUpdated]);

  useEffect(() => {
    if (lastUpdated) {
      const timer = setInterval(() => {
        setCountdown((prev) => (prev > 0 ? prev - 1 : 10));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [lastUpdated]);

  const renderChip = (
    label: string, 
    activeValue: string, 
    onClick: (val: string) => void
  ) => {
    const isActive = activeValue === label;
    const isLarge = label.length > 10;
    return (
      <button
        key={label}
        onClick={() => onClick(label)}
        className={`px-3 py-1 text-[11px] md:text-sm rounded-[999px] border transition-colors whitespace-nowrap shrink-0 ${
          isLarge ? 'px-2 md:px-3' : ''
        } ${
          isActive 
            ? 'bg-[var(--amber)] border-[var(--amber)] text-[var(--ink)] font-semibold' 
            : 'border-[var(--line)] text-[var(--soft)] hover:border-[var(--amber)]'
        }`}
      >
        {label}
      </button>
    );
  };

  const renderMultiChip = (
    label: string,
    isActive: boolean,
    onClick: () => void
  ) => {
    return (
      <button
        key={label}
        onClick={onClick}
        className={`px-3 py-1 text-[11px] md:text-sm rounded-[999px] border transition-colors whitespace-nowrap shrink-0 ${
          isActive 
            ? 'bg-[var(--amber)] border-[var(--amber)] text-[var(--ink)] font-semibold' 
            : 'border-[var(--line)] text-[var(--soft)] hover:border-[var(--amber)]'
        }`}
      >
        {label}
      </button>
    );
  };

  const toggleDistrict = (district: string) => {
    if (activeDistricts.includes(district)) {
      setActiveDistricts(activeDistricts.filter(d => d !== district));
    } else {
      setActiveDistricts([...activeDistricts, district]);
    }
  };

  const parts = [];
  if (showMonths) parts.push(activeMonth);
  if (showCountries) parts.push(activeCountry);
  if (showTiers) parts.push(activeTier);
  if (showDateRange) parts.push(activeDateRange);
  if (showDistricts) {
    if (activeDistricts.length === 0) {
      parts.push('All Districts');
    } else {
      parts.push(`${activeDistricts.length} District${activeDistricts.length > 1 ? 's' : ''}`);
    }
  }
  const summary = parts.join(' · ');

  return (
    <div className="bg-[var(--ink-2)] border border-[var(--line)] rounded-md mb-8 overflow-hidden transition-all duration-300">
      {/* Collapsed Header / Toggle Bar */}
      <button 
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center justify-between px-3 py-2.5 md:px-[18px] md:py-3 hover:bg-[rgba(255,255,255,0.02)] transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          <span className="font-[family-name:var(--font-mono)] text-[10px] md:text-xs uppercase text-[var(--muted)] tracking-wider font-semibold whitespace-nowrap shrink-0">
            Filters
          </span>
          {collapsed && (
            <span className="text-[12px] md:text-sm text-[var(--paper)] font-medium truncate">
              {summary}
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-4 shrink-0">
          {lastUpdated && collapsed && (
            <div className="hidden md:flex items-center gap-[6px] pl-4 border-l border-[var(--line)]">
              <style dangerouslySetInnerHTML={{ __html: `
                @keyframes pulse {
                  0%, 100% { opacity: 1; }
                  50% { opacity: 0.3; }
                }
              ` }} />
              <span style={{ 
                width: '7px', height: '7px', borderRadius: '50%', 
                background: '#3DA463', display: 'inline-block',
                animation: 'pulse 1s infinite' 
              }}></span>
              <span className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--muted)] letter-spacing-[1px]">LIVE · {countdown}s</span>
            </div>
          )}
          <svg 
            className={`w-4 h-4 text-[var(--muted)] transition-transform duration-200 ${!collapsed ? 'rotate-180' : ''}`} 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Expanded Content */}
      {!collapsed && (
        <div className="px-3 pb-3 pt-1 md:px-[18px] md:pb-[14px] border-t border-[var(--line)] bg-[var(--ink-2)]">
          <div className="flex flex-col gap-4">
            
            {showDateRange && (
              <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--soft)] w-24">Date Range</span>
                <div className="flex flex-wrap items-center gap-[6px]">
                  {DATE_RANGES.map(r => renderChip(r, activeDateRange, setActiveDateRange))}
                </div>
              </div>
            )}

            {showDistricts && (
              <div className="flex flex-col md:flex-row md:items-start gap-2 md:gap-4">
                <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[var(--soft)] w-24 mt-2">Districts</span>
                <div className="flex flex-wrap items-center gap-[6px] flex-1">
                  {renderMultiChip('All Districts', activeDistricts.length === 0, () => setActiveDistricts([]))}
                  {availableDistricts.map(d => 
                    renderMultiChip(d, activeDistricts.includes(d), () => toggleDistrict(d))
                  )}
                </div>
              </div>
            )}

            {(showMonths || showCountries || showTiers) && (
              <div className="flex flex-col md:flex-row md:items-center gap-4 pt-2 border-t border-[var(--line)]">
                {showMonths && (
                  <div className="flex items-center gap-[6px] shrink-0">
                    {MONTHS.map(m => renderChip(m, activeMonth, setActiveMonth))}
                  </div>
                )}
                
                {showMonths && (showCountries || showTiers) && (
                  <div className="hidden md:block w-px h-6 bg-[var(--line)] mx-1" />
                )}
                
                {showCountries && (
                  <div className="flex items-center gap-[6px] shrink-0">
                    {COUNTRIES.map(c => renderChip(c, activeCountry, setActiveCountry))}
                  </div>
                )}
                
                {showCountries && showTiers && (
                  <div className="hidden md:block w-px h-6 bg-[var(--line)] mx-1" />
                )}
                
                {showTiers && (
                  <div className="flex items-center gap-[6px] shrink-0">
                    {TIERS.map(t => renderChip(t, activeTier, setActiveTier))}
                  </div>
                )}
              </div>
            )}
            
            {lastUpdated && (
              <div className="flex items-center gap-[6px] shrink-0 pt-2 md:hidden">
                <span style={{ 
                  width: '7px', height: '7px', borderRadius: '50%', 
                  background: '#3DA463', display: 'inline-block',
                  animation: 'pulse 1s infinite' 
                }}></span>
                <span className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--muted)] letter-spacing-[1px]">LIVE · REFRESHING IN {countdown}s</span>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}
