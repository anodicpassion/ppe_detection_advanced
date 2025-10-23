'use client';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { io } from 'socket.io-client';
import { 
  Play, Pause, Upload, Camera, AlertCircle, CheckCircle, XCircle, 
  Clock, Zap, Trash2, Plus, Video, Users, Shield, Activity,
  TrendingUp, Eye, Settings, BarChart3, AlertTriangle
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useToasts } from '../components/ToastProvider.jsx';

export default function ImprovedDashboard() {
  const { addToast } = useToasts();
  const [connected, setConnected] = useState(false);
  const [statusText, setStatusText] = useState('Disconnected');
  const [statusState, setStatusState] = useState('disconnected');
  const [detectionRunning, setDetectionRunning] = useState(false);
  const [stats, setStats] = useState({});
  const [conf, setConf] = useState(0.5);
  const [iou, setIou] = useState(0.5);
  const [alerts, setAlerts] = useState([]);
  const [currentFrame, setCurrentFrame] = useState(null);
  const [speedMode, setSpeedMode] = useState('balanced');
  const [activeView, setActiveView] = useState('dashboard');

  const socket = useMemo(() => {
    const socketInstance = io('http://127.0.0.1:5500', {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 20000,
      forceNew: true,
    });
    return socketInstance;
  }, []);

  useEffect(() => {
    socket.on('connect', () => {
      setConnected(true);
      setStatusText('Connected');
      setStatusState('connected');
      addToast({ type: 'success', title: 'Connected', message: 'Backend connected successfully' });
    });

    socket.on('disconnect', () => {
      setConnected(false);
      setStatusText('Disconnected');
      setStatusState('disconnected');
      setDetectionRunning(false);
    });

    socket.on('frame', (data) => {
      setCurrentFrame(data.image);
    });

    socket.on('stats', (data) => {
      setStats(data);
    });

    socket.on('violation', (violation) => {
      setAlerts(prev => [{
        type: 'Safety Violation',
        message: `Person ID ${violation.person_id}: ${violation.violations?.join(', ') || 'Violation detected'}`,
        timestamp: Date.now()
      }, ...prev.slice(0, 9)]);
    });

    socket.on('detection_stopped', () => {
      setDetectionRunning(false);
      addToast({ type: 'info', title: 'Detection stopped', message: 'Processing completed' });
    });

    return () => {
      socket.disconnect();
    };
  }, [socket, addToast]);

  const handleStartDetection = useCallback(() => {
    if (connected) {
      socket.emit('start_detection', { 
        input_path: 0, 
        conf: conf, 
        iou: iou,
        speed_mode: speedMode,
      });
      setDetectionRunning(true);
      addToast({ type: 'success', title: 'Detection started', message: 'Real-time monitoring active' });
    }
  }, [connected, socket, conf, iou, speedMode, addToast]);

  const handleStopDetection = useCallback(() => {
    if (connected) {
      socket.emit('stop_detection');
      setDetectionRunning(false);
      addToast({ type: 'info', title: 'Detection stopped', message: 'Monitoring paused' });
    }
  }, [connected, socket, addToast]);

  const handleVideoUpload = useCallback(async (file) => {
    if (!connected) {
      addToast({ type: 'error', title: 'Upload failed', message: 'Not connected to backend' });
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        addToast({ type: 'success', title: 'Upload complete', message: file.name });
        
        if (result.success && result.file_path) {
          socket.emit('start_detection', { 
            input_path: result.file_path, 
            conf: conf, 
            iou: iou,
            speed_mode: speedMode,
          });
          setDetectionRunning(true);
        }
      }
    } catch (error) {
      addToast({ type: 'error', title: 'Upload error', message: String(error).slice(0, 120) });
    }
  }, [connected, socket, conf, iou, speedMode, addToast]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <Navbar />
      
      {/* Modern Header */}
      <div className="px-6 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white mb-2">
                PPE Safety Monitor
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-lg">
                Real-time AI-powered workplace safety compliance monitoring
              </p>
            </div>
            
            <div className="flex items-center gap-4 mt-4 lg:mt-0">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${
                statusState === 'connected' 
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' 
                  : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
              }`}>
                {statusState === 'connected' ? <CheckCircle size={16} /> : <XCircle size={16} />}
                {statusText}
              </div>
              
              <button
                onClick={detectionRunning ? handleStopDetection : handleStartDetection}
                disabled={!connected}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all ${
                  detectionRunning
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50'
                }`}
              >
                {detectionRunning ? <Pause size={18} /> : <Play size={18} />}
                {detectionRunning ? 'Stop Monitoring' : 'Start Monitoring'}
              </button>
            </div>
          </div>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              icon={<Users className="text-blue-500" size={24} />}
              title="Active Workers"
              value={(stats?.safe_persons || 0) + (stats?.unsafe_persons || 0)}
              subtitle="Currently detected"
              color="blue"
            />
            <StatCard
              icon={<Shield className="text-green-500" size={24} />}
              title="Compliant"
              value={stats?.safe_persons || 0}
              subtitle="Following safety protocols"
              color="green"
            />
            <StatCard
              icon={<AlertTriangle className="text-red-500" size={24} />}
              title="Violations"
              value={stats?.unsafe_persons || 0}
              subtitle="Require attention"
              color="red"
            />
            <StatCard
              icon={<Activity className="text-purple-500" size={24} />}
              title="Performance"
              value={`${stats?.fps || 0} FPS`}
              subtitle="Processing speed"
              color="purple"
            />
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            {/* Video Feed - Takes 2/3 width */}
            <div className="xl:col-span-2">
              <VideoFeedCard 
                currentFrame={currentFrame}
                detectionRunning={detectionRunning}
                connected={connected}
                onVideoUpload={handleVideoUpload}
                stats={stats}
              />
            </div>

            {/* Right Sidebar */}
            <div className="space-y-6">
              {/* PPE Compliance */}
              <PPEComplianceCard stats={stats} />
              
              {/* Recent Alerts */}
              <AlertsCard alerts={alerts} />
              
              {/* Quick Actions */}
              <QuickActionsCard 
                speedMode={speedMode}
                setSpeedMode={setSpeedMode}
                conf={conf}
                setConf={setConf}
                iou={iou}
                setIou={setIou}
              />
            </div>
          </div>

          {/* Bottom Section - Analytics */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <AnalyticsCard />
            <ComplianceHistoryCard />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, title, value, subtitle, color }) {
  const colorClasses = {
    blue: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
    green: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
    red: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
    purple: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800'
  };

  return (
    <div className={`p-6 rounded-2xl border ${colorClasses[color]} backdrop-blur-sm`}>
      <div className="flex items-center justify-between mb-4">
        {icon}
        <TrendingUp size={16} className="text-slate-400" />
      </div>
      <div className="space-y-1">
        <div className="text-2xl font-bold text-slate-900 dark:text-white">{value}</div>
        <div className="text-sm font-medium text-slate-700 dark:text-slate-300">{title}</div>
        <div className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</div>
      </div>
    </div>
  );
}

