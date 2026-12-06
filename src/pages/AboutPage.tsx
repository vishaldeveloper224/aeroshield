import { Info, Shield, HelpCircle, FileText, ExternalLink, Code2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';

export function AboutPage() {
  return (
    <div className="p-8 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Info size={40} className="text-primary" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-textMain">About</h1>
          <p className="text-textSecondary mt-1">Information about AeroShield Antivirus application and engine details.</p>
        </div>
      </div>

      <Card className="overflow-hidden border-none shadow-lg relative bg-gradient-to-br from-primary to-blue-700 text-white p-8">
        <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
          <div className="bg-white/20 p-6 rounded-3xl backdrop-blur-md">
            <Shield size={72} className="text-white" />
          </div>
          <div className="space-y-3">
            <h2 className="text-3xl font-extrabold tracking-tight">AeroShield Antivirus</h2>
            <p className="text-blue-100 max-w-lg">
              Next-generation security program designed to secure and protect client devices with extreme performance.
            </p>
            <div className="flex gap-6 text-sm font-medium">
              <div>Version: <span className="opacity-90">1.0.0</span></div>
              <div>License: <span className="opacity-90">MIT License</span></div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle size={20} className="text-primary" />
              Engine Specifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between py-1.5 border-b border-border text-textSecondary">
              <span>Scan Technology:</span>
              <span className="font-semibold text-textMain">SHA-256 Signature Comparison</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-border text-textSecondary">
              <span>Heuristic Engine:</span>
              <span className="font-semibold text-textMain">Armed (Active)</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-border text-textSecondary">
              <span>Database Version:</span>
              <span className="font-semibold text-textMain">1.0.0</span>
            </div>
            <div className="flex justify-between py-1.5 text-textSecondary">
              <span>Security Suite:</span>
              <span className="font-semibold text-textMain">AeroShield Antivirus</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText size={20} className="text-primary" />
              Company Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-textSecondary">
            <div>
              <h4 className="font-semibold text-textMain">AeroShield Security Solutions</h4>
              <p className="mt-1 text-xs leading-relaxed">
                Dedicated to providing next-generation digital defense systems, endpoint shielding, and intelligent antivirus threat analysis for Windows environments.
              </p>
            </div>
            <div className="pt-2 border-t border-border space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>Company Name:</span>
                <span className="font-semibold text-textMain">AeroShield Security Solutions Pvt. Ltd.</span>
              </div>
              <div className="flex justify-between">
                <span>Developer Team:</span>
                <span className="font-semibold text-textMain">AeroShield Core Dev Team</span>
              </div>
              <div className="flex justify-between">
                <span>Corporate Headquarters:</span>
                <span className="font-semibold text-textMain">Gurugram, Haryana, India</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Code2 size={18} />
            </div>
            <span className="text-textSecondary">
              Designed &amp; Developed by <span className="font-semibold text-textMain">Vishal</span>
            </span>
          </div>
          <a
            href="https://vishaldeveloper224.github.io/portfolio/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-primary text-white hover:bg-primaryHover transition-colors"
          >
            <span>Portfolio</span>
            <ExternalLink size={15} />
          </a>
        </div>
      </Card>
    </div>
  );
}
