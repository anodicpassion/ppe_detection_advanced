'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import Navbar from '../../components/Navbar';
import { useToasts } from '../../components/ToastProvider.jsx';

export default function CCTVPage() {
  const { addToast } = useToasts();
  const [connected, setConnected] = useState(false);
  const [statusText, setStatusText] = useState('Disconnected');
  const [statusState, setStatusState] = useState('disconnected');
  const [detectionRunning, setDetectionRunning] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(null);
  const [lastNonNullFrame, setLastNonNullFrame] = useState(null);
  const [stats, setStats] = useState({});
  const [speedMode, setSpeedMode] = useState('balanced');

  // Multi-camera state
  const [cameras, setCameras] = useState([
    { id: 'browser', name: 'Browser Camera', type: 'browser', url: null },
    { id: 'server-0', name: 'Server Webcam 0', type: 'server', url: 0 },
  ]);
  const [activeCameraId, setActiveCameraId] = useState('browser');

  // New camera inputs
  const [newCamName, setNewCamName] = useState('');
  const [newCamUrl, setNewCamUrl] = useState('');

  // Browser camera refs
  const videoRef = useRef(null);
  const mediaStreamRef = useRef(null);

  const socket = useMemo(() => {
    const backendUrl = 'http://127.0.0.1:5500';
    const socketInstance = io(backendUrl, {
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
      addToast({ type: 'success', title: 'Connected', message: 'CCTV connected to backend' });
    });
    socket.on('disconnect', () => {
      setConnected(false);
      setStatusText('Disconnected');
      setStatusState('disconnected');
      setDetectionRunning(false);
      addToast({ type: 'warning', title: 'Disconnected', message: 'Lost connection to backend' });
    });
    socket.on('connect_error', () => {
      setStatusText('Connection Error');
      setStatusState('disconnected');
      setConnected(false);
      addToast({ type: 'error', title: 'Connection error', message: 'Unable to reach backend' });
    });
    socket.on('detection_stopped', () => {
      setDetectionRunning(false);
      addToast({ type: 'info', title: 'Detection stopped', message: 'Backend finished processing' });
    });
    socket.on('frame', (data) => {
      if (data?.image) {
        setCurrentFrame(data.image);
        setLastNonNullFrame(data.image);
      }
    });
    socket.on('stats', (data) => {
      if (data) setStats(data);
    });

    if (socket.connected) {
      setConnected(true);
      setStatusText('Connected');
      setStatusState('connected');
    } else {
      setStatusText('Connecting...');
      setStatusState('connecting');
    }

    return () => {
      socket.off('detection_stopped');
      socket.off('frame');
      socket.off('stats');
      socket.off('connect');
      socket.off('disconnect');
      socket.off('connect_error');
      socket.disconnect();
    };
  }, [socket]);

  // Persist cameras and settings
  useEffect(() => {
    try {
      const saved = localStorage.getItem('cctv:cameras');
      const savedActive = localStorage.getItem('cctv:activeCameraId');
      const savedSpeed = localStorage.getItem('cctv:speedMode');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Ensure browser camera exists
          const hasBrowser = parsed.some(c => c.id === 'browser');
          const merged = hasBrowser ? parsed : [{ id: 'browser', name: 'Browser Camera', type: 'browser', url: null }, ...parsed];
          setCameras(merged);
        }
      }
      if (savedActive) setActiveCameraId(savedActive);
      if (savedSpeed) setSpeedMode(savedSpeed);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('cctv:cameras', JSON.stringify(cameras));
      localStorage.setItem('cctv:activeCameraId', activeCameraId);
      localStorage.setItem('cctv:speedMode', speedMode);
    } catch {}
  }, [cameras, activeCameraId, speedMode]);

  const activeCamera = cameras.find(c => c.id === activeCameraId) || cameras[0];

  const handleStartDetection = useCallback(async () => {
    if (!connected) return;
    if (!activeCamera) return;
    if (activeCamera.type === 'browser') {
      if (!mediaStreamRef.current) {
        await startBrowserCamera();
      }
      await fetch('http://127.0.0.1:5500/stream/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conf: 0.5, iou: 0.5, speed_mode: speedMode }),
      });
      setDetectionRunning(true);
      return;
    }
    socket.emit('start_detection', {
      input_path: activeCamera.url,
      conf: 0.5,
      iou: 0.5,
      speed_mode: speedMode,
    });
    setDetectionRunning(true);
  }, [connected, socket, activeCamera, speedMode]);

  const handleStopDetection = useCallback(async () => {
    if (!connected) return;
    if (activeCamera?.type === 'browser') {
      await fetch('http://127.0.0.1:5500/stream/stop', { method: 'POST' });
      setDetectionRunning(false);
      return;
    }
    socket.emit('stop_detection');
    setDetectionRunning(false);
  }, [connected, socket, activeCamera]);

  // Push frames from browser to backend when detectionRunning and browser cam is active
  useEffect(() => {
    let interval;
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
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        await fetch('http://127.0.0.1:5500/stream/frame', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: dataUrl }),
        });
      } catch (e) {
        // ignore transient errors
      }
    }
    if (detectionRunning && activeCamera?.type === 'browser') {
      interval = setInterval(sendFrame, 120); // ~8 fps
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [detectionRunning, activeCamera]);

  const handleAddCamera = () => {
    if (!newCamUrl) return;
    const id = `cam_${Date.now()}`;
    const isNumber = !isNaN(Number(newCamUrl));
    setCameras(prev => [...prev, { id, name: newCamName || `Camera ${prev.length}`, type: 'server', url: isNumber ? Number(newCamUrl) : newCamUrl }]);
    setActiveCameraId(id);
    setNewCamName('');
    setNewCamUrl('');
  };

  const handleRemoveCamera = () => {
    if (activeCameraId === 'browser') return;
    setCameras(prev => prev.filter(c => c.id !== activeCameraId));
    setActiveCameraId('browser');
  };

  const startBrowserCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (e) {
      alert('Unable to access camera. Please allow camera permission.');
    }
  };

  const stopBrowserCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    // Auto stop media stream and backend external stream on unmount
    return () => {
      if (detectionRunning && activeCamera?.type === 'browser') {
        fetch('http://127.0.0.1:5500/stream/stop', { method: 'POST' }).catch(() => {});
      }
      stopBrowserCamera();
    };
  }, [detectionRunning, activeCamera]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <Navbar />
      <div className="container-page max-w-full px-0 md:px-6">
        <div className="card p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">CCTV Center</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Manage cameras and monitor live feeds</div>
            </div>
            <div className={`px-3 py-1 rounded-full text-sm font-medium border ${statusState === 'connected' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800' : statusState === 'connecting' ? 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800' : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'}`}>{statusText}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Camera List and Controls */}
          <div className="card p-6 space-y-4">
            <div className="text-lg font-semibold text-slate-900 dark:text-white">Cameras</div>
            <div className="flex flex-wrap gap-2">
              {cameras.map(cam => (
                <button
                  key={cam.id}
                  onClick={() => setActiveCameraId(cam.id)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition ${cam.id === activeCameraId ? 'bg-blue-600 text-white border-blue-600' : 'bg-white/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'}`}
                >
                  {cam.name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input className="input" placeholder="Name" value={newCamName} onChange={(e) => setNewCamName(e.target.value)} />
              <input className="input sm:col-span-2" placeholder="URL or index (e.g., 0 or rtsp://)" value={newCamUrl} onChange={(e) => setNewCamUrl(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <button className="btn btn-secondary" onClick={handleAddCamera}>Add Camera</button>
              <button className="btn btn-danger" onClick={handleRemoveCamera} disabled={activeCameraId === 'browser'}>Remove Active</button>
            </div>
            <div className="pt-2 text-xs text-slate-600 dark:text-slate-400">
              Tip: Use index 0,1,2 for server webcams or paste RTSP/HTTP stream URLs.
            </div>
          </div>

          {/* Right: Preview / Actions */}
          <div className="lg:col-span-2 card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="text-lg font-semibold text-slate-900 dark:text-white">Live Preview</div>
              <div className="flex gap-2 items-center">
                <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800">
                  <span className="text-xs font-semibold">Speed</span>
                  <select className="bg-transparent text-xs outline-none" value={speedMode} onChange={(e) => setSpeedMode(e.target.value)}>
                    <option value="fast">Fast</option>
                    <option value="balanced">Balanced</option>
                    <option value="accurate">Accurate</option>
                  </select>
                </div>
                <button className="btn btn-primary" onClick={handleStartDetection} disabled={!connected || detectionRunning}>
                  Start Detection
                </button>
                <button className="btn btn-secondary" onClick={handleStopDetection} disabled={!connected || !detectionRunning}>
                  Stop Detection
                </button>
              </div>
            </div>

            {/* Show processed stream if running, else local preview for browser camera */}
            {detectionRunning && (currentFrame || lastNonNullFrame) ? (
              <div className="space-y-3">
                <div className="relative aspect-video w-full bg-slate-200 dark:bg-slate-800 rounded-xl overflow-hidden grid place-items-center">
                  <img src={`data:image/jpeg;base64,${currentFrame || lastNonNullFrame}`} alt="Processed Feed" className="w-full h-full object-contain" />
                  {!currentFrame && (
                    <div className="absolute inset-0 grid place-items-center bg-black/30 text-white text-sm font-medium">Waiting for frames...</div>
                  )}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">FPS: <span className="font-semibold">{stats?.fps ?? 0}</span></div>
                  <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20">Safe: <span className="font-semibold">{stats?.safe_persons ?? 0}</span></div>
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20">At Risk: <span className="font-semibold">{stats?.unsafe_persons ?? 0}</span></div>
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">Total: <span className="font-semibold">{stats?.total_persons ?? 0}</span></div>
                </div>
              </div>
            ) : activeCamera?.type === 'browser' ? (
              <div>
                <div className="aspect-video w-full bg-slate-200 dark:bg-slate-800 rounded-xl overflow-hidden grid place-items-center">
                  <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
                </div>
                <div className="mt-4 flex gap-2">
                  <button className="btn btn-secondary" onClick={startBrowserCamera}>Start Browser Camera</button>
                  <button className="btn btn-danger" onClick={stopBrowserCamera}>Stop Browser Camera</button>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-3">
                  Note: Browser camera preview is local. When detection is running, you will see processed frames above.
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400">
                Select a camera and start detection to view processed frames here.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
