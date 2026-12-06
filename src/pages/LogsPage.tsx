import { useState, useEffect } from 'react';
import { FileText, Search, AlertTriangle, ShieldCheck, Database, Calendar, Clock, ArrowUpDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';

interface ScanLog {
  id: number;
  scan_date: string;
  scan_type: string;
  files_scanned: number;
  threats_found: number;
  duration_ms: number;
}

export function LogsPage() {
  const [logs, setLogs] = useState<ScanLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  useEffect(() => {
    async function loadLogs() {
      // @ts-ignore
      if (window.electron?.scan) {
        try {
          // @ts-ignore
          const history = await window.electron.scan.getHistory();
          setLogs(history);
        } catch (err) {
          console.error('Failed to get scan history', err);
        }
      } else {
        // Mock data
        setLogs([
          { id: 1, scan_date: '2026-07-21 11:24:50', scan_type: 'quick', files_scanned: 154, threats_found: 0, duration_ms: 1200 },
          { id: 2, scan_date: '2026-07-20 18:30:11', scan_type: 'full', files_scanned: 8520, threats_found: 1, duration_ms: 15200 },
          { id: 3, scan_date: '2026-07-19 14:15:00', scan_type: 'custom', files_scanned: 430, threats_found: 0, duration_ms: 2100 }
        ]);
      }
      setLoading(false);
    }
    loadLogs();
  }, []);

  const formatLocalDate = (dbDate: string) => {
    try {
      if (!dbDate) return 'Unknown Date';
      const normalizedDate = dbDate.includes('T') ? dbDate : dbDate.replace(' ', 'T');
      const date = new Date(normalizedDate);
      return date.toLocaleDateString(undefined, { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return dbDate || 'Unknown Date';
    }
  };

  const filteredLogs = logs
    .filter((log) => {
      if (!log) return false;
      const scanType = log.scan_type || 'unknown';
      const scanned = log.files_scanned !== null && log.files_scanned !== undefined ? log.files_scanned.toString() : '0';
      const threats = log.threats_found !== null && log.threats_found !== undefined ? log.threats_found.toString() : '0';

      const matchSearch = scanType.toLowerCase().includes(searchTerm.toLowerCase()) || 
        scanned.includes(searchTerm) ||
        threats.includes(searchTerm);
      const matchType = typeFilter === 'all' || scanType === typeFilter;
      return matchSearch && matchType;
    })
    .sort((a, b) => {
      const dateA = a ? (a.scan_date || (a as any).timestamp || '2026-07-21 00:00:00') : '2026-07-21 00:00:00';
      const dateB = b ? (b.scan_date || (b as any).timestamp || '2026-07-21 00:00:00') : '2026-07-21 00:00:00';
      const timeA = new Date(dateA.includes('T') ? dateA : dateA.replace(' ', 'T')).getTime() || 0;
      const timeB = new Date(dateB.includes('T') ? dateB : dateB.replace(' ', 'T')).getTime() || 0;
      return sortOrder === 'desc' ? timeB - timeA : timeA - timeB;
    });

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <FileText size={40} className="text-primary" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-textMain">Scan Logs</h1>
            <p className="text-textSecondary mt-1">Audit log database containing historical system scan runs.</p>
          </div>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
          className="flex items-center gap-2"
        >
          <ArrowUpDown size={14} />
          Sort: {sortOrder === 'desc' ? 'Newest' : 'Oldest'}
        </Button>
      </div>

      {/* Filters Area */}
      <div className="flex flex-wrap md:flex-nowrap gap-4 items-center bg-card p-4 rounded-2xl border border-border shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-textSecondary" size={18} />
          <input
            type="text"
            placeholder="Search by scans or threats..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-background border border-border rounded-xl py-2 pl-11 pr-4 text-sm focus:outline-none focus:border-primary text-textMain"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="bg-background border border-border rounded-xl py-2 px-4 text-sm focus:outline-none focus:border-primary text-textMain"
        >
          <option value="all">All Scan Types</option>
          <option value="quick">Quick Scan</option>
          <option value="full">Full Scan</option>
          <option value="custom">Custom Scan</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-12 text-textSecondary flex flex-col items-center gap-2">
          <Database className="animate-pulse text-primary" size={48} />
          <span>Fetching database rows...</span>
        </div>
      ) : filteredLogs.length === 0 ? (
        <Card className="text-center py-16">
          <CardContent className="flex flex-col items-center gap-6">
            <div className="bg-gray-50 p-6 rounded-full">
              <ShieldCheck size={64} className="text-gray-400" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-semibold text-textMain">No Logs Found</h3>
              <p className="text-textSecondary">Try adjusting your search filters or run a new scan.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-background text-textSecondary text-sm">
                    <th className="p-4 font-semibold">Scan Date</th>
                    <th className="p-4 font-semibold">Scan Type</th>
                    <th className="p-4 font-semibold">Files Scanned</th>
                    <th className="p-4 font-semibold">Threats Found</th>
                    <th className="p-4 font-semibold text-right">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="border-b border-border hover:bg-gray-50/50">
                      <td className="p-4 font-semibold text-textMain">
                        <span className="flex items-center gap-2">
                          <Calendar size={14} className="text-textSecondary" />
                          {formatLocalDate(log.scan_date || (log as any).timestamp)}
                        </span>
                      </td>
                      <td className="p-4 capitalize text-textMain font-medium">
                        <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md text-xs border border-blue-100">
                          {log.scan_type}
                        </span>
                      </td>
                      <td className="p-4 text-textMain">
                        {(log.files_scanned ?? 0).toLocaleString()}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${log.threats_found > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                          {log.threats_found > 0 ? <AlertTriangle size={12} /> : <ShieldCheck size={12} />}
                          {log.threats_found ?? 0} threats
                        </span>
                      </td>
                      <td className="p-4 text-right text-sm text-textSecondary">
                        <span className="flex items-center justify-end gap-1">
                          <Clock size={12} />
                          {((log.duration_ms || 0) / 1000).toFixed(1)}s
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
