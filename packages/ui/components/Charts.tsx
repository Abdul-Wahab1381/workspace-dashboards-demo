'use client';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  LogarithmicScale,
  Filler
} from 'chart.js';
import { Doughnut, Bubble, Bar, Line } from 'react-chartjs-2';
import { useFilters } from './FilterContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  LogarithmicScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

function getPalette() {
  if (typeof window === 'undefined') {
    // SSR fallback — return sensible defaults, actual values apply on client
    return {
      amber: '#4285F4', amber2: '#1A73E8', teal: '#34A853', rose: '#EA4335',
      violet: '#FBBC05', green: '#137333', muted: '#5F6368', soft: '#80868B',
      ink: '#FFFFFF', line: '#DADCE0'
    };
  }
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string) => styles.getPropertyValue(name).trim();
  return {
    amber: read('--amber'),
    amber2: read('--amber-2'),
    teal: read('--teal'),
    rose: read('--rose'),
    violet: read('--violet'),
    green: read('--green'),
    muted: read('--muted'),
    soft: read('--soft'),
    ink: read('--ink'),
    line: read('--line'),
  };
}

if (typeof window !== 'undefined') {
  const p = getPalette();
  ChartJS.defaults.font.family = 'var(--font-body), sans-serif';
  ChartJS.defaults.font.size = 12;
  ChartJS.defaults.color = p.muted;
  ChartJS.defaults.borderColor = p.line;
}

// 1. StatusDonut
export function StatusDonut({ data }: { data?: any }) {
  const PALETTE = getPalette();
  const { activeTier } = useFilters();
  const rawData = data ? [data.dormant, data.light, data.active, data.power] : [144, 21, 13, 13];
  const total = rawData.reduce((a, b) => a + b, 0);

  const dormantColor = PALETTE.rose;
  const chartData = {
    labels: ['Dormant', 'Light', 'Active', 'Power'],
    datasets: [{
      data: rawData,
      backgroundColor: [
        activeTier === 'All Tiers' || activeTier === 'Dormant' ? dormantColor : dormantColor + '44',
        activeTier === 'All Tiers' || activeTier === 'Light' ? PALETTE.violet : PALETTE.violet + '44',
        activeTier === 'All Tiers' || activeTier === 'Active' ? PALETTE.teal : PALETTE.teal + '44',
        activeTier === 'All Tiers' || activeTier === 'Power Users' ? PALETTE.amber : PALETTE.amber + '44',
      ],
      borderColor: PALETTE.ink,
      borderWidth: 3,
    }]
  };
  const options = {
    cutout: '68%',
    plugins: {
      legend: {
        display: true,
        position: 'bottom' as const,
        labels: {
          boxWidth: 10,
          padding: 12,
          font: { size: 11, family: "'JetBrains Mono', monospace" },
          color: '#C8CCD6',
          generateLabels: (chart: any) => {
            const data = chart.data;
            const ds = data.datasets[0];
            const totalVal = ds.data.reduce((a: number, b: number) => a + b, 0);
            return data.labels.map((label: string, i: number) => ({
              text: `${label}  ${ds.data[i]} (${((ds.data[i] as number)/totalVal*100).toFixed(1)}%)`,
              fillStyle: ds.backgroundColor[i],
              strokeStyle: ds.backgroundColor[i],
              fontColor: '#C8CCD6',
              color: '#C8CCD6',
              lineWidth: 0,
              index: i
            }));
          }
        }
      },
      tooltip: {
        callbacks: {
          label: (c: any) => ` ${c.label}: ${c.parsed} (${(c.parsed/total*100).toFixed(1)}%)`
        }
      }
    },
    maintainAspectRatio: false
  };
  return (
    <div className="relative h-[220px] min-w-0 overflow-hidden">
      <Doughnut data={chartData} options={options} />
    </div>
  );
}

// 2. CountryMatrix
export function CountryMatrix({ data }: { data?: any[] }) {
  const PALETTE = getPalette();
  const { activeCountry } = useFilters();
  const datasets = data ? data.map(c => ({
    label: c.name,
    data: [{ x: c.activationRate, y: c.totalInteractions, r: c.name === 'Pakistan' ? 30 : c.name === 'Philippines' ? 22 : c.name === 'Malaysia' ? 16 : 10 }],
    backgroundColor: c.name === 'Pakistan' ? PALETTE.amber : c.name === 'Philippines' ? PALETTE.teal : c.name === 'Malaysia' ? PALETTE.violet : PALETTE.rose
  })) : [
    { label: 'Pakistan', data: [{ x: 28, y: 2769, r: 30 }], backgroundColor: PALETTE.amber },
    { label: 'Philippines', data: [{ x: 10.9, y: 1058, r: 22 }], backgroundColor: PALETTE.teal },
    { label: 'Malaysia', data: [{ x: 13, y: 464, r: 16 }], backgroundColor: PALETTE.violet },
    { label: 'Singapore', data: [{ x: 10, y: 0, r: 10 }], backgroundColor: PALETTE.rose },
  ];

  const filteredDatasets = activeCountry === 'All Countries' 
    ? datasets 
    : datasets.map(ds => ({
        ...ds,
        backgroundColor: ds.label === activeCountry ? ds.backgroundColor : (ds.backgroundColor as string) + '22'
      }));

  const chartData = { datasets: filteredDatasets };
  const options = {
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' as const } },
    scales: {
      x: { title: { display: true, text: 'Activation Rate (%)' }, grid: { color: PALETTE.line } },
      y: { title: { display: true, text: 'Total AI Interactions' }, grid: { color: PALETTE.line } }
    }
  };
  return (
    <div className="relative h-[340px] min-w-0 overflow-hidden">
      <Bubble data={chartData} options={options} />
    </div>
  );
}

