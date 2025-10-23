'use client';
import { Line } from 'react-chartjs-2';
import { BarChart3, TrendingUp, TrendingDown, Activity } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function TrendsChart() {
  // Sample data - replace with real data from your backend
  const data = {
    labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'],
    datasets: [
      {
        label: 'Safe Workers',
        data: [12, 15, 18, 22, 25, 20, 16],
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgb(34, 197, 94)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8,
      },
      {
        label: 'Unsafe Workers',
        data: [3, 2, 1, 0, 1, 2, 1],
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgb(239, 68, 68)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8,
      },
      {
        label: 'Total Detections',
        data: [15, 17, 19, 22, 26, 22, 17],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: false,
        tension: 0.4,
        pointBackgroundColor: 'rgb(59, 130, 246)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        borderDash: [5, 5],
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          usePointStyle: true,
          padding: 20,
          font: {
            size: 12,
            weight: '600',
          },
          color: 'rgb(71, 85, 105)',
        },
      },
      title: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        titleColor: 'rgb(248, 250, 252)',
        bodyColor: 'rgb(248, 250, 252)',
        borderColor: 'rgba(59, 130, 246, 0.3)',
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: true,
        padding: 12,
        titleFont: {
          size: 14,
          weight: '600',
        },
        bodyFont: {
          size: 13,
        },
      },
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(148, 163, 184, 0.1)',
          drawBorder: false,
        },
        ticks: {
          color: 'rgb(100, 116, 139)',
          font: {
            size: 11,
            weight: '500',
          },
        },
      },
      y: {
        grid: {
          color: 'rgba(148, 163, 184, 0.1)',
          drawBorder: false,
        },
        ticks: {
          color: 'rgb(100, 116, 139)',
          font: {
            size: 11,
            weight: '500',
          },
          stepSize: 5,
        },
        beginAtZero: true,
      },
    },
    interaction: {
      intersect: false,
      mode: 'index',
    },
    elements: {
      point: {
        hoverBackgroundColor: 'rgba(59, 130, 246, 0.8)',
      },
    },
  };

  const summaryStats = [
    { label: 'Peak Safety', value: '25', icon: TrendingUp, color: 'text-green-600', bgColor: 'bg-green-50 dark:bg-green-900/20' },
    { label: 'Lowest Risk', value: '0', icon: TrendingDown, color: 'text-blue-600', bgColor: 'bg-blue-50 dark:bg-blue-900/20' },
    { label: 'Avg Compliance', value: '92%', icon: Activity, color: 'text-purple-600', bgColor: 'bg-purple-50 dark:bg-purple-900/20' },
  ];

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Detection Trends</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">24-hour PPE compliance overview</p>
        </div>
        <div className="flex items-center gap-2">
          <BarChart3 size={20} className="text-blue-500" />
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Live Data</span>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {summaryStats.map((stat, index) => {
          const IconComponent = stat.icon;
          return (
            <div key={index} className={`p-3 rounded-lg ${stat.bgColor}`}>
              <div className="flex items-center gap-2">
                <IconComponent size={16} className={stat.color} />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{stat.label}</span>
              </div>
              <div className={`text-lg font-bold ${stat.color} mt-1`}>{stat.value}</div>
            </div>
          );
        })}
      </div>

      {/* Chart */}
      <div className="h-80">
        <Line data={data} options={options} />
      </div>

      {/* Chart Legend */}
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
          <span>Safe Workers</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span>Unsafe Workers</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500 border-2 border-dashed"></div>
          <span>Total Detections</span>
        </div>
      </div>
    </div>
  );
}

