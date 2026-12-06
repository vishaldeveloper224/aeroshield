import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';
import { Brain, ShieldAlert, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export function AiAnalysisPage() {
  const [fileInput, setFileInput] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any | null>(null);

  const handleAnalyze = () => {
    if (!fileInput.trim()) return;
    setAnalyzing(true);
    setResult(null);

    setTimeout(() => {
      // Mock AI calculation
      const score = Math.floor(Math.random() * 100);
      let threatClass = 'Clean / Trustworthy';
      let riskLevel = 'Low';
      if (score > 75) {
        threatClass = 'Heuristic.Trojan.Generic';
        riskLevel = 'High';
      } else if (score > 40) {
        threatClass = 'Suspicious.PUP.Adware';
        riskLevel = 'Medium';
      }

      setResult({
        score,
        riskLevel,
        threatClass,
        reputation: score > 70 ? 'Poor' : score > 35 ? 'Neutral' : 'Excellent',
        confidence: 94,
        heuristics: [
          { rule: 'Unsigned executable binary header', triggered: score > 30 },
          { rule: 'References sensitive registry keys (startup)', triggered: score > 50 },
          { rule: 'Attempts to bind socket ports', triggered: score > 70 },
          { rule: 'Utilizes packers / obfuscation detectors', triggered: score > 80 }
        ]
      });
      setAnalyzing(false);
    }, 1500);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Brain size={40} className="text-primary" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-textMain">AI Threat Analysis</h1>
          <p className="text-textSecondary mt-1">Deep heuristic inspection and neural file safety analysis.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Scan File with Neural Engine</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Enter absolute file path to analyze..."
              value={fileInput}
              onChange={(e) => setFileInput(e.target.value)}
              className="flex-1 bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-textMain outline-none focus:border-primary"
            />
            <Button onClick={handleAnalyze} disabled={analyzing || !fileInput.trim()}>
              {analyzing ? 'Analyzing Heuristics...' : 'Analyze Safety'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {analyzing && (
        <div className="py-12 text-center space-y-4">
          <Brain className="animate-pulse text-primary mx-auto" size={48} />
          <p className="text-sm font-medium text-textSecondary">Deep inspecting file behavior pathways...</p>
        </div>
      )}

      {result && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="md:col-span-1 text-center py-8 space-y-4">
            <h3 className="font-bold text-textSecondary">Overall Risk Score</h3>
            <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="64" cy="64" r="54" strokeWidth="8" stroke="var(--color-border)" fill="transparent" />
                <circle
                  cx="64"
                  cy="64"
                  r="54"
                  strokeWidth="8"
                  stroke={result.score > 70 ? '#EF4444' : result.score > 35 ? '#F59E0B' : '#10B981'}
                  fill="transparent"
                  strokeDasharray={339.29}
                  strokeDashoffset={339.29 - (339.29 * result.score) / 100}
                  className="transition-all duration-1000"
                />
              </svg>
              <span className="absolute text-4xl font-extrabold text-textMain">{result.score}%</span>
            </div>
            <div>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                result.riskLevel === 'High' ? 'bg-red-100 text-red-700' : result.riskLevel === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'
              }`}>
                {result.riskLevel} Risk Level
              </span>
            </div>
          </Card>

          <Card className="md:col-span-2 space-y-6">
            <CardHeader className="pb-2">
              <CardTitle>Threat Classification Summary</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-border p-4 rounded-xl">
                <span className="text-xs font-semibold text-textSecondary">Reputation Status</span>
                <p className="text-lg font-bold text-textMain mt-1">{result.reputation}</p>
              </div>
              <div className="border border-border p-4 rounded-xl">
                <span className="text-xs font-semibold text-textSecondary">Neural Confidence Rating</span>
                <p className="text-lg font-bold text-textMain mt-1">{result.confidence}%</p>
              </div>
              <div className="border border-border p-4 rounded-xl md:col-span-2">
                <span className="text-xs font-semibold text-textSecondary">Threat Classifier Tag</span>
                <p className="text-lg font-bold text-textMain mt-1 flex items-center gap-2">
                  {result.score > 35 ? <ShieldAlert className="text-red-500" size={20} /> : <CheckCircle className="text-green-500" size={20} />}
                  {result.threatClass}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-3">
            <CardHeader>
              <CardTitle>Behavioral Heuristic Details</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {result.heuristics.map((h: any, idx: number) => (
                <div key={idx} className="flex justify-between items-center py-3 text-sm">
                  <span className="text-textMain font-medium">{h.rule}</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${h.triggered ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500'}`}>
                    {h.triggered ? 'Triggered' : 'Not Triggered'}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
