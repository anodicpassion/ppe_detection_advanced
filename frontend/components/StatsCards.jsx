import { Users, Shield, AlertTriangle, Zap, ArrowUpRight, ArrowDownRight, Sparkles } from 'lucide-react';

export default function StatsCards({ stats }) {
  const items = [
    { 
      key: 'total_persons',
      label: 'Total Persons', 
      value: stats?.total_persons ?? 0,
      delta: stats?.total_delta,
      icon: Users,
      color: 'from-blue-500 to-blue-600',
      glow: 'shadow-blue-500/30',
      bgColor: 'bg-blue-50 dark:bg-blue-900/20'
    },
    { 
      key: 'safe_persons',
      label: 'Safe Workers', 
      value: stats?.safe_persons ?? 0,
      delta: stats?.safe_delta,
      icon: Shield,
      color: 'from-green-500 to-green-600',
      glow: 'shadow-green-500/30',
      bgColor: 'bg-green-50 dark:bg-green-900/20'
    },
    { 
      key: 'unsafe_persons',
      label: 'Unsafe Workers', 
      value: stats?.unsafe_persons ?? 0,
      delta: stats?.unsafe_delta,
      icon: AlertTriangle,
      color: 'from-red-500 to-red-600',
      glow: 'shadow-red-500/30',
      bgColor: 'bg-red-50 dark:bg-red-900/20'
    },
    { 
      key: 'fps',
      label: 'Detection FPS', 
      value: (stats?.fps ?? 0).toFixed(1),
      delta: stats?.fps_delta,
      icon: Zap,
      color: 'from-purple-500 to-purple-600',
      glow: 'shadow-purple-500/30',
      bgColor: 'bg-purple-50 dark:bg-purple-900/20'
    },
  ];
  
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
      {items.map((item) => {
        const IconComponent = item.icon;
        const delta = typeof item.delta === 'number' ? item.delta : null;
        const deltaPositive = delta !== null ? delta >= 0 : null;
        return (
          <div key={item.label} className="relative group">
            {/* Glow accent */}
            <div className={`absolute -inset-0.5 bg-gradient-to-r ${item.color} rounded-2xl opacity-0 group-hover:opacity-100 blur transition duration-500`}></div>
            <div className="card p-6 relative">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl ${item.bgColor} flex items-center justify-center shadow-md`}> 
                  <IconComponent className={`w-6 h-6 bg-gradient-to-r ${item.color} bg-clip-text text-transparent`} />
                </div>
                <div className="text-right">
                  <div className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">{item.value}</div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">{item.label}</div>
                </div>
              </div>
              {/* Trend badge */}
              {delta !== null && (
                <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${deltaPositive ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'}`}>
                  {deltaPositive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                  {Math.abs(delta)}%
                </div>
              )}
              {/* Progress accent */}
              <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2 mt-4 overflow-hidden">
                <div 
                  className={`h-2 bg-gradient-to-r ${item.color} rounded-full transition-all duration-700`} 
                  style={{ width: `${Math.min(Number(item.value) || 0, 100)}%` }}
                ></div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

