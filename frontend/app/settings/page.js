'use client';
import { useState } from 'react';
import { Camera, Shield, MessageCircle, Database, Bell, Zap, Save, RotateCcw } from 'lucide-react';

export default function Settings() {
  const [settings, setSettings] = useState({
    camera: {
      resolution: '1920x1080',
      fps: 30,
      quality: 'high',
      autoFocus: true,
      nightMode: false,
    },
    model: {
      confidence: 0.5,
      iou: 0.45,
      modelPath: '/models/yolov11-ppe.pt',
      device: 'auto',
      batchSize: 1,
    },
    whatsapp: {
      enabled: false,
      apiKey: '',
      phoneNumber: '',
      autoSend: false,
      sendInterval: 5,
    },
    notifications: {
      email: true,
      push: true,
      sound: true,
      violationAlerts: true,
      dailyReports: false,
    },
    system: {
      autoSave: true,
      backupInterval: 24,
      logLevel: 'info',
      performanceMode: false,
    }
  });

  const handleSettingChange = (category, key, value) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value
      }
    }));
  };

  const handleSave = () => {
    // Save settings to backend/localStorage
    localStorage.setItem('ppe-settings', JSON.stringify(settings));
    console.log('Settings saved:', settings);
    // You can add a success notification here
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset all settings to default?')) {
      // Reset to default values
      const defaultSettings = {
        camera: { resolution: '1920x1080', fps: 30, quality: 'high', autoFocus: true, nightMode: false },
        model: { confidence: 0.5, iou: 0.45, modelPath: '/models/yolov11-ppe.pt', device: 'auto', batchSize: 1 },
        whatsapp: { enabled: false, apiKey: '', phoneNumber: '', autoSend: false, sendInterval: 5 },
        notifications: { email: true, push: true, sound: true, violationAlerts: true, dailyReports: false },
        system: { autoSave: true, backupInterval: 24, logLevel: 'info', performanceMode: false }
      };
      setSettings(defaultSettings);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="container-page">
        <div className="mb-8">
          <h1 className="title mb-2">Settings</h1>
          <p className="subtle">Configure your PPE detection system preferences</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Camera Configuration */}
          <div className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                <Camera size={20} className="text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Camera Configuration</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Adjust camera settings for optimal detection</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Resolution
                </label>
                <select
                  value={settings.camera.resolution}
                  onChange={(e) => handleSettingChange('camera', 'resolution', e.target.value)}
                  className="input w-full"
                >
                  <option value="1280x720">1280x720 (HD)</option>
                  <option value="1920x1080">1920x1080 (Full HD)</option>
                  <option value="2560x1440">2560x1440 (2K)</option>
                  <option value="3840x2160">3840x2160 (4K)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Frame Rate: {settings.camera.fps} FPS
                </label>
                <input
                  type="range"
                  min="15"
                  max="60"
                  step="5"
                  value={settings.camera.fps}
                  onChange={(e) => handleSettingChange('camera', 'fps', parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Quality
                </label>
                <select
                  value={settings.camera.quality}
                  onChange={(e) => handleSettingChange('camera', 'quality', e.target.value)}
                  className="input w-full"
                >
                  <option value="low">Low (Fast)</option>
                  <option value="medium">Medium (Balanced)</option>
                  <option value="high">High (Quality)</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Auto Focus</label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Automatically adjust camera focus</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.camera.autoFocus}
                  onChange={(e) => handleSettingChange('camera', 'autoFocus', e.target.checked)}
                  className="w-4 h-4 text-blue-600 bg-slate-100 border-slate-300 rounded focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Night Mode</label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Enable low-light enhancement</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.camera.nightMode}
                  onChange={(e) => handleSettingChange('camera', 'nightMode', e.target.checked)}
                  className="w-4 h-4 text-blue-600 bg-slate-100 border-slate-300 rounded focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Model Settings */}
          <div className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
                <Shield size={20} className="text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">AI Model Settings</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Configure detection model parameters</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Confidence Threshold: {settings.model.confidence}
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={settings.model.confidence}
                  onChange={(e) => handleSettingChange('model', 'confidence', parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  IoU Threshold: {settings.model.iou}
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={settings.model.iou}
                  onChange={(e) => handleSettingChange('model', 'iou', parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Model Path
                </label>
                <input
                  type="text"
                  value={settings.model.modelPath}
                  onChange={(e) => handleSettingChange('model', 'modelPath', e.target.value)}
                  className="input w-full"
                  placeholder="/path/to/model.pt"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Device
                </label>
                <select
                  value={settings.model.device}
                  onChange={(e) => handleSettingChange('model', 'device', e.target.value)}
                  className="input w-full"
                >
                  <option value="auto">Auto Detect</option>
                  <option value="cpu">CPU</option>
                  <option value="cuda">CUDA (GPU)</option>
                  <option value="mps">MPS (Apple Silicon)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Batch Size
                </label>
                <select
                  value={settings.model.batchSize}
                  onChange={(e) => handleSettingChange('model', 'batchSize', parseInt(e.target.value))}
                  className="input w-full"
                >
                  <option value={1}>1 (Real-time)</option>
                  <option value={4}>4 (Fast)</option>
                  <option value={8}>8 (Batch)</option>
                  <option value={16}>16 (High Throughput)</option>
                </select>
              </div>
            </div>
          </div>

          {/* WhatsApp Integration */}
          <div className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
                <MessageCircle size={20} className="text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">WhatsApp Integration</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Configure automated alerts via WhatsApp</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Enable Integration</label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Send violation alerts via WhatsApp</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.whatsapp.enabled}
                  onChange={(e) => handleSettingChange('whatsapp', 'enabled', e.target.checked)}
                  className="w-4 h-4 text-green-600 bg-slate-100 border-slate-300 rounded focus:ring-green-500"
                />
              </div>

              {settings.whatsapp.enabled && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      API Key
                    </label>
                    <input
                      type="password"
                      value={settings.whatsapp.apiKey}
                      onChange={(e) => handleSettingChange('whatsapp', 'apiKey', e.target.value)}
                      className="input w-full"
                      placeholder="Enter your WhatsApp API key"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={settings.whatsapp.phoneNumber}
                      onChange={(e) => handleSettingChange('whatsapp', 'phoneNumber', e.target.value)}
                      className="input w-full"
                      placeholder="+1234567890"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Auto Send</label>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Automatically send violation alerts</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.whatsapp.autoSend}
                      onChange={(e) => handleSettingChange('whatsapp', 'autoSend', e.target.checked)}
                      className="w-4 h-4 text-green-600 bg-slate-100 border-slate-300 rounded focus:ring-green-500"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Notifications */}
          <div className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/20 flex items-center justify-center">
                <Bell size={20} className="text-purple-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Notifications</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Configure alert preferences</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Email Notifications</label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Receive alerts via email</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifications.email}
                  onChange={(e) => handleSettingChange('notifications', 'email', e.target.checked)}
                  className="w-4 h-4 text-purple-600 bg-slate-100 border-slate-300 rounded focus:ring-purple-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Push Notifications</label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Browser push notifications</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifications.push}
                  onChange={(e) => handleSettingChange('notifications', 'push', e.target.checked)}
                  className="w-4 h-4 text-purple-600 bg-slate-100 border-slate-300 rounded focus:ring-purple-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Sound Alerts</label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Play sound for violations</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifications.sound}
                  onChange={(e) => handleSettingChange('notifications', 'sound', e.target.checked)}
                  className="w-4 h-4 text-purple-600 bg-slate-100 border-slate-300 rounded focus:ring-purple-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Violation Alerts</label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Immediate violation notifications</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifications.violationAlerts}
                  onChange={(e) => handleSettingChange('notifications', 'violationAlerts', e.target.checked)}
                  className="w-4 h-4 text-purple-600 bg-slate-100 border-slate-300 rounded focus:ring-purple-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Daily Reports</label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Daily summary reports</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifications.dailyReports}
                  onChange={(e) => handleSettingChange('notifications', 'dailyReports', e.target.checked)}
                  className="w-4 h-4 text-purple-600 bg-slate-100 border-slate-300 rounded focus:ring-purple-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-200 dark:border-slate-700">
          <button
            onClick={handleReset}
            className="btn btn-secondary"
          >
            <RotateCcw size={16} />
            Reset to Default
          </button>

          <div className="flex gap-3">
            <button
              onClick={handleSave}
              className="btn btn-primary"
            >
              <Save size={16} />
              Save Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
