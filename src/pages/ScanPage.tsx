import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Shield, Zap, Search, FolderSearch, AlertTriangle, CheckCircle, RefreshCw, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';
import { ProgressBar } from '../components/ProgressBar';
import { motion } from 'framer-motion';

interface ScanProgress {
  currentFile: string;
  scannedCount: number;
  threatsFound: number;
}

interface ScanResult {
  scannedCount: number;
  threatsFound: number;
  threatFiles: string[];
  durationMs: number;
}

export function ScanPage() {
  const location = useLocation();
  const path = location.pathname;
  
  let scanType = 'quick';
  let title = 'Quick Scan';
  let description = 'Scans critical system locations like Downloads and Temp directories.';
  let icon = <Zap size={40} className="text-amber-500" />;

  if (path.includes('full')) {
    scanType = 'full';
    title = 'Full Scan';
    description = 'Deep scan targeting your entire user home directory and settings.';
    icon = <Search size={40} className="text-primary" />;
  } else if (path.includes('custom')) {
    scanType = 'custom';
    title = 'Custom Scan';
    description = 'Choose a specific folder to check for malware and malicious files.';
    icon = <FolderSearch size={40} className="text-green-500" />;
  }

  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'finished' | 'error'>('idle');
  const [progress, setProgress] = useState<ScanProgress>({ currentFile: '', scannedCount: 0, threatsFound: 0 });
  const [result, setResult] = useState<ScanResult | null>(null);

  useEffect(() => {
    // @ts-ignore
    if (!window.electron?.scan) return;
    // @ts-ignore
    const unsubscribe = window.electron.scan.onProgress((data: ScanProgress) => {
      setProgress(data);
    });
    return () => unsubscribe();
  }, []);

  const handleStartScan = async () => {
    setScanState('scanning');
    setProgress({ currentFile: 'Initializing...', scannedCount: 0, threatsFound: 0 });
    
    // @ts-ignore
    if (window.electron?.scan) {
      try {
        const exclusionsStr = localStorage.getItem('aeroshield_exclusions') || '[]';
        let exclusions: string[] = [];
        try {
          exclusions = JSON.parse(exclusionsStr);
        } catch (e) {}
        const targetPath = location.state?.customPath || '';
        // @ts-ignore
        const scanResult = await window.electron.scan.start({ scanType, targetPath, exclusions });
        if (scanResult) {
          setResult(scanResult);
          setScanState('finished');
        } else {
          setScanState('idle');
        }
      } catch (err) {
        console.error(err);
        setScanState('error');
      }
    } else {
      // Mock for browser
      let count = 0;
      const mockInterval = setInterval(() => {
        count += 5;
        setProgress({
          currentFile: `C:\\Users\\MockUser\\Documents\\file_${count}.dll`,
          scannedCount: count,
          threatsFound: count > 30 && count % 35 === 0 ? 1 : 0
        });
        if (count >= 100) {
          clearInterval(mockInterval);
          setResult({
            scannedCount: 100,
            threatsFound: 2,
            threatFiles: ['C:\\Users\\MockUser\\Documents\\malicious_crack.exe', 'C:\\Users\\MockUser\\Downloads\\suspicious_installer.msi'],
            durationMs: 3500
          });
          setScanState('finished');
        }
      }, 150);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        {icon}
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-textMain">{title}</h1>
          <p className="text-textSecondary mt-1">{description}</p>
        </div>
      </div>

      {scanState === 'idle' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="text-center py-12">
            <CardContent className="flex flex-col items-center gap-6">
              <div className="bg-primary/5 p-6 rounded-full">
                <Shield size={64} className="text-primary" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-semibold text-textMain">Ready to scan</h3>
                <p className="text-textSecondary max-w-md">
                  Click the button below to start scan. Please keep the app open during scanning.
                </p>
              </div>
              <Button size="lg" className="w-56" onClick={handleStartScan}>
                Start Scan
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {scanState === 'scanning' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Card className="p-6">
            <CardContent className="space-y-6">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <RefreshCw className="animate-spin text-primary" size={24} />
                  <span className="font-semibold text-textMain">Scanning in progress...</span>
                </div>
                <span className="text-sm font-medium text-textSecondary">{progress.scannedCount} files scanned</span>
              </div>

              <div className="space-y-2">
                <ProgressBar value={Math.min(100, (progress.scannedCount % 100) || 10)} className="h-3" />
                <p className="text-xs text-textSecondary truncate">{progress.currentFile}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
                <div className="bg-background p-4 rounded-xl text-center">
                  <div className="text-2xl font-bold text-textMain">{progress.scannedCount}</div>
                  <div className="text-xs text-textSecondary mt-1">Files Scanned</div>
                </div>
                <div className={`p-4 rounded-xl text-center ${progress.threatsFound > 0 ? 'bg-red-50 text-red-700' : 'bg-background text-textMain'}`}>
                  <div className="text-2xl font-bold">{progress.threatsFound}</div>
                  <div className="text-xs text-textSecondary mt-1">Threats Detected</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {scanState === 'finished' && result && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="overflow-hidden">
            <div className={`p-6 text-white flex items-center justify-between ${result.threatsFound > 0 ? 'bg-red-600' : 'bg-green-600'}`}>
              <div className="flex items-center gap-3">
                {result.threatsFound > 0 ? <AlertTriangle size={28} /> : <CheckCircle size={28} />}
                <div>
                  <h3 className="text-xl font-bold">
                    {result.threatsFound > 0 ? 'Threats Detected' : 'Scan Completed Successfully'}
                  </h3>
                  <p className="text-sm opacity-90">Scan finished in {(result.durationMs / 1000).toFixed(2)}s</p>
                </div>
              </div>
              <Button variant="secondary" className="bg-white/20 text-white hover:bg-white/30" onClick={() => setScanState('idle')}>
                Scan Again
              </Button>
            </div>
            <CardContent className="p-6 space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="border border-border p-4 rounded-xl text-center">
                  <div className="text-lg text-textSecondary">Total Scanned</div>
                  <div className="text-3xl font-bold text-textMain mt-1">{result.scannedCount}</div>
                </div>
                <div className="border border-border p-4 rounded-xl text-center">
                  <div className="text-lg text-textSecondary">Threats Found</div>
                  <div className="text-3xl font-bold mt-1 text-red-600">{result.threatsFound}</div>
                </div>
                <div className="border border-border p-4 rounded-xl text-center">
                  <div className="text-lg text-textSecondary">Duration</div>
                  <div className="text-3xl font-bold text-textMain mt-1">{(result.durationMs / 1000).toFixed(1)}s</div>
                </div>
              </div>

              {result.threatsFound > 0 && result.threatFiles && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-textMain flex items-center gap-2">
                    <XCircle className="text-red-500" size={20} />
                    Malicious files isolated:
                  </h4>
                  <div className="bg-red-50 border border-red-100 rounded-xl p-4 max-h-60 overflow-y-auto space-y-2">
                    {result.threatFiles.map((file, i) => (
                      <div key={i} className="text-sm font-mono text-red-800 break-all select-all">
                        {file}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
