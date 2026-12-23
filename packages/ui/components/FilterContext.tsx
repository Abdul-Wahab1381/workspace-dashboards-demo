'use client';

import React, { createContext, useContext, useState } from 'react';

type FilterContextType = {
  activeMonth: string;
  setActiveMonth: (month: string) => void;
  activeCountry: string;
  setActiveCountry: (country: string) => void;
  activeTier: string;
  setActiveTier: (tier: string) => void;
  activeDateRange: string;
  setActiveDateRange: (range: string) => void;
  activeDistricts: string[];
  setActiveDistricts: (districts: string[]) => void;
  customStartDate: string | null;
  setCustomStartDate: (date: string | null) => void;
  customEndDate: string | null;
  setCustomEndDate: (date: string | null) => void;
  activeApps: string[];
  setActiveApps: (apps: string[]) => void;
};

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export function FilterProvider({ children }: { children: React.ReactNode }) {
  const [activeMonth, setActiveMonth] = useState('All Months');
  const [activeCountry, setActiveCountry] = useState('All Countries');
  const [activeTier, setActiveTier] = useState('All Tiers');
  const [activeDateRange, setActiveDateRange] = useState('MTD');
  const [activeDistricts, setActiveDistricts] = useState<string[]>([]);
  const [customStartDate, setCustomStartDate] = useState<string | null>(null);
  const [customEndDate, setCustomEndDate] = useState<string | null>(null);
  const [activeApps, setActiveApps] = useState<string[]>([]);

  return (
    <FilterContext.Provider value={{ 
      activeMonth, setActiveMonth, 
      activeCountry, setActiveCountry, 
      activeTier, setActiveTier,
      activeDateRange, setActiveDateRange,
      activeDistricts, setActiveDistricts,
      customStartDate, setCustomStartDate,
      customEndDate, setCustomEndDate,
      activeApps, setActiveApps
    }}>
      {children}
    </FilterContext.Provider>
  );
}

export function useFilters() {
  const context = useContext(FilterContext);
  if (context === undefined) {
    throw new Error('useFilters must be used within a FilterProvider');
  }
  return context;
}
