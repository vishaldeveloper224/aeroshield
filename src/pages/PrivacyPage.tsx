import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';
import { Eye, Mic, Clipboard, Key, ShieldCheck, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';

export function PrivacyPage() {
  const [webcamBlocked, setWebcamBlocked] = useState(false);
  const [micBlocked, setMicBlocked] = useState(false);
  const [clipboardLogs, setClipboardLogs] = useState<string[]>([]);
  const [password, setPassword] = useState('');
  const [passStrength, setPassStrength] = useState({ score: 0, text: 'Very Weak', color: 'bg-red-500' });

  // Simulate clipboard watcher
  useEffect(() => {
    const handleFocus = async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (text && !clipboardLogs.includes(text) && text.length < 100) {
          setClipboardLogs(prev => [text, ...prev.slice(0, 4)]);
        }
      } catch (err) {
        // Clipboard access might be blocked
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [clipboardLogs]);

  const checkPasswordStrength = (pass: string) => {
    setPassword(pass);
    if (!pass) {
      setPassStrength({ score: 0, text: 'Very Weak', color: 'bg-red-500' });
      return;
    }
    let score = 0;
    if (pass.length >= 8) score += 25;
    if (/[A-Z]/.test(pass)) score += 25;
    if (/[0-9]/.test(pass)) score += 25;
    if (/[^A-Za-z0-9]/.test(pass)) score += 25;

    let text = 'Very Weak';
    let color = 'bg-red-500';
    if (score >= 100) {
      text = 'Very Strong';
      color = 'bg-green-500';
    } else if (score >= 75) {
      text = 'Strong';
      color = 'bg-blue-500';
    } else if (score >= 50) {
      text = 'Moderate';
      color = 'bg-amber-500';
    }

    setPassStrength({ score, text, color });
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Eye size={40} className="text-primary" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-textMain">Privacy Shields</h1>
          <p className="text-textSecondary mt-1">Control access to your hardware devices and personal data.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Hardware Privacy */}
        <Card className="space-y-4">
          <CardHeader>
            <CardTitle>Hardware Toggles</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex justify-between items-center p-4 border border-border rounded-xl">
              <div className="flex items-center gap-3">
                <Eye className={webcamBlocked ? "text-red-500" : "text-primary"} size={24} />
                <div>
                  <div className="font-semibold text-textMain">Webcam Shield</div>
                  <div className="text-xs text-textSecondary">{webcamBlocked ? 'Blocked by AeroShield' : 'Monitored'}</div>
                </div>
              </div>
              <Button onClick={() => setWebcamBlocked(!webcamBlocked)} variant={webcamBlocked ? 'default' : 'secondary'} size="sm">
                {webcamBlocked ? 'Allow' : 'Block'}
              </Button>
            </div>

            <div className="flex justify-between items-center p-4 border border-border rounded-xl">
              <div className="flex items-center gap-3">
                <Mic className={micBlocked ? "text-red-500" : "text-primary"} size={24} />
                <div>
                  <div className="font-semibold text-textMain">Microphone Guard</div>
                  <div className="text-xs text-textSecondary">{micBlocked ? 'Muted / Blocked' : 'Monitored'}</div>
                </div>
              </div>
              <Button onClick={() => setMicBlocked(!micBlocked)} variant={micBlocked ? 'default' : 'secondary'} size="sm">
                {micBlocked ? 'Allow' : 'Block'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Clipboard Monitor */}
        <Card className="space-y-4">
          <CardHeader className="flex flex-row justify-between items-center">
            <CardTitle>Clipboard History Monitor</CardTitle>
            <Clipboard size={20} className="text-textSecondary" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {clipboardLogs.length === 0 ? (
                <p className="text-sm text-textSecondary text-center py-6">No clipboard logs detected.</p>
              ) : (
                clipboardLogs.map((log, idx) => (
                  <div key={idx} className="p-2.5 bg-background border border-border rounded-lg text-xs font-mono text-textMain truncate">
                    {log}
                  </div>
                ))
              )}
            </div>
            {clipboardLogs.length > 0 && (
              <Button onClick={() => setClipboardLogs([])} size="sm" variant="secondary" className="w-full">
                Clear Clipboard Log
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Password strength */}
        <Card className="md:col-span-2 space-y-4">
          <CardHeader>
            <CardTitle>Password Health Checker</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <input
                type="password"
                placeholder="Type a password to check its health strength..."
                value={password}
                onChange={(e) => checkPasswordStrength(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-textMain outline-none focus:border-primary"
              />
            </div>

            {password && (
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-semibold text-textMain">
                  <span className="flex items-center gap-1">
                    {passStrength.score >= 75 ? <ShieldCheck className="text-green-500" size={16} /> : <AlertTriangle className="text-amber-500" size={16} />}
                    Health: {passStrength.text}
                  </span>
                  <span>{passStrength.score}%</span>
                </div>
                <div className="w-full h-2.5 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div className={`h-full ${passStrength.color} transition-all duration-500`} style={{ width: `${passStrength.score}%` }} />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