function VideoFeedCard({ currentFrame, detectionRunning, connected, onVideoUpload, stats }) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      onVideoUpload(files[0]);
    }
  }, [onVideoUpload]);

  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-slate-900 dark:text-white flex items-center gap-3">
          <Camera className="text-blue-500" size={24} />
          Live Detection Feed
        </h3>
        {detectionRunning && (
          <div className="flex items-center gap-2 px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-sm font-medium">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            Live
          </div>
        )}
      </div>

      <div 
        className={`relative bg-slate-100 dark:bg-slate-800 rounded-xl border-2 border-dashed transition-colors ${
          isDragOver ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-300 dark:border-slate-600'
        }`}
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={(e) => { e.preventDefault(); setIsDragOver(false); }}
        onDrop={handleDrop}
      >
        {currentFrame ? (
          <div className="relative">
            <img 
              src={`data:image/jpeg;base64,${currentFrame}`} 
              alt="Live Video Feed" 
              className="w-full rounded-lg"
              style={{ maxHeight: '500px', objectFit: 'contain' }}
            />
            {detectionRunning && (
              <div className="absolute top-4 left-4 bg-black/70 text-white px-3 py-1 rounded-full text-sm font-medium">
                Processing: {stats?.fps || 0} FPS
              </div>
            )}
          </div>
        ) : (
          <div className="p-12 text-center">
            <Camera size={64} className="mx-auto text-slate-400 mb-4" />
            <h4 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
              {connected ? 'Ready for Detection' : 'Waiting for Connection'}
            </h4>
            <p className="text-slate-500 dark:text-slate-400 mb-6">
              {connected 
                ? 'Start monitoring or drag & drop a video file to analyze'
                : 'Connect to backend to begin safety monitoring'
              }
            </p>
            
            {connected && (
              <div className="flex items-center justify-center gap-4">
                <label className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg cursor-pointer transition-colors">
                  <Upload size={18} />
                  Upload Video
                  <input 
                    type="file" 
                    accept="video/*,image/*" 
                    onChange={(e) => e.target.files?.[0] && onVideoUpload(e.target.files[0])}
                    className="hidden" 
                  />
                </label>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function PPEComplianceCard({ stats }) {
  const ppeItems = [
    { name: 'Helmets', count: stats?.helmet_count || 0, icon: '🪖' },
    { name: 'Safety Vests', count: stats?.vest_count || 0, icon: '🦺' },
    { name: 'Masks', count: stats?.mask_count || 0, icon: '😷' },
    { name: 'Gloves', count: stats?.gloves_count || 0, icon: '🧤' }
  ];

  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
        <Shield className="text-green-500" size={20} />
        PPE Compliance
      </h3>
      
      <div className="space-y-3">
        {ppeItems.map((item, index) => (
          <div key={index} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
            <div className="flex items-center gap-3">
              <span className="text-lg">{item.icon}</span>
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{item.name}</span>
            </div>
            <span className="text-lg font-bold text-green-600 dark:text-green-400">{item.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AlertsCard({ alerts }) {
  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
        <AlertCircle className="text-red-500" size={20} />
        Recent Alerts
      </h3>
      
      <div className="space-y-3 max-h-64 overflow-y-auto">
        {alerts && alerts.length > 0 ? (
          alerts.slice(0, 5).map((alert, index) => (
            <div key={index} className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
              <AlertTriangle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-red-800 dark:text-red-200 truncate">
                  {alert.type}
                </div>
                <div className="text-xs text-red-600 dark:text-red-300 mt-1">
                  {alert.message}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8">
            <CheckCircle size={32} className="mx-auto mb-3 text-green-500" />
            <p className="text-sm text-slate-600 dark:text-slate-400">All workers compliant</p>
          </div>
        )}
      </div>
    </div>
  );
}

function QuickActionsCard({ speedMode, setSpeedMode, conf, setConf, iou, setIou }) {
  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
        <Settings className="text-slate-500" size={20} />
        Detection Settings
      </h3>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Speed Mode
          </label>
          <select 
            value={speedMode} 
            onChange={(e) => setSpeedMode(e.target.value)}
            className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm"
          >
            <option value="fast">🚀 Fast</option>
            <option value="balanced">⚖️ Balanced</option>
            <option value="accurate">🎯 Accurate</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Confidence: {conf.toFixed(2)}
          </label>
          <input 
            type="range" 
            min="0.1" 
            max="0.9" 
            step="0.05" 
            value={conf}
            onChange={(e) => setConf(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            IoU Threshold: {iou.toFixed(2)}
          </label>
          <input 
            type="range" 
            min="0.1" 
            max="0.9" 
            step="0.05" 
            value={iou}
            onChange={(e) => setIou(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}

function AnalyticsCard() {
  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
        <BarChart3 className="text-blue-500" size={20} />
        Safety Analytics
      </h3>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">98%</div>
          <div className="text-xs text-slate-600 dark:text-slate-400">Compliance Rate</div>
        </div>
        <div className="text-center p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">24/7</div>
          <div className="text-xs text-slate-600 dark:text-slate-400">Monitoring</div>
        </div>
      </div>
    </div>
  );
}

function ComplianceHistoryCard() {
  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
        <Eye className="text-purple-500" size={20} />
        Compliance History
      </h3>
      
      <div className="space-y-3">
        <div className="flex justify-between items-center text-sm">
          <span className="text-slate-600 dark:text-slate-400">Today</span>
          <span className="font-medium text-green-600 dark:text-green-400">100% Compliant</span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-slate-600 dark:text-slate-400">Yesterday</span>
          <span className="font-medium text-green-600 dark:text-green-400">98% Compliant</span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-slate-600 dark:text-slate-400">This Week</span>
          <span className="font-medium text-green-600 dark:text-green-400">97% Compliant</span>
        </div>
      </div>
    </div>
  );
}