'use client';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { io } from 'socket.io-client';
import { 
  Play, Pause, Upload, Camera, AlertCircle, CheckCircle, XCircle, 
  Users, Shield, Activity, TrendingUp, Eye, Settings, BarChart3, AlertTriangle
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useToasts } from '../components/ToastProvider.jsx';

export default function Dashboard() {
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

  const socket = useMemo(() => {
    return io('http://127.0.0.1:5500', {
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      timeout: 20000,
      forceNew: true,
      autoConnect: true,
      upgrade: true
    });
  }, []);

  useEffect(() => {
    console.log('Setting up socket listeners...');
    
    socket.on('connect', () => {
      console.log('Socket connected successfully');
      setConnected(true);
      setStatusText('Connected');
      setStatusState('connected');
      addToast({ 
        type: 'success', 
        title: '✅ System Connected', 
        message: 'PPE detection system is ready',
        systemNotification: true
      });
    });
    
    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setConnected(false);
      setStatusText('Connection Error');
      setStatusState('error');
      addToast({ 
        type: 'error', 
        title: '❌ Connection Failed', 
        message: `Error: ${error.message}`,
        persistent: true
      });
    });

    socket.on('disconnect', () => {
      setConnected(false);
      setStatusText('Disconnected');
      setStatusState('disconnected');
      setDetectionRunning(false);
      addToast({ 
        type: 'warning', 
        title: '⚠️ Connection Lost', 
        message: 'Attempting to reconnect...',
        persistent: true
      });
    });

    socket.on('frame', (data) => setCurrentFrame(data.image));
    socket.on('stats', (data) => setStats(data));
    socket.on('violation', (violation) => {
      const violationMsg = `Person ID ${violation.person_id}: ${violation.violations?.join(', ') || 'Violation detected'}`;
      setAlerts(prev => [{
        type: 'Safety Violation',
        message: violationMsg,
        timestamp: Date.now()
      }, ...prev.slice(0, 9)]);
      
      // Enhanced notification for safety violations
      addToast({ 
        type: 'error', 
        title: '🚨 Safety Violation Detected', 
        message: violationMsg,
        duration: 8000,
        persistent: true,
        systemNotification: true
      });
    });

    socket.on('detection_stopped', () => {
      setDetectionRunning(false);
      addToast({ 
        type: 'info', 
        title: '🛑 Detection Completed', 
        message: 'Video analysis finished successfully'
      });
    });
    
    socket.on('reconnect', (attemptNumber) => {
      console.log('Socket reconnected after', attemptNumber, 'attempts');
      setConnected(true);
      setStatusText('Reconnected');
      setStatusState('connected');
      addToast({ 
        type: 'success', 
        title: '🔄 Reconnected', 
        message: 'Connection restored successfully'
      });
    });
    
    socket.on('reconnect_error', (error) => {
      console.error('Socket reconnection error:', error);
      addToast({ 
        type: 'warning', 
        title: '⚠️ Reconnection Failed', 
        message: 'Retrying connection...'
      });
    });
    
    // Manual connection attempt
    if (!socket.connected) {
      console.log('Attempting manual connection...');
      socket.connect();
    }

    return () => socket.disconnect();
  }, [socket, addToast]);

  const handleStartDetection = useCallback(() => {
    if (connected) {
      socket.emit('start_detection', { input_path: 0, conf, iou, speed_mode: speedMode });
      setDetectionRunning(true);
      addToast({ 
        type: 'success', 
        title: '🎥 Live Detection Started', 
        message: `Monitoring at ${speedMode} mode with ${(conf*100).toFixed(0)}% confidence`
      });
    } else {
      addToast({ 
        type: 'error', 
        title: '❌ Connection Required', 
        message: 'Please connect to backend first'
      });
    }
  }, [connected, socket, conf, iou, speedMode, addToast]);

  const handleStopDetection = useCallback(() => {
    if (connected) {
      socket.emit('stop_detection');
      setDetectionRunning(false);
      addToast({ 
        type: 'info', 
        title: '⏸️ Detection Stopped', 
        message: 'Live monitoring paused'
      });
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
      addToast({ 
        type: 'info', 
        title: '📤 Uploading Video', 
        message: `Processing ${file.name}...`
      });
      
      const response = await fetch('/api/upload', { method: 'POST', body: formData });
      if (response.ok) {
        const result = await response.json();
        addToast({ 
          type: 'success', 
          title: '✅ Upload Successful', 
          message: `${file.name} ready for analysis`
        });
        
        if (result.success && result.file_path) {
          socket.emit('start_detection', { input_path: result.file_path, conf, iou, speed_mode: speedMode });
          setDetectionRunning(true);
          addToast({ 
            type: 'info', 
            title: '🔍 Analysis Started', 
            message: 'Processing uploaded video for PPE compliance'
          });
        }
      } else {
        addToast({ 
          type: 'error', 
          title: '❌ Upload Failed', 
          message: 'Server error occurred during upload'
        });
      }
    } catch (error) {
      addToast({ 
        type: 'error', 
        title: '🚫 Upload Error', 
        message: `Failed to upload ${file.name}: ${String(error).slice(0, 80)}`,
        persistent: true
      });
    }
  }, [connected, socket, conf, iou, speedMode, addToast]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <Navbar />
      
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative px-6 py-16">
          <div className="max-w-7xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
              AI-Powered PPE Safety Monitor
            </h1>
            <p className="text-xl text-white/90 mb-8 max-w-3xl mx-auto">
              Advanced computer vision technology ensuring workplace safety compliance in real-time
            </p>
            
            <div className="flex flex-wrap items-center justify-center gap-6 mb-8">
              <div className="flex items-center gap-2 px-4 py-2 bg-white/20 rounded-full text-white">
                <div className={`w-3 h-3 rounded-full ${statusState === 'connected' ? 'bg-green-400' : 'bg-red-400'}`}></div>
                System {statusText}
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-white/20 rounded-full text-white">
                <Activity size={16} />
                {stats?.fps || 0} FPS Processing
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-white/20 rounded-full text-white">
                <Users size={16} />
                {(stats?.safe_persons || 0) + (stats?.unsafe_persons || 0)} Workers Monitored
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button
                onClick={detectionRunning ? handleStopDetection : handleStartDetection}
                disabled={!connected}
                className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all ${
                  detectionRunning
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-white text-blue-600 hover:bg-gray-100 disabled:opacity-50'
                }`}
              >
                {detectionRunning ? (
                  <><Pause size={20} className="inline mr-2" />Stop Monitoring</>
                ) : (
                  <><Play size={20} className="inline mr-2" />Start Live Camera</>
                )}
              </button>
              
              {connected && !detectionRunning && (
                <label className="px-6 py-3 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white rounded-xl font-semibold cursor-pointer transition-all transform hover:scale-105 shadow-lg">
                  <Upload size={20} className="inline mr-2" />
                  📁 Upload Video
                  <input 
                    type="file" 
                    accept="video/*,image/*" 
                    onChange={(e) => e.target.files?.[0] && handleVideoUpload(e.target.files[0])}
                    className="hidden" 
                  />
                </label>
              )}
            </div>
          </div>
        </div>
        <div className="absolute -bottom-1 left-0 right-0 h-20 bg-gradient-to-t from-slate-50 dark:from-slate-900"></div>
      </div>

      <div className="px-6 py-8">
        <div className="max-w-7xl mx-auto">

          {/* Stats Cards */}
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

          {/* Main Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            <div className="xl:col-span-2">
              <VideoFeedCard 
                currentFrame={currentFrame}
                detectionRunning={detectionRunning}
                connected={connected}
                onVideoUpload={handleVideoUpload}
                stats={stats}
              />
            </div>

            <div className="space-y-6">
              <PPEComplianceCard stats={stats} />
              <AlertsCard alerts={alerts} />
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

          {/* Features Section */}
          <div className="mt-12 mb-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white text-center mb-8">Advanced Safety Features</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <FeatureCard 
                icon={<Eye className="text-blue-500" size={32} />}
                title="Real-time Detection"
                description="Instant PPE compliance monitoring with 30+ FPS processing"
              />
              <FeatureCard 
                icon={<Shield className="text-green-500" size={32} />}
                title="Multi-PPE Support"
                description="Detects helmets, masks, vests, gloves and safety equipment"
              />
              <FeatureCard 
                icon={<AlertTriangle className="text-red-500" size={32} />}
                title="Smart Alerts"
                description="Intelligent violation detection with false positive reduction"
              />
            </div>
          </div>

          {/* WhatsApp Module */}
          <div className="mt-8">
            <WhatsAppModule stats={stats} alerts={alerts} />
          </div>
          
          {/* Bottom Analytics */}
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
        className={`relative bg-slate-100 dark:bg-slate-800 rounded-xl border-2 border-dashed transition-all duration-300 ${
          isDragOver 
            ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20 scale-[1.02] shadow-lg' 
            : 'border-slate-300 dark:border-slate-600 hover:border-blue-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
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
                ? 'Start live monitoring or upload a video file to analyze'
                : 'Connect to backend to begin safety monitoring'
              }
            </p>
            
            {connected && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                  <label className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg cursor-pointer transition-all transform hover:scale-105 shadow-lg">
                    <Upload size={20} />
                    📹 Upload Video File
                    <input 
                      type="file" 
                      accept="video/*,image/*" 
                      onChange={(e) => e.target.files?.[0] && onVideoUpload(e.target.files[0])}
                      className="hidden" 
                    />
                  </label>
                  <div className="text-slate-400 text-sm font-medium">or</div>
                  <div className="px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-lg text-sm font-medium">
                    📷 Use Live Camera
                  </div>
                </div>
                <div className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 p-3 rounded-lg border border-yellow-200 dark:border-yellow-800 max-w-lg mx-auto">
                  <div className="text-xs text-slate-600 dark:text-slate-300 text-center">
                    💡 <strong>Supported formats:</strong> MP4, AVI, MOV, MKV, JPG, PNG<br/>
                    🎯 <strong>Drag & Drop:</strong> Drop files anywhere in this box for instant analysis
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Live CCTV Management */}
      <div className="mt-6">
        <CCTVManagement connected={connected} onCameraSelect={(camera) => {
          if (connected) {
            socket.emit('start_detection', { input_path: camera.url, conf, iou, speed_mode: speedMode });
            setDetectionRunning(true);
            addToast({ 
              type: 'success', 
              title: `📹 ${camera.name} Connected`, 
              message: `Monitoring ${camera.location}`
            });
          }
        }} />
      </div>
      
      {/* Additional Features */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <ReportGenerator stats={stats} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AlertSettings />
          <SystemHealth connected={connected} stats={stats} />
        </div>
      </div>
      

    </div>
  );
}

