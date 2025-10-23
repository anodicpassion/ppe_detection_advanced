'use client';
import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

export default function TestConnection() {
  const [connectionStatus, setConnectionStatus] = useState('Connecting...');
  const [logs, setLogs] = useState([]);

  const addLog = (message) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  useEffect(() => {
    // Test HTTP connection first
    fetch('http://127.0.0.1:5500/')
      .then(response => {
        addLog('✅ HTTP connection to backend successful');
        
        // Test Socket.IO connection
        const socket = io('http://127.0.0.1:5500', {
          transports: ['websocket', 'polling'],
          timeout: 10000,
          forceNew: true
        });

        socket.on('connect', () => {
          addLog('✅ Socket.IO connected successfully');
          setConnectionStatus('✅ Connected');
        });

        socket.on('disconnect', () => {
          addLog('❌ Socket.IO disconnected');
          setConnectionStatus('❌ Disconnected');
        });

        socket.on('connect_error', (error) => {
          addLog(`❌ Socket.IO error: ${error.message}`);
          setConnectionStatus('❌ Connection Error');
        });

        socket.on('server_info', (data) => {
          addLog(`📡 Server info: ${data.message}`);
        });

        return () => socket.disconnect();
      })
      .catch(error => {
        addLog(`❌ HTTP connection failed: ${error.message}`);
        setConnectionStatus('❌ Backend Unreachable');
      });
  }, []);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Connection Test</h1>
      <div className="mb-4">
        <strong>Status: </strong>
        <span className={connectionStatus.includes('✅') ? 'text-green-600' : 'text-red-600'}>
          {connectionStatus}
        </span>
      </div>
      
      <div className="bg-gray-100 p-4 rounded-lg">
        <h2 className="font-bold mb-2">Connection Logs:</h2>
        {logs.map((log, index) => (
          <div key={index} className="text-sm font-mono">
            {log}
          </div>
        ))}
      </div>
    </div>
  );
}