// 3. CountryActivation
export function CountryActivation({ data }: { data?: any[] }) {
  const PALETTE = getPalette();
  const { activeCountry } = useFilters();
  const rawData = data ? data.map(c => c.activationRate) : [28, 13, 10.9, 10];
  const labels = data ? data.map(c => c.name) : ['Pakistan', 'Malaysia', 'Philippines', 'Singapore'];
  const colors = [PALETTE.amber, PALETTE.violet, PALETTE.teal, PALETTE.rose];

  const chartData = {
    labels: labels,
    datasets: [{
      data: rawData,
      backgroundColor: labels.map((l, i) => 
        activeCountry === 'All Countries' || activeCountry === l ? colors[i] : colors[i] + '22'
      ),
      barThickness: 36,
      borderRadius: 4
    }]
  };
  const options = {
    indexAxis: 'y' as const,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { 
        max: 35, 
        grid: { color: PALETTE.line },
        ticks: { callback: (value: any) => value + '%' }
      },
      y: { grid: { display: false } }
    }
  };
  return (
    <div className="relative h-[280px] min-w-0 overflow-hidden">
      <Bar data={chartData} options={options} />
    </div>
  );
}

// 4. MomTrend
export function MomTrend({ data, customLabels }: { data?: any[], customLabels?: string[] }) {
  const PALETTE = getPalette();
  const { activeCountry } = useFilters();
  
  const isCustom = customLabels !== undefined;
  const labels = isCustom ? customLabels : ['Feb 2026', 'Mar 2026'];

  const datasets = data ? data.map((c, i) => {
    if (isCustom) {
      return {
        label: c.label || 'Trend',
        data: c.values || [],
        borderColor: PALETTE.amber,
        backgroundColor: PALETTE.amber + '33',
        fill: true, tension: 0.35, borderWidth: 3, pointRadius: 6
      };
    }
    return {
      label: c.country,
      data: [c.feb, c.mar],
      borderColor: c.country === 'Pakistan' ? PALETTE.amber : c.country === 'Philippines' ? PALETTE.teal : c.country === 'Malaysia' ? PALETTE.violet : PALETTE.rose,
      backgroundColor: (c.country === 'Pakistan' ? PALETTE.amber : c.country === 'Philippines' ? PALETTE.teal : c.country === 'Malaysia' ? PALETTE.violet : PALETTE.rose) + '33',
      fill: true, tension: 0.35, borderWidth: 3, pointRadius: 6
    };
  }) : [
    { label: 'Pakistan', data: [711, 2058], borderColor: PALETTE.amber, backgroundColor: PALETTE.amber + '33', fill: true, tension: 0.35, borderWidth: 3, pointRadius: 6 },
    { label: 'Philippines', data: [316, 742], borderColor: PALETTE.teal, backgroundColor: PALETTE.teal + '33', fill: true, tension: 0.35, borderWidth: 3, pointRadius: 6 },
    { label: 'Malaysia', data: [83, 381], borderColor: PALETTE.violet, backgroundColor: PALETTE.violet + '33', fill: true, tension: 0.35, borderWidth: 3, pointRadius: 6 },
    { label: 'Singapore', data: [0, 0], borderColor: PALETTE.rose, backgroundColor: PALETTE.rose + '33', fill: true, tension: 0.35, borderWidth: 3, pointRadius: 6 },
  ];

  const filteredDatasets = activeCountry === 'All Countries' || isCustom
    ? datasets 
    : datasets.map(ds => ({
        ...ds,
        borderColor: ds.label === activeCountry ? ds.borderColor : (ds.borderColor as string) + '22',
        backgroundColor: ds.label === activeCountry ? ds.backgroundColor : 'transparent',
        borderWidth: ds.label === activeCountry ? 3 : 1,
        pointRadius: ds.label === activeCountry ? 6 : 0,
      }));

  const chartData = {
    labels: labels,
    datasets: filteredDatasets
  };
  const options = {
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' as const } },
    scales: {
      x: { grid: { color: PALETTE.line } },
      y: { title: { display: true, text: isCustom ? 'Users' : 'AI Interactions' }, grid: { color: PALETTE.line } }
    }
  };
  return (
    <div className="relative h-[340px] min-w-0 overflow-hidden">
      <Line data={chartData} options={options} />
    </div>
  );
}

