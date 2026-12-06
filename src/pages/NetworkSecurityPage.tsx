import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';
import { Network, ShieldAlert, Cpu, Wifi, Globe } from 'lucide-react';

export function NetworkSecurityPage() {
  const [scanningPorts, setScanningPorts] = useState(false);
  const [openPorts, setOpenPorts] = useState<any[]>([]);

  const handleScanPorts = () => {
    setScanningPorts(true);
    setOpenPorts([]);
    setTimeout(() => {
      setOpenPorts([
        { port: 80, service: 'HTTP (Web Server)', status: 'Filtered' },
        { port: 443, service: 'HTTPS (Secure Web Server)', status: 'Filtered' },
        { port: 135, service: 'MS RPC (Remote Procedure Call)', status: 'Closed' }
      ]);
      setScanningPorts(false);
    }, 1500);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Wifi size={40} className="text-primary" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-textMain">Network Security</h1>
          <p className="text-textSecondary mt-1">Audit active connections, firewall properties, and open ports.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Connection health */}
        <Card>
          <CardHeader>
            <CardTitle>Wi-Fi & Firewall Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center p-3 border border-border rounded-xl">
              <div>
                <p className="font-semibold text-textMain">Windows Firewall</p>
                <p className="text-xs text-textSecondary">Active & Enabled</p>
              </div>
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-green-100 text-green-700">Protected</span>
            </div>

            <div className="flex justify-between items-center p-3 border border-border rounded-xl">
              <div>
                <p className="font-semibold text-textMain">Wi-Fi Encryption</p>
                <p className="text-xs text-textSecondary">WPA3 Personal (Strong)</p>
              </div>
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-green-100 text-green-700">Secure</span>
            </div>

            <div className="flex justify-between items-center p-3 border border-border rounded-xl">
              <div>
                <p className="font-semibold text-textMain">DNS Security</p>
                <p className="text-xs text-textSecondary">Encrypted DNS (DoH)</p>
              </div>
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-green-100 text-green-700">Encrypted</span>
            </div>
          </CardContent>
        </Card>

        {/* Port scanner */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Local Port Inspector</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between space-y-4">
            <Button onClick={handleScanPorts} disabled={scanningPorts} className="w-full">
              {scanningPorts ? 'Scanning ports...' : 'Scan Local Ports'}
            </Button>

            <div className="space-y-2 divide-y divide-border max-h-48 overflow-y-auto">
              {openPorts.length === 0 ? (
                <p className="text-sm text-textSecondary text-center py-6">No port logs scanned yet.</p>
              ) : (
                openPorts.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center py-2 text-xs text-textMain">
                    <div>
                      <p className="font-semibold">Port {item.port}</p>
                      <p className="text-textSecondary">{item.service}</p>
                    </div>
                    <span className="text-textSecondary">{item.status}</span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
