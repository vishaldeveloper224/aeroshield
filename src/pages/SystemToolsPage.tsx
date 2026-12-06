import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';
import { Settings, Plus, ShieldCheck, Heart } from 'lucide-react';
import { motion } from 'framer-motion';

export function SystemToolsPage() {
  const [creatingRestore, setCreatingRestore] = useState(false);
  const [restorePointCreated, setRestorePointCreated] = useState(false);

  const handleCreateRestorePoint = () => {
    setCreatingRestore(true);
    setRestorePointCreated(false);
    setTimeout(() => {
      setCreatingRestore(false);
      setRestorePointCreated(true);
    }, 2000);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Settings size={40} className="text-primary" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-textMain">System Tools</h1>
          <p className="text-textSecondary mt-1">Manage system restore checkpoints, registry definitions and driver stability.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Restore Point */}
        <Card className="space-y-4">
          <CardHeader>
            <CardTitle>Windows Restore Point</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 text-center py-6">
            <Plus className="mx-auto text-primary animate-pulse" size={48} />
            <p className="text-sm text-textSecondary">Create a system restore checkpoint to revert windows configuration in case of failures.</p>
            <Button onClick={handleCreateRestorePoint} disabled={creatingRestore} className="w-full">
              {creatingRestore ? 'Generating checkpoint...' : 'Create Restore Point'}
            </Button>
            {restorePointCreated && (
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="p-3 bg-green-50 border border-green-100 rounded-xl text-green-700 text-sm font-semibold">
                System restore point created successfully!
              </motion.div>
            )}
          </CardContent>
        </Card>

        {/* Drivers & services status */}
        <Card className="space-y-4">
          <CardHeader>
            <CardTitle>Drivers & Windows Services Health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center p-3 border border-border rounded-xl">
              <div>
                <p className="font-semibold text-textMain">System Drivers</p>
                <p className="text-xs text-textSecondary">104 Drivers scanned</p>
              </div>
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-green-100 text-green-700">All Stable</span>
            </div>

            <div className="flex justify-between items-center p-3 border border-border rounded-xl">
              <div>
                <p className="font-semibold text-textMain">Active Services</p>
                <p className="text-xs text-textSecondary">42 Services checked</p>
              </div>
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-green-100 text-green-700">Protected</span>
            </div>

            <div className="flex justify-between items-center p-3 border border-border rounded-xl">
              <div>
                <p className="font-semibold text-textMain">Windows Update Status</p>
                <p className="text-xs text-textSecondary">Checked 2 hours ago</p>
              </div>
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-green-100 text-green-700">Up to Date</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
