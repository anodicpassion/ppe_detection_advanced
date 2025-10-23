export default function HistoryPage() {
  const sample = [
    { date: '2025-08-11', time: '10:00', detected: ['Person', 'Hardhat', 'Safety Vest'], violations: [] },
    { date: '2025-08-11', time: '10:05', detected: ['Person', 'NO-Hardhat'], violations: ['No Hardhat'] },
  ];
  return (
    <div className="container-page space-y-4">
      <div className="card p-4">
        <div className="title">Detection History</div>
        <div className="subtle">Search, filter and export logs</div>
      </div>
      <div className="table-box">
        <div className="flex items-center justify-between mb-3">
          <input className="input w-64" placeholder="Search..." />
          <div className="flex gap-2">
            <button className="btn btn-secondary">Export CSV</button>
            <button className="btn btn-secondary">Export PDF</button>
          </div>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-white/80">
              <th className="py-2">Date</th>
              <th className="py-2">Time</th>
              <th className="py-2">Detected PPE</th>
              <th className="py-2">Violations</th>
            </tr>
          </thead>
          <tbody>
            {sample.map((r, i) => (
              <tr key={i} className="border-t border-white/10">
                <td className="py-2">{r.date}</td>
                <td className="py-2">{r.time}</td>
                <td className="py-2">{r.detected.join(', ')}</td>
                <td className="py-2">{r.violations.join(', ') || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 flex items-center justify-end gap-2 text-white/70">
          <button className="btn btn-secondary">Prev</button>
          <span>Page 1 of 1</span>
          <button className="btn btn-secondary">Next</button>
        </div>
      </div>
    </div>
  );
}

