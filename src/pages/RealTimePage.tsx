import { useState, useEffect } from 'react';
import { Eye, Shield, AlertTriangle, ShieldCheck, Activity, Cpu, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';
import { motion } from 'framer-motion';

interface ProtectionEvent {
  id: string;
  type: 'info' | 'success' | 'warning';
  msg: string;
  time: string;
}

export function RealTimePage() {
  const [fileSystemActive, setFileSystemActive] = useState(true);
  const [behaviorShield, setBehaviorShield] = useState(true);
  const [webShield, setWebShield] = useState(false);

  const [stats, setStats] = useState({
    filesScanned: 0,
    threatsDetected: 0,
    filesQuarantined: 0,
  });

  const [scanSettings, setScanSettings] = useState({
    heuristics: true,
    yara: true,
    cloud: false,
    maxSize: 50 * 1024 * 1024,
    exclusions: [] as string[]
  });

  const [events, setEvents] = useState<ProtectionEvent[]>([
    { id: '1', type: 'info', msg: 'System hooks registered successfully.', time: new Date().toLocaleTimeString() },
    { id: '2', type: 'info', msg: 'Real-time defensive shields activated.', time: new Date().toLocaleTimeString() },
  ]);

  // Sync stats and initial configurations
  useEffect(() => {
    const updateStats = async () => {
      // @ts-ignore
      if (window.electron?.realtime) {
        // @ts-ignore
        const currentStats = await window.electron.realtime.getStatus();
        if (currentStats) {
          setFileSystemActive(currentStats.fileSystem);
          setBehaviorShield(currentStats.behavior);
          setWebShield(currentStats.web);
        }

        // @ts-ignore
        const res = await window.electron.realtime.stats();
        if (res) {
          setStats({
            filesScanned: res.filesScanned || 0,
            threatsDetected: res.threatsDetected || 0,
            filesQuarantined: res.filesQuarantined || 0,
          });
          if (res.settings) {
            setScanSettings(res.settings);
          }
        }
      }
    };

    updateStats();
    const interval = setInterval(updateStats, 1500);

    // Listen for alerts
    // @ts-ignore
    if (window.electron?.realtime) {
      // @ts-ignore
      const unsubscribeAlert = window.electron.realtime.onAlert((alert: any) => {
        setEvents(prev => [
          {
            id: String(Date.now() + Math.random()),
            type: 'warning',
            msg: `BLOCKED: ${alert.name} - ${alert.detection}`,
            time: new Date().toLocaleTimeString()
          },
          ...prev.slice(0, 19)
        ]);
      });

      // @ts-ignore
      const unsubscribeSuccess = window.electron.realtime.onScanSuccess((log: any) => {
        setEvents(prev => [
          {
            id: String(Date.now() + Math.random()),
            type: 'success',
            msg: `SCANNED SAFE: ${log.name}`,
            time: new Date().toLocaleTimeString()
          },
          ...prev.slice(0, 19)
        ]);
      });

      return () => {
        clearInterval(interval);
        unsubscribeAlert();
        unsubscribeSuccess();
      };
    }

    return () => clearInterval(interval);
  }, []);

  const handleToggleShield = async (shield: 'fileSystem' | 'behavior' | 'web', currentVal: boolean) => {
    const nextVal = !currentVal;
    // @ts-ignore
    if (window.electron?.realtime) {
      // @ts-ignore
      const status = await window.electron.realtime.toggle({ shield, active: nextVal });
      setFileSystemActive(status.fileSystem);
      setBehaviorShield(status.behavior);
      setWebShield(status.web);
    } else {
      if (shield === 'fileSystem') setFileSystemActive(nextVal);
      if (shield === 'behavior') setBehaviorShield(nextVal);
      if (shield === 'web') setWebShield(nextVal);
    }
  };

  const handleUpdateScanSetting = async (key: string, value: any) => {
    const updated = { ...scanSettings, [key]: value };
    setScanSettings(updated);
    // @ts-ignore
    if (window.electron?.realtime) {
      // @ts-ignore
      await window.electron.realtime.updateSettings(updated);
    }
  };

  const anyShieldActive = fileSystemActive || behaviorShield || webShield;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Eye size={40} className={anyShieldActive ? "text-primary" : "text-textSecondary"} />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-textMain">Real-Time Protection</h1>
            <p className="text-textSecondary mt-1">Continuous background filesystem watcher and active security shields.</p>
          </div>
        </div>
        <div>
          <span className={`text-sm font-semibold px-3 py-1 rounded-full ${anyShieldActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {anyShieldActive ? 'Active' : 'Disabled'}
          </span>
        </div>
      </div>

      {/* Core statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="text-center py-6">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-semibold text-textSecondary uppercase tracking-wider">Files Scanned Today</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-extrabold text-textMain">{stats.filesScanned}</p>
          </CardContent>
        </Card>
        <Card className="text-center py-6">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-semibold text-textSecondary uppercase tracking-wider">Threats Blocked</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-extrabold text-red-600">{stats.threatsDetected}</p>
          </CardContent>
        </Card>
        <Card className="text-center py-6">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-semibold text-textSecondary uppercase tracking-wider">Files Quarantined</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-extrabold text-amber-600">{stats.filesQuarantined}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 space-y-4">
          <CardHeader>
            <CardTitle>Defensive Shields</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex justify-between items-center p-4 bg-background border border-border rounded-xl">
              <div className="flex items-start gap-4">
                <Shield className="text-primary mt-1" size={24} />
                <div>
                  <h3 className="font-semibold text-textMain text-sm">File System Shield</h3>
                  <p className="text-xs text-textSecondary mt-0.5">Scans opened, created, and modified files in real-time.</p>
                </div>
              </div>
              <button 
                onClick={() => handleToggleShield('fileSystem', fileSystemActive)}
                className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 focus:outline-none ${fileSystemActive ? 'bg-primary' : 'bg-gray-300'}`}
              >
                <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-200 ${fileSystemActive ? 'translate-x-6' : 'translate-x-0'}`} />
              </button>
            </div>

            <div className="flex justify-between items-center p-4 bg-background border border-border rounded-xl">
              <div className="flex items-start gap-4">
                <Activity className="text-amber-500 mt-1" size={24} />
                <div>
                  <h3 className="font-semibold text-textMain text-sm">Behavior Shield</h3>
                  <p className="text-xs text-textSecondary mt-0.5">Detects zero-day threats by monitoring suspicious execution paths.</p>
                </div>
              </div>
              <button 
                onClick={() => handleToggleShield('behavior', behaviorShield)}
                className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 focus:outline-none ${behaviorShield ? 'bg-primary' : 'bg-gray-300'}`}
              >
                <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-200 ${behaviorShield ? 'translate-x-6' : 'translate-x-0'}`} />
              </button>
            </div>

            <div className="flex justify-between items-center p-4 bg-background border border-border rounded-xl">
              <div className="flex items-start gap-4">
                <Eye className="text-green-500 mt-1" size={24} />
                <div>
                  <h3 className="font-semibold text-textMain text-sm">Web Shield</h3>
                  <p className="text-xs text-textSecondary mt-0.5">Blocks malware script payloads and suspicious downloads.</p>
                </div>
              </div>
              <button 
                onClick={() => handleToggleShield('web', webShield)}
                className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 focus:outline-none ${webShield ? 'bg-primary' : 'bg-gray-300'}`}
              >
                <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-200 ${webShield ? 'translate-x-6' : 'translate-x-0'}`} />
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Engine Settings */}
        <Card className="space-y-4">
          <CardHeader>
            <CardTitle>Engine Configurations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-textMain">Heuristic Analysis</span>
              <input
                type="checkbox"
                checked={scanSettings.heuristics}
                onChange={(e) => handleUpdateScanSetting('heuristics', e.target.checked)}
                className="w-4 h-4 accent-primary cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-textMain">YARA Scanning</span>
              <input
                type="checkbox"
                checked={scanSettings.yara}
                onChange={(e) => handleUpdateScanSetting('yara', e.target.checked)}
                className="w-4 h-4 accent-primary cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-textMain">Cloud Reputation</span>
              <input
                type="checkbox"
                checked={scanSettings.cloud}
                onChange={(e) => handleUpdateScanSetting('cloud', e.target.checked)}
                className="w-4 h-4 accent-primary cursor-pointer"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Live Activity Feed</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-60 overflow-y-auto divide-y divide-border scrollbar-hide">
            {events.map((evt) => (
              <div key={evt.id} className="flex justify-between py-2 text-xs font-mono">
                <div className="flex items-center gap-2 truncate">
                  <span className={`w-2 h-2 rounded-full ${evt.type === 'warning' ? 'bg-red-500' : evt.type === 'success' ? 'bg-green-500' : 'bg-blue-500'}`} />
                  <span className="text-textMain truncate">{evt.msg}</span>
                </div>
                <span className="text-textSecondary font-sans flex-shrink-0 pl-4">{evt.time}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

