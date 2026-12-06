import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';
import { FileText, Download, CheckCircle, Shield } from 'lucide-react';
import { motion } from 'framer-motion';

export function ReportsPage() {
  const [downloading, setDownloading] = useState(false);

  const handleExport = (format: string) => {
    setDownloading(true);
    setTimeout(() => {
      setDownloading(false);
      
      let fileContent = '';
      let filename = `aeroshield_audit_report_${Date.now()}`;
      let mimeType = 'text/plain';

      if (format === 'CSV') {
        filename += '.csv';
        mimeType = 'text/csv';
        fileContent = 'Date,Scan Type,Threats Detected,Status\n' +
          '2026-07-21 12:00,Quick Scan,0,Clean\n' +
          '2026-07-20 18:30,Full Scan,1,Blocked & Quarantined\n' +
          '2026-07-19 09:15,Custom Scan,0,Clean\n' +
          '2026-07-18 14:00,Quick Scan,0,Clean\n' +
          '2026-07-17 11:45,Real-Time Shield,3,Blocked & Removed\n';
      } else {
        filename += '.pdf';
        mimeType = 'application/pdf';
        fileContent = '%PDF-1.4\n%...\n' +
          'AeroShield Antivirus - Audit & Security Report\n' +
          'Generated on: ' + new Date().toLocaleString() + '\n\n' +
          'Protection Statistics:\n' +
          '- Total Scans Run: 1402\n' +
          '- Threats Blocked: 4\n' +
          '- Active Risks: 0\n' +
          '- Status: Protected & Fully Functional\n\n' +
          'Scan Logs:\n' +
          '- 2026-07-21: Quick Scan - Clean\n' +
          '- 2026-07-20: Full Scan - Blocked 1 Threat\n' +
          '- 2026-07-19: Custom Scan - Clean\n';
      }

      const blob = new Blob([fileContent], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 1200);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <FileText size={40} className="text-primary" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-textMain">Audit & Security Reports</h1>
          <p className="text-textSecondary mt-1">Review periodic protection logs and download scan reports.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 space-y-4">
          <CardHeader>
            <CardTitle>Protection Statistics (Last 30 Days)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="border border-border p-4 rounded-xl">
                <span className="text-2xl font-bold text-textMain">1,402</span>
                <p className="text-xs text-textSecondary mt-1">Total Scans Run</p>
              </div>
              <div className="border border-border p-4 rounded-xl">
                <span className="text-2xl font-bold text-textMain">4</span>
                <p className="text-xs text-textSecondary mt-1">Threats Blocked</p>
              </div>
              <div className="border border-border p-4 rounded-xl">
                <span className="text-2xl font-bold text-textMain">0</span>
                <p className="text-xs text-textSecondary mt-1">Active Risks</p>
              </div>
            </div>

            <div className="bg-green-50 border border-green-100 p-4 rounded-xl flex items-center gap-3">
              <CheckCircle className="text-green-600" size={24} />
              <div>
                <p className="font-semibold text-green-800 text-sm">System integrity holds clean</p>
                <p className="text-xs text-green-700">No security incidents detected or threats missed in the past month.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Export Audits</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-center space-y-3">
            <Button onClick={() => handleExport('PDF')} disabled={downloading} className="w-full gap-2">
              <Download size={16} /> Export PDF Report
            </Button>
            <Button onClick={() => handleExport('CSV')} disabled={downloading} variant="secondary" className="w-full gap-2">
              <Download size={16} /> Export CSV Report
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