// 5. AppMix
export function AppMix({ data }: { data?: any[] }) {
  const PALETTE = getPalette();
  
  // Accept generic array of {record_type, approx_active_users} objects
  let displayData = data || [];
  if (displayData.length === 0) {
    displayData = [
      { record_type: 'gemini_for_workspace', approx_active_users: 3855 },
      { record_type: 'sheets', approx_active_users: 6 },
      { record_type: 'gmail', approx_active_users: 5 },
      { record_type: 'drive', approx_active_users: 1 },
      { record_type: 'meet', approx_active_users: 1 }
    ];
  }

  // Take top 6
  const topApps = [...displayData]
    .sort((a, b) => (b.approx_active_users || 0) - (a.approx_active_users || 0))
    .slice(0, 6);

  const rawData = topApps.map(d => Number(d.approx_active_users) || 0);
  const total = rawData.reduce((a, b) => a + b, 0);
  
  const formatLabel = (str: string) => {
    return str.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };
  
  const labels = topApps.map(d => formatLabel(d.record_type));

  const bgColors = [PALETTE.amber, PALETTE.teal, PALETTE.rose, PALETTE.violet, PALETTE.green, PALETTE.muted];

  const chartData = {
    labels: labels,
    datasets: [{
      data: rawData,
      backgroundColor: labels.map((_, i) => bgColors[i % bgColors.length]),
      borderColor: PALETTE.ink,
      borderWidth: 2,
    }]
  };
  const options = {
    cutout: '62%',
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' as const, labels: { font: { size: 11 } } },
      tooltip: {
        callbacks: {
          label: function(context: any) {
            const value = context.raw;
            const pct = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
            return `${context.label}: ${value} (${pct}%)`;
          }
        }
      }
    }
  };
  return (
    <div className="relative h-[280px] min-w-0 overflow-hidden">
      <Doughnut data={chartData} options={options} />
    </div>
  );
}

// 6. Movers
export function Movers({ data }: { data?: any[] }) {
  const PALETTE = getPalette();
  const chartData = {
    labels: data ? data.map(d => d.org) : ['Org Alpha', 'Org Beta', 'Org Gamma', 'Org Delta', 'Org Epsilon', 'Org Zeta', 'Org Eta', 'Org Theta', 'Org Iota', 'Org Kappa'],
    datasets: [{
      data: data ? data.map(d => d.delta) : [24, 18, 15, 8, 4, -2, -5, -9, -14, -21],
      backgroundColor: function(context: any) {
        const value = context.raw || 0;
        return value < 0 ? PALETTE.rose : PALETTE.green;
      },
      borderRadius: 3,
    }]
  };
  const options = {
    indexAxis: 'y' as const,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { title: { display: true, text: 'Δ Interactions (Mar − Feb)' }, grid: { color: PALETTE.line } },
      y: { grid: { display: false } }
    }
  };
  return (
    <div className="relative h-[340px] min-w-0 overflow-hidden">
      <Bar data={chartData} options={options} />
    </div>
  );
}

// 7. Heatmap
export function Heatmap({ data }: { data?: Record<string, any> }) {
  const PALETTE = getPalette();
  const { activeCountry } = useFilters();
  const labels = ['Pakistan', 'Philippines', 'Malaysia', 'Singapore'];
  const apps = ['geminiApp', 'sheets', 'gmail', 'drive', 'meet'];
  const appLabels = ['Gemini', 'Sheets', 'Gmail', 'Drive', 'Meet'];
  
  const datasets = apps.map((app, i) => ({
    label: appLabels[i],
    data: labels.map(l => (data && data[l]) ? data[l][app] : 0.1),
    backgroundColor: i === 0 ? PALETTE.amber : i === 1 ? PALETTE.teal : i === 2 ? PALETTE.rose : i === 3 ? PALETTE.violet : PALETTE.green
  }));

  const chartData = {
    labels: labels,
    datasets: datasets.map(ds => ({
      ...ds,
      data: ds.data.map((v, i) => 
        activeCountry === 'All Countries' || activeCountry === labels[i] ? v : 0
      )
    }))
  };
  const options = {
    indexAxis: 'y' as const,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' as const } },
    scales: {
      x: { 
        type: 'logarithmic' as const, 
        stacked: true, 
        title: { display: true, text: 'Interactions (log scale)' }, 
        grid: { color: PALETTE.line } 
      },
      y: { stacked: true, grid: { display: false } }
    }
  };
  return (
    <div className="relative h-[280px] min-w-0 overflow-hidden">
      <Bar data={chartData} options={options} />
    </div>
  );
}