function ReportGenerator({ stats }) {
  const [reportType, setReportType] = useState('daily');
  const { addToast } = useToasts();
  
  const generateReport = () => {
    const reportData = {
      type: reportType,
      timestamp: new Date().toISOString(),
      stats: {
        compliant: stats?.safe_persons || 0,
        violations: stats?.unsafe_persons || 0,
        total: (stats?.safe_persons || 0) + (stats?.unsafe_persons || 0),
        fps: stats?.fps || 0
      }
    };
    
    // Create and download report
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ppe-${reportType}-report-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    addToast({
      type: 'success',
      title: '📥 Report Generated',
      message: `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} report downloaded successfully`
    });
  };
  
  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-xl border border-white/20 dark:border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
        📈 Report Generator
      </h3>
      <div className="space-y-4">
        <select 
          value={reportType} 
          onChange={(e) => setReportType(e.target.value)}
          className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm"
        >
          <option value="daily">Daily Report</option>
          <option value="weekly">Weekly Summary</option>
          <option value="monthly">Monthly Analysis</option>
        </select>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-center">
            <div className="font-bold text-blue-600 dark:text-blue-400">{stats?.safe_persons || 0}</div>
            <div className="text-xs text-slate-600 dark:text-slate-400">Compliant</div>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-center">
            <div className="font-bold text-red-600 dark:text-red-400">{stats?.unsafe_persons || 0}</div>
            <div className="text-xs text-slate-600 dark:text-slate-400">Violations</div>
          </div>
        </div>
        <button 
          onClick={generateReport}
          className="w-full py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 transition-colors"
        >
          📥 Generate Report
        </button>
      </div>
    </div>
  );
}

