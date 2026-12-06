import { useState, useEffect } from 'react';
import { ShieldAlert, Trash2, RotateCcw, AlertTriangle, ShieldCheck, Database } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';
import { motion, AnimatePresence } from 'framer-motion';

interface QuarantinedItem {
  id: number;
  file_name: string;
  original_path: string;
  detection: string;
  timestamp: string;
}

export function QuarantinePage() {
  const [items, setItems] = useState<QuarantinedItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchItems = async () => {
    // @ts-ignore
    if (window.electron?.quarantine) {
      try {
        // @ts-ignore
        const list = await window.electron.quarantine.list();
        setItems(list);
      } catch (err) {
        console.error(err);
      }
    } else {
      // Mock fallback
      setItems([
        {
          id: 1,
          file_name: 'suspicious_malware.exe',
          original_path: 'C:\\Users\\dell\\Downloads\\suspicious_malware.exe',
          detection: 'EICAR Test Signature',
          timestamp: '2026-07-21 12:10:45',
        }
      ]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleDelete = async (id: number) => {
    // @ts-ignore
    if (window.electron?.quarantine) {
      // @ts-ignore
      const success = await window.electron.quarantine.delete(id);
      if (success) fetchItems();
    } else {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const handleRestore = async (id: number) => {
    // @ts-ignore
    if (window.electron?.quarantine) {
      // @ts-ignore
      const success = await window.electron.quarantine.restore(id);
      if (success) fetchItems();
    } else {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const handlePurgeAll = async () => {
    for (const item of items) {
      await handleDelete(item.id);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <ShieldAlert size={40} className="text-red-500" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-textMain">Quarantine</h1>
            <p className="text-textSecondary mt-1">Isolated malicious files that pose a risk to your device.</p>
          </div>
        </div>
        {items.length > 0 && (
          <Button variant="danger" size="sm" onClick={handlePurgeAll}>
            Delete All
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <Card className="text-center py-16">
          <CardContent className="flex flex-col items-center gap-6">
            <div className="bg-green-50 p-6 rounded-full">
              <ShieldCheck size={64} className="text-green-600" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-semibold text-textMain">Quarantine is empty</h3>
              <p className="text-textSecondary">No malicious items have been isolated on your computer.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-background text-textSecondary text-sm">
                    <th className="p-4 font-semibold">File Details</th>
                    <th className="p-4 font-semibold">Detection Type</th>
                    <th className="p-4 font-semibold">Date Isolated</th>
                    <th className="p-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {items.map((item) => (
                      <motion.tr 
                        key={item.id} 
                        layout 
                        exit={{ opacity: 0, x: -30 }}
                        className="border-b border-border hover:bg-gray-50/50"
                      >
                        <td className="p-4">
                          <div className="font-semibold text-textMain">{item.file_name}</div>
                          <div className="text-xs text-textSecondary truncate max-w-xs md:max-w-md font-mono mt-0.5" title={item.original_path}>
                            {item.original_path}
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                            <AlertTriangle size={12} /> {item.detection}
                          </span>
                        </td>
                        <td className="p-4 text-sm text-textSecondary">
                          {item.timestamp}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="secondary" size="icon" title="Restore File" onClick={() => handleRestore(item.id)}>
                              <RotateCcw size={16} />
                            </Button>
                            <Button variant="danger" size="icon" title="Delete File" onClick={() => handleDelete(item.id)}>
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
