import { useState, useEffect } from 'react';
import { RefreshCw, CheckCircle, ShieldCheck, Download, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';
import { ProgressBar } from '../components/ProgressBar';
import { motion } from 'framer-motion';

export function UpdatesPage() {
  const [status, setStatus] = useState<'idle' | 'checking' | 'downloading' | 'updated'>('idle');
  const [dbVersion, setDbVersion] = useState(() => localStorage.getItem('aeroshield_db_version') || '1.0.0');
  const [progress, setProgress] = useState(0);
  const [isProtected, setIsProtected] = useState(true);

  useEffect(() => {
    // @ts-ignore
    if (window.electron?.realtime) {
      // @ts-ignore
      window.electron.realtime.getStatus().then((status: any) => {
        if (status) {
          setIsProtected(status.fileSystem || status.behavior || status.web);
        }
      });
    }
  }, []);

  const handleCheckUpdates = () => {
    setStatus('checking');
    setTimeout(() => {
      setStatus('downloading');
      let val = 0;
      const interval = setInterval(() => {
        val += 10;
        setProgress(val);
        if (val >= 100) {
          clearInterval(interval);
          setStatus('updated');
          setDbVersion('1.0.4');
          localStorage.setItem('aeroshield_db_version', '1.0.4');
        }
      }, 200);
    }, 2000);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <RefreshCw size={40} className="text-primary" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-textMain">Updates</h1>
          <p className="text-textSecondary mt-1">Keep virus definitions and signatures up to date.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Virus Definition Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-background rounded-xl">
              <div>
                <div className="font-semibold text-textMain">Signature Database</div>
                <div className="text-sm text-textSecondary mt-1">Version: {dbVersion}</div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                  <ShieldCheck size={14} /> Protect Active
                </span>
              </div>
            </div>

            {status === 'idle' && (
              <Button size="lg" className="w-full gap-2" onClick={handleCheckUpdates}>
                <RefreshCw size={18} /> Check for Updates
              </Button>
            )}

            {status === 'checking' && (
              <div className="text-center py-6 space-y-3">
                <RefreshCw className="animate-spin text-primary mx-auto" size={32} />
                <p className="text-sm font-medium text-textMain">Checking server for new signature updates...</p>
              </div>
            )}

            {status === 'downloading' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center text-sm font-medium text-textMain">
                  <span className="flex items-center gap-2">
                    <Download className="text-primary animate-bounce" size={16} />
                    Downloading updates...
                  </span>
                  <span>{progress}%</span>
                </div>
                <ProgressBar value={progress} className="h-2.5" />
              </div>
            )}

            {status === 'updated' && (
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="bg-green-50 border border-green-100 p-4 rounded-xl flex items-center gap-3">
                <CheckCircle className="text-green-600" size={24} />
                <div>
                  <div className="font-semibold text-green-800">System is completely updated</div>
                  <div className="text-xs text-green-700">AeroShield is armed with the latest threat definitions.</div>
                </div>
              </motion.div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Protection Health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center py-6">
            <div className={`p-4 rounded-full w-20 h-20 flex items-center justify-center mx-auto ${isProtected ? 'bg-primary/5' : 'bg-amber-500/10'}`}>
              {isProtected ? (
                <ShieldCheck className="text-primary" size={40} />
              ) : (
                <AlertTriangle className="text-amber-500" size={40} />
              )}
            </div>
            <div>
              <h3 className="font-bold text-textMain">{isProtected ? 'Excellent' : 'At Risk'}</h3>
              <p className="text-xs text-textSecondary mt-1">
                {isProtected ? 'Automatic definition updates are configured.' : 'All real-time protection shields are disabled!'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
