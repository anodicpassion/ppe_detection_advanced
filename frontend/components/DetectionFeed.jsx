import { Play, Pause, Upload, Camera, AlertCircle, CheckCircle, XCircle, Clock, Zap, Trash2, Plus, Video } from 'lucide-react';
import { useState, useCallback, useEffect, useRef } from 'react';

export default function DetectionFeed({ 
  connected, 
  statusText, 
  statusState, 
  detectionRunning, 
  onStartDetection, 
  onStopDetection, 
  onVideoUpload, 
  stats, 
  alerts,
  socket,
  // Multi-camera props
  cameras = [],
  activeCameraId,
  onSelectCamera,
  onAddCamera,
  onRemoveCamera,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [currentFrame, setCurrentFrame] = useState(null);
  const [lastNonNullFrame, setLastNonNullFrame] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingSpeed, setProcessingSpeed] = useState(0);
  const [frameCount, setFrameCount] = useState(0);
  const [startTime, setStartTime] = useState(null);
  const [completionNotice, setCompletionNotice] = useState(null);
  const [fileQueue, setFileQueue] = useState([]); // {id, file, name, status}
  const [activeJobId, setActiveJobId] = useState(null);
  const progressInterval = useRef(null);
  const completionTimeoutRef = useRef(null);
  const lastFrameTime = useRef(Date.now());
  const jobIdCounter = useRef(0);

  const [newCamName, setNewCamName] = useState('');
  const [newCamUrl, setNewCamUrl] = useState('');
  
  // Toasts
  // Lazy import to avoid circulars; this component is client-only
  const { useToasts } = require('./ToastProvider.jsx');
  const { addToast } = useToasts();

  const enqueueFiles = useCallback((files) => {
    const items = Array.from(files).map((file) => ({
      id: `${Date.now()}_${jobIdCounter.current++}`,
      file,
      name: file.name,
      status: 'queued',
    }));
    setFileQueue((prev) => [...prev, ...items]);
  }, []);

  const startNextIfIdle = useCallback(() => {
    if (!connected) return;
    if (isProcessing) return;
    if (activeJobId) return;
    const next = fileQueue.find((f) => f.status === 'queued');
    if (!next) return;

    setActiveJobId(next.id);
    setFileQueue((prev) => prev.map((f) => f.id === next.id ? { ...f, status: 'uploading' } : f));

    // Kick off upload -> detection
    onVideoUpload(next.file);
  }, [connected, isProcessing, activeJobId, fileQueue, onVideoUpload]);

  // Listen for video frames and lifecycle
  useEffect(() => {
    if (!socket) return;

    const onFrame = (data) => {
      const now = Date.now();
      const timeDiff = now - lastFrameTime.current;
      const fps = timeDiff > 0 ? Math.round(1000 / timeDiff) : 0;
      setCurrentFrame(data.image);
      if (data?.image) setLastNonNullFrame(data.image);
      setIsProcessing(true);
      setFrameCount((prev) => prev + 1);
      setProcessingSpeed(fps);
      lastFrameTime.current = now;
      if (frameCount === 0) setStartTime(now);
      // Mark active job as processing
      if (activeJobId) {
        setFileQueue((prev) => prev.map((f) => f.id === activeJobId && f.status !== 'processing' ? { ...f, status: 'processing' } : f));
      }
    };

    const onStats = (data) => {
      if (data.progress !== undefined) setProcessingProgress(data.progress);
    };

    const onStopped = () => {
      setCurrentFrame(null);
      // keep lastNonNullFrame so UI doesn't flash; will clear when new session starts or manually
      setIsProcessing(false);
      setProcessingProgress(100);
      setProcessingSpeed(0);
      setFrameCount(0);
      setStartTime(null);

      if (activeJobId) {
        setFileQueue((prev) => prev.map((f) => f.id === activeJobId ? { ...f, status: 'done' } : f));
      }
      setActiveJobId(null);

      setCompletionNotice('Analysis complete. Video processing finished successfully.');
      if (completionTimeoutRef.current) clearTimeout(completionTimeoutRef.current);
      completionTimeoutRef.current = setTimeout(() => setCompletionNotice(null), 6000);

      if (progressInterval.current) {
        clearInterval(progressInterval.current);
        progressInterval.current = null;
      }

      // Start next in queue automatically
      setTimeout(() => startNextIfIdle(), 250);
    };

    socket.on('frame', onFrame);
    socket.on('stats', onStats);
    socket.on('detection_stopped', onStopped);
    return () => {
      socket.off('frame', onFrame);
      socket.off('stats', onStats);
      socket.off('detection_stopped', onStopped);
    };
  }, [socket, frameCount, activeJobId, startNextIfIdle]);

  useEffect(() => {
    // If queue has items and we are idle, start next
    startNextIfIdle();
  }, [fileQueue, startNextIfIdle]);

  // Progress timer effect
  useEffect(() => {
    if (isProcessing && !progressInterval.current) {
      progressInterval.current = setInterval(() => {
        setProcessingProgress((prev) => {
          if (prev >= 95) return prev;
          return prev + Math.random() * 5;
        });
      }, 500);
    }
    return () => {
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
        progressInterval.current = null;
      }
    };
  }, [isProcessing]);

  const getEstimatedTime = () => {
    if (!startTime || frameCount === 0) return 'Calculating...';
    const elapsed = (Date.now() - startTime) / 1000;
    const avgTimePerFrame = elapsed / frameCount;
    const estimatedTotalFrames = 300;
    const remainingFrames = Math.max(0, estimatedTotalFrames - frameCount);
    const remainingTime = remainingFrames * avgTimePerFrame;
    return remainingTime < 60 ? `${Math.round(remainingTime)}s remaining` : `${Math.round(remainingTime / 60)}m ${Math.round(remainingTime % 60)}s remaining`;
  };

  const getStatusColor = (state) => {
    switch (state) {
      case 'connected': return 'text-green-600 dark:text-green-400';
      case 'disconnected': return 'text-red-600 dark:text-red-400';
      case 'connecting': return 'text-yellow-600 dark:text-yellow-400';
      default: return 'text-slate-600 dark:text-slate-400';
    }
  };

  const getStatusIcon = (state) => {
    switch (state) {
      case 'connected': return <CheckCircle size={16} className="text-green-500" />;
      case 'disconnected': return <XCircle size={16} className="text-red-500" />;
      case 'connecting': return <AlertCircle size={16} className="text-yellow-500" />;
      default: return <AlertCircle size={16} className="text-slate-500" />;
    }
  };

  const handleDragOver = useCallback((e) => { e.preventDefault(); setIsDragOver(true); }, []);
  const handleDragLeave = useCallback((e) => { e.preventDefault(); setIsDragOver(false); }, []);
  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) enqueueFiles(files);
  }, [enqueueFiles]);

  const handleFileInputChange = useCallback((event) => {
    const files = event.target.files;
    if (files && files.length > 0) enqueueFiles(files);
  }, [enqueueFiles]);

  const clearQueue = () => {
    setFileQueue([]);
    setActiveJobId(null);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Main Video Feed */}
      <div className="xl:col-span-2 video-box">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Camera size={18} className="text-blue-500" />
            Live Detection Feed
          </h3>
          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium border ${statusState === 'connected' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800' : statusState === 'connecting' ? 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800' : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'}`}>
              {getStatusIcon(statusState)}
              {statusText}
            </div>
            <button
              onClick={() => {
                console.log('Testing connection...');
                setUploadStatus('Testing connection...');
                fetch('http://127.0.0.1:5500/')
                  .then(res => setUploadStatus(`Backend accessible: ${res.status}`))
                  .catch(err => setUploadStatus(`Backend error: ${err.message}`));
              }}
              className="btn btn-secondary text-xs py-1 px-2"
            >
              Test Backend
            </button>
          </div>
        </div>

        {/* Cameras Selector */}
        <div className="mb-4">
          <div className="flex flex-wrap items-center gap-2">
            {cameras?.map((cam) => (
              <button
                key={cam.id}
                onClick={() => onSelectCamera && onSelectCamera(cam.id)}
                className={`px-3 py-1.5 rounded-full text-sm border transition ${cam.id === activeCameraId ? 'bg-blue-600 text-white border-blue-600' : 'bg-white/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'}`}
              >
                <span className="inline-flex items-center gap-2"><Video size={14} />{cam.name}</span>
              </button>
            ))}
            <div className="ml-auto flex items-center gap-2">
              <input
                type="text"
                className="input py-2 px-3 w-40"
                placeholder="Name"
                value={newCamName}
                onChange={(e) => setNewCamName(e.target.value)}
              />
              <input
                type="text"
                className="input py-2 px-3 w-56"
                placeholder="URL or index (e.g., 0 or rtsp://)"
                value={newCamUrl}
                onChange={(e) => setNewCamUrl(e.target.value)}
              />
              <button
                className="btn btn-secondary"
                 onClick={() => {
                  if (!newCamUrl) return;
                  onAddCamera && onAddCamera(newCamName || 'New Camera', isNaN(Number(newCamUrl)) ? newCamUrl : Number(newCamUrl));
                  setNewCamName('');
                  setNewCamUrl('');
                   addToast({ type: 'success', title: 'Camera added', message: 'New camera added to list' });
                }}
              >
                <Plus size={16} />Add
              </button>
              {activeCameraId && activeCameraId !== 'default-webcam' && (
                 <button className="btn btn-danger" onClick={() => { onRemoveCamera && onRemoveCamera(activeCameraId); addToast({ type: 'warning', title: 'Camera removed', message: 'The active camera was removed' }); }}>
                  <Trash2 size={16} />Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {completionNotice && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
              <CheckCircle size={18} className="text-emerald-500" />
              <span className="text-sm font-medium">{completionNotice}</span>
            </div>
            <button onClick={() => setCompletionNotice(null)} className="text-emerald-600 dark:text-emerald-300 text-xs">Dismiss</button>
          </div>
        )}

        {isProcessing && (
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{processingSpeed}</div>
                <div className="text-xs text-blue-600 dark:text-blue-400">FPS</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">{frameCount}</div>
                <div className="text-xs text-green-600 dark:text-green-400">Frames</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{Math.round(processingProgress)}%</div>
                <div className="text-xs text-purple-600 dark:text-purple-400">Progress</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{getEstimatedTime().includes('Calculating') ? '--' : getEstimatedTime()}</div>
                <div className="text-xs text-orange-600 dark:text-orange-400">ETA</div>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-blue-200 dark:border-blue-800">
              <div className="flex items-center justify-center gap-2 text-sm text-blue-700 dark:text-blue-300">
                <Zap size={16} className="text-yellow-500" />
                <span className="font-medium">Speed Boost Active!</span>
                <span className="text-xs">• Frame skipping • Reduced quality • Optimized processing</span>
              </div>
            </div>
          </div>
        )}

        <div className="bg-slate-100 dark:bg-slate-800 rounded-xl p-8 text-center border-2 border-dashed border-slate-300 dark:border-slate-600 relative">
          {(currentFrame || lastNonNullFrame) ? (
            <div className="space-y-4">
              <div className="relative">
                <img src={`data:image/jpeg;base64,${currentFrame || lastNonNullFrame}`} alt="Live Video Feed" className="w-full max-w-2xl mx-auto rounded-lg shadow-lg" style={{ maxHeight: '400px', objectFit: 'contain' }} />
                {detectionRunning && !currentFrame && (
                  <div className="absolute inset-0 grid place-items-center bg-black/30 text-white text-sm font-medium rounded-lg">
                    Starting detection... preparing frames
                  </div>
                )}
              </div>
              {isProcessing && (
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-2 text-green-600 dark:text-green-400">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-sm font-medium">Processing Video - PPE Detection Active</span>
                  </div>
                  <div className="w-full max-w-md mx-auto">
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-2">
                      <span>Processing Progress</span>
                      <span>{Math.round(processingProgress)}%</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                      <div className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-300 ease-out" style={{ width: `${processingProgress}%` }}></div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-xs">
                    <div className="flex items-center gap-1 justify-center"><Zap size={14} className="text-yellow-500" /><span className="text-slate-600 dark:text-slate-400">{processingSpeed} FPS</span></div>
                    <div className="flex items-center gap-1 justify-center"><Clock size={14} className="text-blue-500" /><span className="text-slate-600 dark:text-slate-400">{frameCount} frames</span></div>
                    <div className="flex items-center gap-1 justify-center"><span className="text-slate-600 dark:text-slate-400">{getEstimatedTime()}</span></div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="mb-4"><Camera size={48} className="mx-auto text-slate-400" /></div>
              <p className="text-slate-600 dark:text-slate-400 mb-4">{connected ? 'Upload one or multiple videos to start queued PPE detection' : 'Connect to backend to start detection'}</p>
            </>
          )}

          <div className="flex flex-wrap gap-3 justify-center">
            <div className="flex items-center gap-2">
              <label className="text-sm text-slate-600 dark:text-slate-400">Speed:</label>
              <select className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" defaultValue="balanced" onChange={(e) => console.log('Speed mode changed to:', e.target.value)}>
                <option value="fast">🚀 Fast (3x speed)</option>
                <option value="balanced">⚖️ Balanced (2x speed)</option>
                <option value="accurate">🎯 Accurate (1x speed)</option>
              </select>
            </div>

            <button onClick={() => { if (!socket) return; onStartDetection(); }} disabled={!connected || detectionRunning} className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed">
              <Play size={16} />Start Detection
            </button>
            <button onClick={() => { if (!socket) return; onStopDetection(); }} disabled={!connected || !detectionRunning} className="btn btn-danger disabled:opacity-50 disabled:cursor-not-allowed">
              <Pause size={16} />Stop Detection
            </button>
          </div>
        </div>

        {/* File Upload Area */}
        <div className="mt-6">
          <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Upload Video/Image</div>
          <div className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${isDragOver ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-300 dark:border-slate-600'}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
            <Upload size={32} className="mx-auto text-slate-400 mb-3" />
            <p className="text-slate-600 dark:text-slate-400 mb-3">Drag and drop multiple video/image files here, or click to browse</p>
            <input type="file" accept="video/*,image/*" multiple onChange={handleFileInputChange} className="hidden" id="file-upload" />
            <label htmlFor="file-upload" className="btn btn-secondary cursor-pointer">Choose Files</label>

            {uploadStatus && (
              <div className={`mt-3 text-sm ${uploadStatus.includes('Error') ? 'text-red-600 dark:text-red-400' : uploadStatus.includes('successful') ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'}`}>{uploadStatus}</div>
            )}
          </div>

          {/* Queue List */}
          {fileQueue.length > 0 && (
            <div className="mt-4 card p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Analysis Queue</h4>
                <button onClick={clearQueue} className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1"><Trash2 size={14} />Clear</button>
              </div>
              <ul className="space-y-2">
                {fileQueue.map((item) => (
                  <li key={item.id} className="flex items-center justify-between text-sm">
                    <span className="truncate max-w-[70%]">{item.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs ${item.status === 'queued' ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200' : item.status === 'uploading' ? 'bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200' : item.status === 'processing' ? 'bg-amber-200 dark:bg-amber-800 text-amber-800 dark:text-amber-200' : item.status === 'done' ? 'bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200' : 'bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200'}`}>{item.status}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Right column: counts & alerts remain the same */}
      <div className="space-y-6">
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <CheckCircle size={18} className="text-emerald-500" /> PPE Detection Counts
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg"><div className="flex items-center gap-2"><CheckCircle size={16} className="text-green-500" /><span className="text-sm text-slate-700 dark:text-slate-300">Helmet</span></div><span className="font-semibold text-green-600 dark:text-green-400">{stats?.helmet_count ?? 0}</span></div>
            <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg"><div className="flex items-center gap-2"><CheckCircle size={16} className="text-green-500" /><span className="text-sm text-slate-700 dark:text-slate-300">Vest</span></div><span className="font-semibold text-green-600 dark:text-green-400">{stats?.vest_count ?? 0}</span></div>
            <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg"><div className="flex items-center gap-2"><CheckCircle size={16} className="text-green-500" /><span className="text-sm text-slate-700 dark:text-slate-300">Mask</span></div><span className="font-semibold text-green-600 dark:text-green-400">{stats?.mask_count ?? 0}</span></div>
            <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg"><div className="flex items-center gap-2"><CheckCircle size={16} className="text-green-500" /><span className="text-sm text-slate-700 dark:text-slate-300">Gloves</span></div><span className="font-semibold text-green-600 dark:text-green-400">{stats?.gloves_count ?? 0}</span></div>
          </div>
        </div>
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <AlertCircle size={18} className="text-red-500" /> Recent Alerts
          </h3>
          <div className="space-y-3">
            {alerts && alerts.length > 0 ? (
              alerts.slice(0, 5).map((alert, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-red-800 dark:text-red-200">{alert.type}</div>
                    <div className="text-xs text-red-600 dark:text-red-300">{alert.message}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-slate-500 dark:text-slate-400"><CheckCircle size={24} className="mx-auto mb-2 text-green-500" /><p className="text-sm">No alerts - All workers are compliant</p></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

