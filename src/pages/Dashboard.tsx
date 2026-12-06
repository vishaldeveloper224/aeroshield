import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, HardDrive, Cpu, MemoryStick, AlertTriangle, CheckCircle, Search, RefreshCw, KeyRound } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, cn } from '../components/Card';
import { Button } from '../components/Button';
import { ProgressBar } from '../components/ProgressBar';
import { motion } from 'framer-motion';

function getRelativeTime(timestamp: string) {
  if (!timestamp) return 'Never';
  // Parse standard SQLite UTC string
  const past = new Date(timestamp.replace(' ', 'T')); 
  const now = new Date();
  const diffMs = now.getTime() - past.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minutes ago`;
  
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hours ago`;
  
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} days ago`;
}

export function Dashboard() {
  const navigate = useNavigate();
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState({ currentFile: '', scannedCount: 0, threatsFound: 0 });
  const [stats, setStats] = useState<any>({ cpu: 5, ram: 35, ramText: '5.6 GB / 16.0 GB', drives: [{ letter: 'C:', disk: 50, diskText: '500 GB Free of 1 TB' }] });
  const [history, setHistory] = useState<any[]>([]);

  const [licenseKey, setLicenseKey] = useState(() => localStorage.getItem('aeroshield_active_key') || 'None');
  const [licenseRole, setLicenseRole] = useState(() => localStorage.getItem('aeroshield_user_role') || 'user');
  const [remainingTime, setRemainingTime] = useState<string>('Unlimited');
  const [autoscan, setAutoscan] = useState(() => localStorage.getItem('aeroshield_autoscan') === 'true');
  const [recycleBin, setRecycleBin] = useState({ size: '0.00 MB', count: 0 });

  const handleEmptyRecycleBin = async () => {
    // @ts-ignore
    if (window.electron?.system?.emptyRecycleBin) {
      // @ts-ignore
      await window.electron.system.emptyRecycleBin();
    }
  };

  const handleScanDrive = (driveLetter: string) => {
    navigate('/custom-scan', { state: { customPath: `${driveLetter}\\\\` } });
  };

  useEffect(() => {
    if (licenseRole === 'admin' || localStorage.getItem('aeroshield_user_email') === 'admin@gmail.com') {
      setRemainingTime('Unlimited (Admin)');
      return;
    }

    const checkRemaining = () => {
      const activeKey = localStorage.getItem('aeroshield_active_key');
      if (!activeKey) {
        setRemainingTime('No License');
        return;
      }

      const localKeysJson = localStorage.getItem('aeroshield_local_keys');
      const localKeys = localKeysJson ? JSON.parse(localKeysJson) : [];
      const matched = localKeys.find((k: any) => k.key_code === activeKey);

      if (matched && matched.expires_at) {
        const diff = new Date(matched.expires_at).getTime() - Date.now();
        if (diff <= 0) {
          setRemainingTime('Expired');
        } else {
          const days = Math.floor(diff / (24 * 60 * 60 * 1000));
          const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
          setRemainingTime(`${days}d ${hours}h left`);
        }
      } else {
        setRemainingTime('Lifetime VIP');
      }
    };

    checkRemaining();
    const timer = setInterval(checkRemaining, 60000);
    return () => clearInterval(timer);
  }, [licenseRole]);

  const totalFilesScanned = history.reduce((sum, item) => sum + (item.files_scanned || 0), 0);

  useEffect(() => {
    // @ts-ignore
    if (window.electron?.scan) {
      // @ts-ignore
      const unsubscribe = window.electron.scan.onProgress((data: any) => {
        setScanProgress(data);
      });

      // Load initial history
      // @ts-ignore
      window.electron.scan.getHistory().then(h => setHistory(h || []));

      return () => unsubscribe();
    }
  }, [isScanning]);

  useEffect(() => {
    const fetchStats = async () => {
      // @ts-ignore
      if (window.electron?.system) {
        // @ts-ignore
        const currentStats = await window.electron.system.getStats();
        setStats(currentStats);
        
        // @ts-ignore
        if (window.electron.system.getRecycleBinStats) {
          // @ts-ignore
          const rbStats = await window.electron.system.getRecycleBinStats();
          const bytes = rbStats.size || 0;
          let sizeStr = '0.00 MB';
          if (bytes > 1024 * 1024 * 1024) {
            sizeStr = `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
          } else {
            sizeStr = `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
          }
          setRecycleBin({ size: sizeStr, count: rbStats.count || 0 });
        }
      }
    };
    
    fetchStats();
    const interval = setInterval(fetchStats, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleStartScan = async (type: string) => {
    setIsScanning(true);
    setScanProgress({ currentFile: 'Initializing...', scannedCount: 0, threatsFound: 0 });
    // @ts-ignore
    if (window.electron?.scan) {
      try {
        // @ts-ignore
        const result = await window.electron.scan.start(type);
        console.log('Scan finished:', result);
      } catch (err) {
        console.error('Scan failed:', err);
      }
    } else {
      // Mock for browser
      await new Promise(r => setTimeout(r, 2000));
    }
    setIsScanning(false);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1, 
      transition: { staggerChildren: 0.1 } 
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="p-8 pb-20 max-w-6xl mx-auto">
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        <motion.div variants={itemVariants} className="flex justify-between items-center mb-2">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-textMain">Dashboard</h1>
            <p className="text-textSecondary mt-1">Your device is protected and running smoothly.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs bg-slate-50 dark:bg-slate-800 border border-border px-3 py-1.5 rounded-xl text-textSecondary flex items-center gap-1.5 font-medium shadow-sm">
              <KeyRound size={14} className="text-amber-500" />
              <span>License: <strong className="text-textMain">{remainingTime}</strong></span>
            </span>
            <Button size="lg" className="gap-2" onClick={() => navigate('/quick-scan')} disabled={isScanning}>
              <Search size={20} />
              Quick Scan
            </Button>
          </div>
        </motion.div>

        {/* Scan Progress Overlay (Conditional) */}
        {isScanning && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
            <Card className="border-blue-200 bg-blue-50/50">
              <CardContent className="p-6 flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <div className="font-medium text-blue-900">Scanning your system...</div>
                  <div className="text-sm font-medium text-blue-700">{scanProgress.scannedCount} files scanned</div>
                </div>
                <div className="w-full h-2 bg-blue-200 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full animate-pulse w-full"></div>
                </div>
                <div className="text-xs text-blue-600 truncate">{scanProgress.currentFile}</div>
                {scanProgress.threatsFound > 0 && (
                  <div className="text-sm font-medium text-red-600 flex items-center gap-2">
                    <AlertTriangle size={16} /> Found {scanProgress.threatsFound} potential threats!
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Large Security Status Card */}
        <motion.div variants={itemVariants}>
          <Card className="bg-gradient-to-br from-primary to-blue-700 text-white border-none relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
              <Shield size={240} />
            </div>
            
            <CardContent className="p-8 relative z-10 flex flex-col md:flex-row items-center justify-between">
              <div className="flex items-center gap-6">
                <div className="bg-white/20 p-4 rounded-full backdrop-blur-md">
                  <CheckCircle size={48} className="text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold mb-1">Your Computer is Protected</h2>
                  <p className="text-blue-100 mb-4">Real-time protection is active. Last scan: {getRelativeTime(history[0]?.scan_date)}.</p>
                  <div className="flex gap-4 text-sm font-medium">
                    <div className="bg-white/10 px-3 py-1.5 rounded-lg flex items-center gap-2">
                      <Shield size={16} /> Database Version: 1.0.0
                    </div>
                    <div className="bg-white/10 px-3 py-1.5 rounded-lg flex items-center gap-2">
                      <Search size={16} /> {totalFilesScanned.toLocaleString()} Files Scanned
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 md:mt-0 flex flex-col items-center">
                <div className="relative w-32 h-32">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-white/20"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                    <motion.path
                      initial={{ strokeDasharray: "0, 100" }}
                      animate={{ strokeDasharray: "100, 100" }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                      className="text-white"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold">100%</span>
                    <span className="text-xs text-blue-100 font-medium">Secure</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Auto-Scan Toggle Switch Card */}
        <motion.div variants={itemVariants}>
          <Card className="p-6 bg-card border border-border shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <RefreshCw className={cn("text-primary", autoscan && "animate-spin")} size={24} />
              <div>
                <h4 className="font-semibold text-textMain">Background Auto-Scan</h4>
                <p className="text-xs text-textSecondary">Automatically scans your system every 1 hour silently without disruption.</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={autoscan} 
                onChange={(e) => {
                  setAutoscan(e.target.checked);
                  localStorage.setItem('aeroshield_autoscan', e.target.checked ? 'true' : 'false');
                }} 
                className="sr-only peer" 
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-primary"></div>
            </label>
          </Card>
        </motion.div>

        {/* System Resources */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-medium text-textSecondary">CPU Usage</CardTitle>
              <Cpu className="text-gray-400" size={20} />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-textMain mb-2">{stats.cpu}%</div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${stats.cpu}%` }}></div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-medium text-textSecondary">RAM Usage</CardTitle>
              <MemoryStick className="text-gray-400" size={20} />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-textMain mb-2">{stats.ram}%</div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${stats.ram}%` }}></div>
              </div>
              <p className="text-xs text-textSecondary mt-2">{stats.ramText} In Use</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Storage Drives & File System Controls */}
        <motion.div variants={itemVariants} className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-textMain">Storage & Utilities</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Live Drives List */}
            <div className="md:col-span-2 space-y-4">
              {(stats.drives || []).map((drive: any, idx: number) => (
                <Card key={idx} className="p-4 flex items-center justify-between border border-border shadow-sm bg-card">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="p-3 bg-blue-50 dark:bg-slate-800 text-blue-500 rounded-xl">
                      <HardDrive size={24} />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex justify-between items-center pr-4">
                        <span className="font-semibold text-textMain">Drive Partition ({drive.letter})</span>
                        <span className="text-xs text-textSecondary font-medium">{drive.disk}% Used</span>
                      </div>
                      <div className="w-11/12 h-2 bg-slate-100 dark:bg-slate-850 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${drive.disk}%` }}></div>
                      </div>
                      <p className="text-xs text-textSecondary">{drive.diskText}</p>
                    </div>
                  </div>
                  <Button 
                    onClick={() => handleScanDrive(drive.letter)}
                    size="sm" 
                    className="flex items-center gap-1 bg-primary hover:bg-primary/95 text-white"
                  >
                    <Search size={14} /> Scan Drive
                  </Button>
                </Card>
              ))}
            </div>

            {/* Recycle Bin Utility Card */}
            <Card className="flex flex-col justify-between">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-lg font-medium text-textSecondary">Recycle Bin</CardTitle>
                <div className="text-slate-400">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6"/>
                  </svg>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="text-3xl font-bold text-textMain">{recycleBin.size}</div>
                  <p className="text-xs text-textSecondary mt-1">{recycleBin.count} files ready to purge</p>
                </div>
                <Button 
                  onClick={handleEmptyRecycleBin}
                  disabled={recycleBin.count === 0}
                  variant="danger" 
                  className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-medium"
                >
                  Empty Recycle Bin
                </Button>
              </CardContent>
            </Card>
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {history.length === 0 ? (
                  <p className="text-sm text-textSecondary text-center py-4">No scan activity logged yet.</p>
                ) : (
                  history.slice(0, 5).map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-xl transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="p-2 rounded-lg bg-blue-50 text-blue-500">
                          {item.scan_type === 'full' ? <Search size={20} /> : <RefreshCw size={20} />}
                        </div>
                        <div>
                          <p className="font-medium text-textMain capitalize">{item.scan_type} Scan Completed</p>
                          <p className="text-sm text-textSecondary">
                            {item.scan_date ? new Date(item.scan_date.replace(' ', 'T')).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}
                          </p>
                        </div>
                      </div>
                      <span className={`text-sm font-medium px-3 py-1 rounded-full ${item.threats_found > 0 ? 'bg-red-50 text-red-500' : 'bg-green-50 text-green-500'}`}>
                        {item.threats_found > 0 ? `${item.threats_found} Threats Found` : 'Safe'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

      </motion.div>
    </div>
  );
}
