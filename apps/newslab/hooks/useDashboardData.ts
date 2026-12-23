import { useState, useEffect } from 'react';

export interface DashboardData {
  kpis: {
    totalLicensedUsers: number;
    activationRate: number;
    totalInteractions: number;
    avgActiveDays: number;
    dormantUsers: number;
  };
  funnelData: {
    stage: string;
    count: number;
  }[];
  statusMix: {
    power: number;
    active: number;
    light: number;
    dormant: number;
  };
  countryStats: {
    name: string;
    totalUsers: number;
    activeUsers: number;
    totalInteractions: number;
    activationRate: number;
  }[];
  monthlyTrend: {
    country: string;
    feb: number;
    mar: number;
  }[];
  appMix: {
    gmail: number;
    docs: number;
    sheets: number;
    slides: number;
    drive: number;
    meet: number;
    geminiApp: number;
  };
  orgStats: {
    org: string;
    country: string;
    totalInteractions: number;
    avgActiveDays: number;
    tier: string;
  }[];
  movers: {
    org: string;
    delta: number;
  }[];
  heatmap: Record<string, Record<string, number>>;
}

export function useDashboardData() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number>(Date.now());

  const fetchData = async (isInitial = false) => {
    if (isInitial) setLoading(true);
    try {
      const response = await fetch('/api/sheet-data');
      if (!response.ok) {
        throw new Error(`Error: ${response.status} ${response.statusText}`);
      }
      const json = await response.json();
      setData(json);
      setLastUpdated(Date.now());
      setError(null);
    } catch (err: any) {
      console.error('Failed to fetch dashboard data:', err);
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(true);

    // Refresh every 10 seconds for testing
    const intervalId = setInterval(() => fetchData(false), 10 * 1000);

    return () => clearInterval(intervalId);
  }, []);

  return { data, loading, error, lastUpdated };
}
