"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X, Bell, Volume2 } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]); // {id, title, message, type, createdAt}
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notificationPermission, setNotificationPermission] = useState('default');
  const idRef = useRef(0);

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
      if (Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
          setNotificationPermission(permission);
        });
      }
    }
  }, []);

  const playNotificationSound = useCallback((type) => {
    if (!soundEnabled) return;
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Different tones for different notification types
      const frequencies = {
        success: [523, 659, 784], // C-E-G chord
        error: [220, 185], // Low warning tones
        warning: [440, 554], // A-C# warning
        info: [523] // Single C note
      };
      
      const freqs = frequencies[type] || frequencies.info;
      freqs.forEach((freq, i) => {
        setTimeout(() => {
          const osc = audioContext.createOscillator();
          const gain = audioContext.createGain();
          osc.connect(gain);
          gain.connect(audioContext.destination);
          osc.frequency.setValueAtTime(freq, audioContext.currentTime);
          gain.gain.setValueAtTime(0.1, audioContext.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
          osc.start(audioContext.currentTime);
          osc.stop(audioContext.currentTime + 0.2);
        }, i * 100);
      });
    } catch (e) {
      console.log('Audio not supported');
    }
  }, [soundEnabled]);

//   const playNotificationSound = useCallback((type) => {
//   if (!soundEnabled) return;

//   const sounds = {
//     success: './au.wav',
//     error: './au.wav',
//     warning: './au.wav',
//     info: './au.wav'
//   };

//   const soundFile = sounds[type] || sounds.info;

//   const audio = new Audio(soundFile);
//   audio.volume = 0.9; // adjust volume
//   audio.play().catch(() => {
//     console.log('Audio playback failed');
//   });
// }, [soundEnabled]);

  const showSystemNotification = useCallback((title, message, type) => {
    if (notificationPermission === 'granted' && 'Notification' in window) {
      const icon = type === 'error' ? '🚨' : type === 'warning' ? '⚠️' : type === 'success' ? '✅' : 'ℹ️';
      new Notification(`${icon} ${title}`, {
        body: message,
        icon: '/favicon.ico',
        tag: type,
        requireInteraction: type === 'error'
      });
    }
  }, [notificationPermission]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(({ title, message, type = 'info', duration = 4000, persistent = false, systemNotification = false }) => {
    const id = `${Date.now()}_${idRef.current++}`;
    const toast = { id, title, message, type, createdAt: Date.now(), persistent };
    setToasts((prev) => [toast, ...prev].slice(0, 20));
    
    // Play sound for important notifications
    if (type === 'error' || type === 'warning') {
      playNotificationSound(type);
    }
    
    // Show system notification if requested
    if (systemNotification) {
      showSystemNotification(title, message, type);
    }
    
    // Auto-remove non-persistent toasts
    if (!persistent && duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
    return id;
  }, [removeToast, playNotificationSound, showSystemNotification]);

  const toggleSound = useCallback(() => {
    setSoundEnabled(prev => !prev);
  }, []);

  const clearAllToasts = useCallback(() => {
    setToasts([]);
  }, []);

  const value = useMemo(() => ({ 
    addToast, 
    removeToast, 
    toasts, 
    soundEnabled, 
    toggleSound, 
    clearAllToasts,
    notificationPermission 
  }), [addToast, removeToast, toasts, soundEnabled, toggleSound, clearAllToasts, notificationPermission]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Toast viewport */}
      <div className="fixed top-4 right-4 z-[100] space-y-3 w-[92vw] max-w-sm hidden">
        {/* Notification controls */}
        {toasts.length > 0 && (
          <div className="flex items-center justify-between p-2 bg-white/80 dark:bg-slate-900/80 backdrop-blur rounded-lg border border-slate-200 dark:border-slate-700 mb-2">
            <div className="flex items-center gap-2">
              <Bell size={14} className="text-slate-500" />
              <span className="text-xs text-slate-600 dark:text-slate-400">{toasts.length} notification{toasts.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex items-center gap-1">
              <button 
                onClick={toggleSound}
                className={`p-1 rounded text-xs ${soundEnabled ? 'text-blue-600' : 'text-slate-400'}`}
                title={soundEnabled ? 'Disable sounds' : 'Enable sounds'}
              >
                <Volume2 size={12} />
              </button>
              <button 
                onClick={clearAllToasts}
                className="p-1 rounded text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                title="Clear all"
              >
                <X size={12} />
              </button>
            </div>
          </div>
        )}
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onClose={() => removeToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToasts() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToasts must be used within ToastProvider');
  return ctx;
}

function ToastItem({ toast, onClose }) {
  const { type, title, message, persistent } = toast;
  const tone = getTone(type);
  const Icon = tone.icon;
  
  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border shadow-lg backdrop-blur transition-all duration-300 hover:scale-[1.02] ${tone.bg} ${tone.border} ${tone.shadow} ${persistent ? 'ring-2 ring-yellow-400/50' : ''}`}>
      <div className={`mt-0.5 ${tone.iconColor} ${type === 'error' ? 'animate-pulse' : ''}`}>
        <Icon size={18} />
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          {title && <div className="text-sm font-semibold text-slate-900 dark:text-white">{title}</div>}
          {persistent && <span className="text-xs bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 px-1.5 py-0.5 rounded-full">Persistent</span>}
        </div>
        {message && <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{message}</div>}
      </div>
      <button 
        onClick={onClose} 
        className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
        title="Dismiss"
      >
        <X size={14} />
      </button>
    </div>
  );
}

function getTone(type) {
  switch (type) {
    case 'success':
      return { 
        icon: CheckCircle2, 
        iconColor: 'text-emerald-600', 
        bg: 'bg-emerald-50/90 dark:bg-emerald-900/20',
        border: 'border-emerald-200/50 dark:border-emerald-800/60', 
        shadow: 'shadow-emerald-500/10' 
      };
    case 'error':
      return { 
        icon: AlertCircle, 
        iconColor: 'text-red-600', 
        bg: 'bg-red-50/90 dark:bg-red-900/20',
        border: 'border-red-200/50 dark:border-red-800/60', 
        shadow: 'shadow-red-500/10' 
      };
    case 'warning':
      return { 
        icon: AlertTriangle, 
        iconColor: 'text-amber-600', 
        bg: 'bg-amber-50/90 dark:bg-amber-900/20',
        border: 'border-amber-200/50 dark:border-amber-800/60', 
        shadow: 'shadow-amber-500/10' 
      };
    default:
      return { 
        icon: Info, 
        iconColor: 'text-blue-600', 
        bg: 'bg-blue-50/90 dark:bg-blue-900/20',
        border: 'border-blue-200/50 dark:border-blue-800/60', 
        shadow: 'shadow-blue-500/10' 
      };
  }
}


