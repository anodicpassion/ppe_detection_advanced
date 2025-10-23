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
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Cameras state
  const [cameras, setCameras] = useState([
    { id: 'default-webcam', name: 'Webcam 0', url: 0 },
  ]);
  const [activeCameraId, setActiveCameraId] = useState('default-webcam');
  const [speedMode, setSpeedMode] = useState('balanced');
  const [useBrowserCamera, setUseBrowserCamera] = useState(false);
  const videoRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const pushIntervalRef = useRef(null);

  const socket = useMemo(() => {
    const backendUrl = 'http://127.0.0.1:5500';
    console.log('🔌 Creating Socket.IO connection to:', backendUrl);
    
    const socketInstance = io(backendUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 20000,
      // Remove explicit path to use default
      forceNew: true,
    });

    // Remove global assignment to avoid recursion/circular refs
    // window.socket = socketInstance;

    // Add immediate connection test
    socketInstance.on('connect', () => {
      console.log('✅ Socket.IO connected successfully');
    });

    socketInstance.on('connect_error', (error) => {
      console.error('❌ Socket.IO connection error:', error);
    });

    return socketInstance;
  }, []);

  useEffect(() => {
    socket.on('connect', () => {
      console.log('✅ Connected to backend');
      setConnected(true);
      setStatusText('Connected');
      setStatusState('connected');
      addToast({ type: 'success', title: 'Connected', message: 'Frontend connected to backend' });
    });

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from backend');
      setConnected(false);
      setStatusText('Disconnected');
      setStatusState('disconnected');
      setDetectionRunning(false);
      addToast({ type: 'warning', title: 'Disconnected', message: 'Lost connection to backend' });
    });

    socket.on('connect_error', (error) => {
      console.error('❌ Connection error:', error);
      setStatusText('Connection Error');
      setStatusState('disconnected');
      setConnected(false);
      addToast({ type: 'error', title: 'Connection error', message: 'Unable to reach backend' });
    });

    socket.on('reconnect', (attemptNumber) => {
      console.log('🔄 Reconnected to backend after', attemptNumber, 'attempts');
      setConnected(true);
      setStatusText('Reconnected');
      setStatusState('connected');
    });

    socket.on('reconnect_error', (error) => {
      console.error('❌ Reconnection error:', error);
      setStatusText('Reconnection Failed');
      setStatusState('disconnected');
    });

    socket.on('detection_stats', (data) => {
      console.log('📊 Received detection stats:', data);
      setStats(data);
    });

    socket.on('detection_alert', (alert) => {
      console.log('🚨 Received detection alert:', alert);
      setAlerts(prev => [alert, ...prev.slice(0, 9)]);
    });

    // Listen for the correct events from Flask backend
    socket.on('stats', (data) => {
      console.log('📊 Received stats from Flask:', data);
      setStats(data);
    });

    socket.on('violation', (violation) => {
      console.log('🚨 Received violation from Flask:', violation);
      setAlerts(prev => [{
        type: 'Violation',
        message: `Person ID ${violation.person_id}: ${violation.violations?.join(', ') || 'Safety violation detected'}`
      }, ...prev.slice(0, 9)]);
    });

    socket.on('server_info', (data) => {
      console.log('ℹ️ Server info received:', data);
    });

    // New: keep running flag in sync when backend signals completion
    socket.on('detection_stopped', () => {
      console.log('⏹️ Detection completed by backend');
      setDetectionRunning(false);
      addToast({ type: 'info', title: 'Detection stopped', message: 'Backend finished processing' });
    });

    // Test connection immediately
    if (socket.connected) {
      console.log('✅ Socket already connected');
      setConnected(true);
      setStatusText('Connected');
      setStatusState('connected');
    } else {
      console.log('⏳ Socket connecting...');
      setStatusText('Connecting...');
      setStatusState('connecting');
    }

    return () => {
      console.log('🧹 Cleaning up socket connection');
      socket.off('detection_stopped');
      socket.off('connect');
      socket.off('disconnect');
      socket.off('connect_error');
      socket.disconnect();
    };
  }, [socket]);

  const handleStartDetection = useCallback((inputPath = 0) => {
    if (connected) {
      if (useBrowserCamera) {
        // Start external stream and begin pushing frames from browser
        const startExternal = async () => {
          try {
            if (!mediaStreamRef.current) {
              await startBrowserCamera();
            }
            await fetch('http://127.0.0.1:5500/stream/start', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ conf: conf, iou: iou, speed_mode: speedMode }),
            });
            setDetectionRunning(true);
            addToast({ type: 'success', title: 'Detection started', message: 'Streaming browser camera to backend' });
          } catch (e) {
            console.error('Failed to start external stream:', e);
            addToast({ type: 'error', title: 'Failed to start', message: 'Could not start external stream' });
          }
        };
        startExternal();
        return;
      }
      console.log('🚀 Starting detection with input:', inputPath);
      socket.emit('start_detection', { 
        input_path: inputPath, 
        conf: conf, 
        iou: iou,
        speed_mode: speedMode,
      });
      setDetectionRunning(true);
      addToast({ type: 'success', title: 'Detection started', message: `Input: ${String(inputPath).slice(0, 64)}` });
    }
  }, [connected, socket, conf, iou, speedMode, useBrowserCamera]);

  const handleStopDetection = useCallback(() => {
    if (!connected) return;
    if (useBrowserCamera) {
      fetch('http://127.0.0.1:5500/stream/stop', { method: 'POST' }).catch(() => {});
      setDetectionRunning(false);
      addToast({ type: 'info', title: 'Detection stopped', message: 'External stream stopped' });
      return;
    }
    socket.emit('stop_detection');
    setDetectionRunning(false);
    addToast({ type: 'info', title: 'Detection stopped', message: 'Backend requested to stop' });
  }, [connected, socket, useBrowserCamera]);

  const handleVideoUpload = useCallback(async (file) => {
    if (!connected) {
      console.error('Cannot upload video - not connected to backend');
      addToast({ type: 'error', title: 'Upload failed', message: 'Not connected to backend' });
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      console.log('📤 Uploading video file:', file.name);
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Video upload successful:', result);
        addToast({ type: 'success', title: 'Upload complete', message: file.name });
        
        if (result.success && result.file_path) {
          console.log('🎬 Starting detection with uploaded video:', result.file_path);
          // Start detection with the uploaded video file
          handleStartDetection(result.file_path);
        }
      } else {
        const errorText = await response.text();
        console.error('❌ Video upload failed:', errorText);
        addToast({ type: 'error', title: 'Upload failed', message: errorText.slice(0, 120) });
      }
    } catch (error) {
      console.error('❌ Video upload error:', error);
       addToast({ type: 'error', title: 'Upload error', message: String(error).slice(0, 120) });
    }
  }, [connected, handleStartDetection]);

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  // Camera handlers
  const handleSelectCamera = useCallback((cameraId) => {
    setActiveCameraId(cameraId);
  }, []);

  const handleAddCamera = useCallback((name, url) => {
    const id = `cam_${Date.now()}`;
    setCameras(prev => [...prev, { id, name: name || `Camera ${prev.length}`, url }]);
    setActiveCameraId(id);
  }, []);

  const handleRemoveCamera = useCallback((cameraId) => {
    setCameras(prev => prev.filter(c => c.id !== cameraId));
    if (activeCameraId === cameraId) {
      setActiveCameraId('default-webcam');
    }
  }, [activeCameraId]);

  const activeCamera = cameras.find(c => c.id === activeCameraId) || cameras[0];

  const startBrowserCamera = useCallback(async () => {
    const constraintsList = [
      { video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false },
      { video: { width: { ideal: 640 }, height: { ideal: 480 } }, audio: false },
      { video: true, audio: false },
    ];
    for (const constraints of constraintsList) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        mediaStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        return;
      } catch (e) {
        // try next constraints
        continue;
      }
    }
    console.error('Unable to access camera with any constraints');
  }, []);

  const stopBrowserCamera = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    async function sendFrame() {
      try {
        if (!videoRef.current) return;
        const canvas = document.createElement('canvas');
        const video = videoRef.current;
        const width = video.videoWidth || 640;
        const height = video.videoHeight || 480;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
        await fetch('http://127.0.0.1:5500/stream/frame', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: dataUrl }),
        });
      } catch (e) {
        // ignore transient errors
      }
    }
    if (detectionRunning && useBrowserCamera) {
      if (!pushIntervalRef.current) {
        pushIntervalRef.current = setInterval(sendFrame, 180); // ~5-6 fps for stability
      }
    } else {
      if (pushIntervalRef.current) {
        clearInterval(pushIntervalRef.current);
        pushIntervalRef.current = null;
      }
    }
    return () => {
      if (pushIntervalRef.current) {
        clearInterval(pushIntervalRef.current);
        pushIntervalRef.current = null;
      }
    };
  }, [detectionRunning, useBrowserCamera]);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (useBrowserCamera) {
        fetch('http://127.0.0.1:5500/stream/stop', { method: 'POST' }).catch(() => {});
      }
      stopBrowserCamera();
    };
  }, [useBrowserCamera, stopBrowserCamera]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <Navbar onToggleSidebar={toggleSidebar} />
      <div className="container-page max-w-full px-0 md:px-6">
        {/* Hero Section */}
        <section className="relative rounded-2xl overflow-hidden p-6 md:p-10 mb-6 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white">
          <div className="relative z-10">
            <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight">PPE AI Monitor Dashboard</h1>
            <p className="mt-2 text-white/90 max-w-2xl">Real-time safety compliance with multi-camera detection, alerts, and analytics.</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusState === 'connected' ? 'bg-white/20' : 'bg-black/20'}`}>Status: {statusText}</span>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/20">Active Camera: {activeCamera?.name || 'Webcam 0'}</span>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/20">FPS: {stats?.fps ?? 0}</span>
              <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-black/10">
                <span className="text-xs font-semibold">Speed</span>
                <select
                  className="bg-transparent text-white/90 text-xs outline-none"
                  value={speedMode}
                  onChange={(e) => setSpeedMode(e.target.value)}
                >
                  <option className="text-black" value="fast">Fast</option>
                  <option className="text-black" value="balanced">Balanced</option>
                  <option className="text-black" value="accurate">Accurate</option>
                </select>
              </div>
              <label className="flex items-center gap-2 px-2 py-1 rounded-full bg-black/10 text-xs font-semibold cursor-pointer">
                <input type="checkbox" checked={useBrowserCamera} onChange={(e) => setUseBrowserCamera(e.target.checked)} />
                Use Browser Camera
              </label>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => handleStartDetection(activeCamera?.url ?? 0)}
                className="btn btn-primary"
                disabled={!connected || detectionRunning}
              >
                Start Detection
              </button>
              <button
                onClick={() => handleStopDetection()}
                className="btn btn-secondary"
                disabled={!connected || !detectionRunning}
              >
                Stop Detection
              </button>
              <a href="/cctv" className="btn btn-secondary">Open CCTV</a>
              <a href="#upload" className="btn btn-secondary">Upload Video</a>
            </div>
          </div>
          {/* Decorative gradient blur */}
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/20 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-black/10 rounded-full blur-3xl"></div>
          {/* Hidden local video element for browser streaming */}
          <video ref={videoRef} className="hidden" autoPlay muted playsInline />
        </section>
        <div className="flex flex-col gap-6 w-full">
          {/* Main Content - Full Width */}
          <div className="w-full space-y-6">
            {/* Stats Cards */}
            <StatsCards stats={stats} />
            {/* Detection Feed */}
            <DetectionFeed
              connected={connected}
              statusText={statusText}
              statusState={statusState}
              detectionRunning={detectionRunning}
              onStartDetection={handleStartDetection}
              onStopDetection={handleStopDetection}
              onVideoUpload={handleVideoUpload}
              stats={stats}
              alerts={alerts}
              socket={socket}
              cameras={cameras}
              activeCameraId={activeCameraId}
              onSelectCamera={handleSelectCamera}
              onAddCamera={handleAddCamera}
              onRemoveCamera={handleRemoveCamera}
            />
            {/* Connection Diagnostics */}
            {!connected && (
              <div className="card p-6">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Connection Diagnostics</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                    <span className="text-sm text-slate-700 dark:text-slate-300">Backend Status</span>
                    <span className="text-sm font-medium text-yellow-600 dark:text-yellow-400">
                      {statusState === 'connecting' ? 'Connecting...' : 'Not Connected'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <span className="text-sm text-slate-700 dark:text-slate-300">Backend URL</span>
                    <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                      http://127.0.0.1:5500
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <span className="text-sm text-slate-700 dark:text-slate-300">Frontend URL</span>
                    <span className="text-sm font-medium text-green-600 dark:text-green-400">
                      http://localhost:3000
                    </span>
                  </div>
                  {/* Manual Connection Test */}
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => {
                        console.log('🧪 Testing Socket.IO connection...');
                        setStatusText('Testing connection...');
                        setStatusState('connecting');
                        // Test HTTP connection first
                        fetch('http://127.0.0.1:5500')
                          .then(res => {
                            console.log('✅ HTTP connection successful:', res.status);
                            // Now test Socket.IO
                            if (socket.connected) {
                              console.log('✅ Socket.IO already connected');
                              setConnected(true);
                              setStatusText('Connected');
                              setStatusState('connected');
                            } else {
                              console.log('⏳ Socket.IO connecting...');
                              socket.connect();
                            }
                          })
                          .catch(err => {
                            console.error('❌ HTTP connection failed:', err);
                            setStatusText('HTTP connection failed');
                            setStatusState('disconnected');
                          });
                      }}
                      className="btn btn-primary text-sm"
                    >
                      Test Connection
                    </button>
                    <button
                      onClick={() => {
                        console.log('🔄 Forcing Socket.IO reconnection...');
                        socket.disconnect();
                        setTimeout(() => {
                          socket.connect();
                        }, 1000);
                      }}
                      className="btn btn-secondary text-sm"
                    >
                      Force Reconnect
                    </button>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-4">
                    💡 Make sure the Flask backend is running on port 5500 and there are no firewall restrictions.
                  </div>
                </div>
              </div>
            )}
            {/* Trends Chart */}
            <TrendsChart />
            {/* Reports Section */}
            <section id="reports" className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Reports</h3>
                <div className="flex gap-2">
                  <button className="btn btn-secondary text-sm">Export CSV</button>
                  <button className="btn btn-secondary text-sm">Export PDF</button>
                  <button className="btn btn-primary text-sm">Generate Weekly Report</button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20">
                  <div className="text-sm text-slate-600 dark:text-slate-400">Total Detections (24h)</div>
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">{(stats?.total_persons ?? 0) + (stats?.unsafe_persons ?? 0)}</div>
                </div>
                <div className="p-4 rounded-xl bg-green-50 dark:bg-green-900/20">
                  <div className="text-sm text-slate-600 dark:text-slate-400">Compliance Rate</div>
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">{(() => {
                    const safe = stats?.safe_persons ?? 0;
                    const total = (stats?.safe_persons ?? 0) + (stats?.unsafe_persons ?? 0);
                    const rate = total > 0 ? Math.round((safe / total) * 100) : 0;
                    return `${rate}%`;
                  })()}</div>
                </div>
                <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20">
                  <div className="text-sm text-slate-600 dark:text-slate-400">Violations (24h)</div>
                  <div className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">{stats?.unsafe_persons ?? 0}</div>
                </div>
              </div>
            </section>
            {/* Team Section */}
            <section id="team" className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Team Status</h3>
                <div className="text-sm text-slate-500 dark:text-slate-400">Live overview</div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <div className="text-sm text-slate-600 dark:text-slate-400">Active Workers</div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{(stats?.safe_persons ?? 0) + (stats?.unsafe_persons ?? 0)}</div>
                </div>
                <div className="p-4 rounded-xl bg-green-50 dark:bg-green-900/20">
                  <div className="text-sm text-slate-600 dark:text-slate-400">Compliant</div>
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">{stats?.safe_persons ?? 0}</div>
                </div>
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20">
                  <div className="text-sm text-slate-600 dark:text-slate-400">At Risk</div>
                  <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{stats?.unsafe_persons ?? 0}</div>
                </div>
              </div>
            </section>
            {/* Violations Section */}
            <section id="violations" className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Violations</h3>
                <div className="text-sm text-slate-500 dark:text-slate-400">Recent 10</div>
              </div>
              <div className="space-y-2">
                {alerts && alerts.length > 0 ? (
                  alerts.slice(0, 10).map((alert, idx) => (
                    <div key={idx} className="flex items-start justify-between p-3 rounded-lg bg-red-50 dark:bg-red-900/20">
                      <div className="text-sm">
                        <div className="font-semibold text-red-700 dark:text-red-300">{alert.type || 'Violation'}</div>
                        <div className="text-slate-600 dark:text-slate-400">{alert.message}</div>
                      </div>
                      <span className="text-xs px-2 py-1 rounded-full bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200">New</span>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-slate-600 dark:text-slate-400">No violations reported yet.</div>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