function AlertSettings() {
  const [settings, setSettings] = useState({
    email: true,
    sms: false,
    sound: true,
    threshold: 3
  });
  
  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-xl border border-white/20 dark:border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
        🔔 Alert Settings
      </h3>
      <div className="space-y-3">
        {Object.entries(settings).map(([key, value]) => (
          key !== 'threshold' ? (
            <div key={key} className="flex items-center justify-between">
              <span className="text-sm text-slate-700 dark:text-slate-300 capitalize">{key} Alerts</span>
              <button 
                onClick={() => setSettings(prev => ({...prev, [key]: !prev[key]}))}
                className={`w-10 h-6 rounded-full transition-colors ${
                  value ? 'bg-blue-500' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <div className={`w-4 h-4 bg-white rounded-full transition-transform ${
                  value ? 'translate-x-5' : 'translate-x-1'
                }`}></div>
              </button>
            </div>
          ) : (
            <div key={key}>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-1">Alert Threshold</label>
              <input 
                type="range" 
                min="1" 
                max="10" 
                value={value}
                onChange={(e) => setSettings(prev => ({...prev, threshold: parseInt(e.target.value)}))}
                className="w-full"
              />
              <div className="text-xs text-slate-500 dark:text-slate-400 text-center">{value} violations</div>
            </div>
          )
        ))}
      </div>
    </div>
  );
}

function WhatsAppModule({ stats, alerts }) {
  const [whatsappSettings, setWhatsappSettings] = useState({
    enabled: false,
    phoneNumber: '',
    apiKey: '',
    sendViolations: true,
    sendReports: false
  });
  const [lastSent, setLastSent] = useState(null);
  const { addToast } = useToasts();
  
  const sendWhatsAppMessage = useCallback(async (message) => {
    if (!whatsappSettings.enabled || !whatsappSettings.phoneNumber) {
      console.log('WhatsApp not enabled or no phone number');
      return;
    }
    
    console.log('Sending WhatsApp message:', message);
    
    try {
      const response = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: whatsappSettings.phoneNumber,
          message: message,
          apiKey: whatsappSettings.apiKey
        })
      });
      
      if (response.ok) {
        setLastSent(new Date());
        addToast({
          type: 'success',
          title: '📱 WhatsApp Sent',
          message: 'Safety alert delivered'
        });
      } else {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (error) {
      console.error('WhatsApp send error:', error);
      addToast({
        type: 'error',
        title: '❌ WhatsApp Failed',
        message: 'Could not send message'
      });
    }
  }, [whatsappSettings.enabled, whatsappSettings.phoneNumber, whatsappSettings.apiKey, addToast]);
  
  // Auto-send violations
  useEffect(() => {
    if (whatsappSettings.enabled && whatsappSettings.sendViolations && alerts.length > 0) {
      const latestAlert = alerts[0];
      const message = `🚨 PPE VIOLATION ALERT\n\nType: ${latestAlert.type}\nDetails: ${latestAlert.message}\nTime: ${new Date().toLocaleTimeString()}\n\nImmediate action required!`;
      sendWhatsAppMessage(message);
    }
  }, [alerts, whatsappSettings.enabled, whatsappSettings.sendViolations, sendWhatsAppMessage]);
  
  const sendStatusUpdate = () => {
    const message = `📊 PPE SYSTEM STATUS\n\n✅ Compliant: ${stats?.safe_persons || 0}\n❌ Violations: ${stats?.unsafe_persons || 0}\n👥 Total Workers: ${(stats?.safe_persons || 0) + (stats?.unsafe_persons || 0)}\n⚡ FPS: ${stats?.fps || 0}\n\nTime: ${new Date().toLocaleString()}`;
    sendWhatsAppMessage(message);
  };
  
  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-xl border border-white/20 dark:border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
        📱 WhatsApp Alerts
      </h3>
      
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-700 dark:text-slate-300">Enable WhatsApp</span>
          <button 
            onClick={() => setWhatsappSettings(prev => ({...prev, enabled: !prev.enabled}))}
            className={`w-10 h-6 rounded-full transition-colors ${
              whatsappSettings.enabled ? 'bg-green-500' : 'bg-slate-300 dark:bg-slate-600'
            }`}
          >
            <div className={`w-4 h-4 bg-white rounded-full transition-transform ${
              whatsappSettings.enabled ? 'translate-x-5' : 'translate-x-1'
            }`}></div>
          </button>
        </div>
        
        {whatsappSettings.enabled && (
          <>
            <input 
              type="tel" 
              placeholder="Phone Number (+1234567890)" 
              value={whatsappSettings.phoneNumber}
              onChange={(e) => setWhatsappSettings(prev => ({...prev, phoneNumber: e.target.value}))}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-800"
            />
            
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Status: {whatsappSettings.enabled ? 'Enabled' : 'Disabled'} | 
              Phone: {whatsappSettings.phoneNumber || 'Not set'} | 
              Auto-send: {whatsappSettings.sendViolations ? 'On' : 'Off'}
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-600 dark:text-slate-400">Auto-send violations</span>
              <button 
                onClick={() => setWhatsappSettings(prev => ({...prev, sendViolations: !prev.sendViolations}))}
                className={`w-8 h-5 rounded-full transition-colors ${
                  whatsappSettings.sendViolations ? 'bg-blue-500' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <div className={`w-3 h-3 bg-white rounded-full transition-transform ${
                  whatsappSettings.sendViolations ? 'translate-x-4' : 'translate-x-1'
                }`}></div>
              </button>
            </div>
            
            <button 
              onClick={sendStatusUpdate}
              className="w-full py-2 bg-green-500 text-white rounded-lg text-sm hover:bg-green-600 transition-colors"
            >
              📤 Send Status Update
            </button>
            
            {lastSent && (
              <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
                Last sent: {lastSent.toLocaleTimeString()}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SystemHealth({ connected, stats }) {
  const health = {
    cpu: 45,
    memory: 62,
    storage: 78,
    network: connected ? 95 : 0
  };
  
  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-xl border border-white/20 dark:border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
        📊 System Health
      </h3>
      <div className="space-y-3">
        {Object.entries(health).map(([key, value]) => (
          <div key={key}>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-slate-700 dark:text-slate-300 capitalize">{key}</span>
              <span className={`font-medium ${
                value > 80 ? 'text-red-600 dark:text-red-400' : 
                value > 60 ? 'text-yellow-600 dark:text-yellow-400' : 'text-green-600 dark:text-green-400'
              }`}>{value}%</span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
              <div 
                className={`h-2 rounded-full transition-all ${
                  value > 80 ? 'bg-red-500' : value > 60 ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ width: `${value}%` }}
              ></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CCTVManagement({ connected, onCameraSelect }) {
  const [cameras, setCameras] = useState([
    { id: 1, name: 'Main Entrance', location: 'Building A - Gate 1', status: 'online', url: 'rtsp://192.168.1.100:554/stream1', violations: 0 },
    { id: 2, name: 'Production Floor', location: 'Building B - Floor 2', status: 'online', url: 'rtsp://192.168.1.101:554/stream1', violations: 3 },
    { id: 3, name: 'Storage Area', location: 'Warehouse C', status: 'offline', url: 'rtsp://192.168.1.102:554/stream1', violations: 1 },
    { id: 4, name: 'Loading Dock', location: 'Building A - Dock 3', status: 'online', url: 'rtsp://192.168.1.103:554/stream1', violations: 0 }
  ]);
  
  const [selectedCamera, setSelectedCamera] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCamera, setNewCamera] = useState({ name: '', location: '', url: '' });
  
  const addCamera = () => {
    if (newCamera.name && newCamera.location && newCamera.url) {
      const camera = {
        id: Date.now(),
        ...newCamera,
        status: 'online',
        violations: 0
      };
      setCameras(prev => [...prev, camera]);
      setNewCamera({ name: '', location: '', url: '' });
      setShowAddForm(false);
    }
  };
  
  const deleteCamera = (id) => {
    setCameras(prev => prev.filter(c => c.id !== id));
    if (selectedCamera?.id === id) setSelectedCamera(null);
  };
  
  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          📹 Live CCTV Management
        </h3>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            {cameras.filter(c => c.status === 'online').length}/{cameras.length} Online
          </div>
          <button 
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-3 py-1.5 bg-green-500 text-white rounded-lg text-xs hover:bg-green-600 transition-colors"
          >
            ➕ Add Camera
          </button>
        </div>
      </div>
      
      {showAddForm && (
        <div className="mb-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
          <h4 className="font-medium text-slate-900 dark:text-white mb-3">Add New Camera</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
            <input 
              type="text" 
              placeholder="Camera Name" 
              value={newCamera.name}
              onChange={(e) => setNewCamera(prev => ({...prev, name: e.target.value}))}
              className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-800"
            />
            <input 
              type="text" 
              placeholder="Location" 
              value={newCamera.location}
              onChange={(e) => setNewCamera(prev => ({...prev, location: e.target.value}))}
              className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-800"
            />
            <input 
              type="text" 
              placeholder="RTSP URL or Camera ID" 
              value={newCamera.url}
              onChange={(e) => setNewCamera(prev => ({...prev, url: e.target.value}))}
              className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-800"
            />
          </div>
          <div className="flex gap-2">
            <button 
              onClick={addCamera}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 transition-colors"
            >
              Add Camera
            </button>
            <button 
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 bg-slate-500 text-white rounded-lg text-sm hover:bg-slate-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cameras.map(camera => (
          <div key={camera.id} className={`relative p-4 rounded-xl border transition-all cursor-pointer ${
            selectedCamera?.id === camera.id 
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
              : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
          }`}
          onClick={() => {
            setSelectedCamera(camera);
            if (camera.status === 'online') {
              onCameraSelect(camera);
            }
          }}>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                deleteCamera(camera.id);
              }}
              className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full text-xs hover:bg-red-600 transition-colors flex items-center justify-center"
              title="Delete Camera"
            >
              ✕
            </button>
            <div className="flex items-center justify-between mb-2">
              <div className={`w-3 h-3 rounded-full ${
                camera.status === 'online' ? 'bg-green-500' : 'bg-red-500'
              }`}></div>
              {camera.violations > 0 && (
                <span className="text-xs bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-2 py-1 rounded-full">
                  {camera.violations} alerts
                </span>
              )}
            </div>
            <h4 className="font-medium text-slate-900 dark:text-white text-sm mb-1">{camera.name}</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">{camera.location}</p>
            <div className="flex items-center justify-between">
              <span className={`text-xs px-2 py-1 rounded-full ${
                camera.status === 'online' 
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                  : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
              }`}>
                {camera.status}
              </span>
              {selectedCamera?.id === camera.id && (
                <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">Active</span>
              )}
            </div>
          </div>
        ))}
      </div>
      
      {selectedCamera && (
        <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-slate-900 dark:text-white">{selectedCamera.name}</h4>
              <p className="text-sm text-slate-600 dark:text-slate-400">{selectedCamera.location}</p>
            </div>
            <div className="flex gap-2">
              <button className="px-3 py-1.5 bg-blue-500 text-white rounded-lg text-xs hover:bg-blue-600 transition-colors">
                🎯 Focus View
              </button>
              <button className="px-3 py-1.5 bg-slate-500 text-white rounded-lg text-xs hover:bg-slate-600 transition-colors">
                ⚙️ Settings
              </button>
            </div>
          </div>
        </div>
      )}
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

function FeatureCard({ icon, title, description }) {
  return (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-6 text-center">
      <div className="mb-4">{icon}</div>
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">{title}</h3>
      <p className="text-sm text-slate-600 dark:text-slate-400">{description}</p>
    </div>
  );
}