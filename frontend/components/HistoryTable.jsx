import { Search, Filter, Download, Eye, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { useState } from 'react';

export default function HistoryTable() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Sample data - replace with real data from your backend
  const sampleData = [
    {
      id: 1,
      timestamp: '2024-01-15 14:30:25',
      location: 'Building A - Floor 3',
      workerId: 'W001',
      helmet: 'safe',
      vest: 'safe',
      mask: 'unsafe',
      gloves: 'safe',
      status: 'violation',
      confidence: 94.2,
    },
    {
      id: 2,
      timestamp: '2024-01-15 14:28:15',
      location: 'Building A - Floor 3',
      workerId: 'W002',
      helmet: 'safe',
      vest: 'safe',
      mask: 'safe',
      gloves: 'safe',
      status: 'compliant',
      confidence: 97.8,
    },
    {
      id: 3,
      timestamp: '2024-01-15 14:25:42',
      location: 'Building B - Floor 1',
      workerId: 'W003',
      helmet: 'unsafe',
      vest: 'safe',
      mask: 'safe',
      gloves: 'safe',
      status: 'violation',
      confidence: 91.5,
    },
    {
      id: 4,
      timestamp: '2024-01-15 14:22:18',
      location: 'Building A - Floor 2',
      workerId: 'W004',
      helmet: 'safe',
      vest: 'safe',
      mask: 'safe',
      gloves: 'safe',
      status: 'compliant',
      confidence: 98.1,
    },
    {
      id: 5,
      timestamp: '2024-01-15 14:20:33',
      location: 'Building C - Floor 4',
      workerId: 'W005',
      helmet: 'safe',
      vest: 'unsafe',
      mask: 'safe',
      gloves: 'safe',
      status: 'violation',
      confidence: 93.7,
    },
  ];

  const getStatusIcon = (status) => {
    return status === 'compliant' ? 
      <CheckCircle size={16} className="text-green-500" /> : 
      <AlertTriangle size={16} className="text-red-500" />;
  };

  const getStatusBadge = (status) => {
    return status === 'compliant' ? 
      <span className="badge badge-green">Compliant</span> : 
      <span className="badge badge-red">Violation</span>;
  };

  const getPPEStatus = (status) => {
    return status === 'safe' ? 
      <CheckCircle size={14} className="text-green-500" /> : 
      <AlertTriangle size={14} className="text-red-500" />;
  };

  const filteredData = sampleData.filter(item => {
    const matchesSearch = 
      item.workerId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.location.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterStatus === 'all' || item.status === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="card p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Detection History</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">Track all PPE compliance records</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search workers, locations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10 pr-4 py-2 w-full sm:w-64"
            />
          </div>
          
          {/* Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input py-2 px-3"
          >
            <option value="all">All Status</option>
            <option value="compliant">Compliant</option>
            <option value="violation">Violations</option>
          </select>
          
          {/* Export */}
          <button className="btn btn-secondary">
            <Download size={16} />
            Export
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              <th className="text-left py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">Time</th>
              <th className="text-left py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">Worker ID</th>
              <th className="text-left py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">Location</th>
              <th className="text-left py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">PPE Status</th>
              <th className="text-left py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">Confidence</th>
              <th className="text-left py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">Status</th>
              <th className="text-left py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map((item) => (
              <tr key={item.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-slate-400" />
                    <span className="text-sm text-slate-600 dark:text-slate-400">{item.timestamp}</span>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <span className="font-medium text-slate-900 dark:text-white">{item.workerId}</span>
                </td>
                <td className="py-3 px-4">
                  <span className="text-sm text-slate-600 dark:text-slate-400">{item.location}</span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      {getPPEStatus(item.helmet)}
                      <span className="text-xs text-slate-500">H</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {getPPEStatus(item.vest)}
                      <span className="text-xs text-slate-500">V</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {getPPEStatus(item.mask)}
                      <span className="text-xs text-slate-500">M</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {getPPEStatus(item.gloves)}
                      <span className="text-xs text-slate-500">G</span>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full"
                        style={{ width: `${item.confidence}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      {item.confidence}%
                    </span>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(item.status)}
                    {getStatusBadge(item.status)}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <button className="btn btn-secondary text-xs py-1 px-2">
                    <Eye size={14} />
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
        <div className="text-sm text-slate-600 dark:text-slate-400">
          Showing {filteredData.length} of {sampleData.length} records
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-secondary text-xs py-1 px-3">Previous</button>
          <span className="text-sm text-slate-600 dark:text-slate-400 px-3">Page 1 of 1</span>
          <button className="btn btn-secondary text-xs py-1 px-3">Next</button>
        </div>
      </div>
    </div>
  );
}

