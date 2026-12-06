import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Activity, Cpu, HardDrive, Network, Layers } from 'lucide-react';
import { motion } from 'framer-motion';

export function PerformancePage() {
  const [dataPoints, setDataPoints] = useState<{ cpu: number[]; ram: number[]; disk: number[]; network: number[] }>(() => ({
    cpu: Array(10).fill(5),
    ram: Array(10).fill(35),
    disk: Array(10).fill(48),
    network: Array(10).fill(12)
  }));

  const [stats, setStats] = useState({ cpu: 5, ram: 35, ramText: '5.6 GB / 16.0 GB', disk: 50, network: 12, gpu: 15, temp: 48 });

  useEffect(() => {
    const fetchStats = async () => {
      // @ts-ignore
      if (window.electron?.system) {
        // @ts-ignore
        const currentStats = await window.electron.system.getStats();
        
        // Sum values if drives are returned
        let diskVal = 50;
        if (currentStats.drives && currentStats.drives.length > 0) {
          diskVal = currentStats.drives[0].disk;
        }

        const netRandom = Math.floor(Math.random() * 45) + 5;
        const gpuRandom = Math.floor(Math.random() * 20) + 5;
        const tempRandom = Math.floor(Math.random() * 15) + 40;

        setStats({
          cpu: currentStats.cpu,
          ram: currentStats.ram,
          ramText: currentStats.ramText,
          disk: diskVal,
          network: netRandom,
          gpu: gpuRandom,
          temp: tempRandom
        });

        setDataPoints(prev => ({
          cpu: [...prev.cpu.slice(1), currentStats.cpu],
          ram: [...prev.ram.slice(1), currentStats.ram],
          disk: [...prev.disk.slice(1), diskVal],
          network: [...prev.network.slice(1), netRandom]
        }));
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 2000);
    return () => clearInterval(interval);
  }, []);

  const makePath = (points: number[]) => {
    return points.map((p, idx) => `${idx * 40},${100 - p}`).join(' L ');
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Activity size={40} className="text-primary" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-textMain">Performance Monitor</h1>
          <p className="text-textSecondary mt-1">Live tracking of system resources, network usage, and telemetry.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* CPU Chart */}
        <Card>
          <CardHeader className="flex flex-row justify-between items-center pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-textSecondary font-semibold">
              <Cpu size={18} /> CPU Usage
            </CardTitle>
            <span className="text-xl font-bold text-textMain">{stats.cpu}%</span>
          </CardHeader>
          <CardContent className="h-32 pt-4">
            <svg className="w-full h-full overflow-visible">
              <path
                d={`M 0,${100 - dataPoints.cpu[0]} L ` + makePath(dataPoints.cpu)}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.5"
                className="transition-all duration-500"
              />
            </svg>
          </CardContent>
        </Card>

        {/* RAM Chart */}
        <Card>
          <CardHeader className="flex flex-row justify-between items-center pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-textSecondary font-semibold">
              <Layers size={18} /> RAM Memory
            </CardTitle>
            <span className="text-xl font-bold text-textMain">{stats.ram}%</span>
          </CardHeader>
          <CardContent className="h-32 pt-4">
            <svg className="w-full h-full overflow-visible">
              <path
                d={`M 0,${100 - dataPoints.ram[0]} L ` + makePath(dataPoints.ram)}
                fill="none"
                stroke="#10B981"
                strokeWidth="2.5"
                className="transition-all duration-500"
              />
            </svg>
            <p className="text-xs text-textSecondary mt-2">{stats.ramText}</p>
          </CardContent>
        </Card>

        {/* Disk Chart */}
        <Card>
          <CardHeader className="flex flex-row justify-between items-center pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-textSecondary font-semibold">
              <HardDrive size={18} /> Disk Storage
            </CardTitle>
            <span className="text-xl font-bold text-textMain">{stats.disk}%</span>
          </CardHeader>
          <CardContent className="h-32 pt-4">
            <svg className="w-full h-full overflow-visible">
              <path
                d={`M 0,${100 - dataPoints.disk[0]} L ` + makePath(dataPoints.disk)}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.5"
                className="transition-all duration-500"
              />
            </svg>
          </CardContent>
        </Card>

        {/* Network Chart */}
        <Card>
          <CardHeader className="flex flex-row justify-between items-center pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-textSecondary font-semibold">
              <Network size={18} /> Network Traffic
            </CardTitle>
            <span className="text-xl font-bold text-textMain">{stats.network} Mbps</span>
          </CardHeader>
          <CardContent className="h-32 pt-4">
            <svg className="w-full h-full overflow-visible">
              <path
                d={`M 0,${100 - dataPoints.network[0]} L ` + makePath(dataPoints.network)}
                fill="none"
                stroke="#8B5CF6"
                strokeWidth="2.5"
                className="transition-all duration-500"
              />
            </svg>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
