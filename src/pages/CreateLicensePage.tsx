import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { KeyRound, Calendar, Plus, Copy, Check, Info, RefreshCw, AlertCircle, Trash2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/Card';
import { Button } from '../components/Button';
import { supabase } from '../lib/supabase';

interface GeneratedKey {
  key_code: string;
  expires_at: string | null;
  status: string;
  user_email: string | null;
  validityDays: number;
}

export const CreateLicensePage: React.FC = () => {
  const [validityDays, setValidityDays] = useState(2);
  const [quantity, setQuantity] = useState(1);
  const [prefix, setPrefix] = useState('AERO');
  
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [newlyCreatedKeys, setNewlyCreatedKeys] = useState<string[]>([]);
  const [allKeys, setAllKeys] = useState<any[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleDelete = async (keyCode: string) => {
    if (!window.confirm(`Are you sure you want to delete license key: ${keyCode}?`)) {
      return;
    }
    
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    
    try {
      // 1. Delete from Supabase
      const { error } = await supabase
        .from('license_keys')
        .delete()
        .eq('key_code', keyCode);
        
      if (error) {
        console.warn("Supabase delete failed:", error.message);
      }

      // 2. Delete from Local Storage
      const localKeysJson = localStorage.getItem('aeroshield_local_keys');
      if (localKeysJson) {
        const localKeys = JSON.parse(localKeysJson);
        const filteredKeys = localKeys.filter((k: any) => k.key_code !== keyCode);
        localStorage.setItem('aeroshield_local_keys', JSON.stringify(filteredKeys));
      }

      setSuccessMsg(`License key ${keyCode} deleted successfully.`);
      fetchKeys();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete license key.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch existing keys on load
  const fetchKeys = async () => {
    try {
      // 1. Fetch from Supabase
      const { data, error } = await supabase
        .from('license_keys')
        .select('*')
        .order('created_at', { ascending: false });
      
      const supabaseKeys = data || [];

      // 2. Fetch from Local Storage
      const localKeysJson = localStorage.getItem('aeroshield_local_keys');
      const localKeys = localKeysJson ? JSON.parse(localKeysJson) : [];
      
      // Combine keys, avoiding duplicates by key_code
      const seen = new Set();
      const combined = [];
      const deprecatedCodes = ['AERO-2026-VIP', 'AERO-DEFENSE-PRO', 'AERO-1234-5678-9000'];
      
      // Add local keys first to show latest local modifications
      for (const k of localKeys) {
        if (!seen.has(k.key_code) && !deprecatedCodes.includes(k.key_code)) {
          seen.add(k.key_code);
          combined.push({ ...k, isLocalOnly: true });
        }
      }
      
      for (const k of supabaseKeys) {
        if (!seen.has(k.key_code) && !deprecatedCodes.includes(k.key_code)) {
          seen.add(k.key_code);
          combined.push({ ...k, isLocalOnly: false });
        }
      }

      setAllKeys(combined);
    } catch (err) {
      console.error("Error fetching keys:", err);
    }
  };

  useEffect(() => {
    fetchKeys();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    setNewlyCreatedKeys([]);

    try {
      const generated: GeneratedKey[] = [];
      const generatedCodes: string[] = [];

      for (let i = 0; i < quantity; i++) {
        const randStr1 = Math.random().toString(36).substring(2, 6).toUpperCase();
        const randStr2 = Math.random().toString(36).substring(2, 6).toUpperCase();
        const code = `${prefix.trim().toUpperCase()}-${randStr1}-${randStr2}`;
        
        const expiresAt = new Date(Date.now() + validityDays * 24 * 60 * 60 * 1000).toISOString();
        
        generated.push({
          key_code: code,
          expires_at: expiresAt,
          status: 'active',
          user_email: null,
          validityDays
        });
        
        generatedCodes.push(code);
      }

      // 1. Save to local keys registry backup
      const localKeysJson = localStorage.getItem('aeroshield_local_keys');
      const localKeys = localKeysJson ? JSON.parse(localKeysJson) : [];
      localKeys.push(...generated);
      localStorage.setItem('aeroshield_local_keys', JSON.stringify(localKeys));

      // 2. Try saving to Supabase
      const { error: insertErr } = await supabase
        .from('license_keys')
        .insert(generated.map(k => ({
          key_code: k.key_code,
          expires_at: k.expires_at,
          status: k.status,
          user_email: k.user_email
        })));

      setNewlyCreatedKeys(generatedCodes);

      if (insertErr) {
        console.warn("Supabase insertion failed (using local storage fallback):", insertErr.message);
        setSuccessMsg(`Generated ${quantity} license keys successfully! (Saved to local storage fallback)`);
      } else {
        setSuccessMsg(`Generated ${quantity} license keys successfully and synced with database!`);
      }

      fetchKeys();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate license keys.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-bold text-textMain tracking-tight flex items-center gap-3">
            <KeyRound className="text-primary" size={32} /> Create & Manage License Keys
          </h1>
          <p className="text-textSecondary text-sm mt-1">
            Generate custom license keys with validity in days and quantity.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Key Generation Form */}
        <Card className="lg:col-span-1 shadow-soft">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Plus size={20} className="text-primary" /> Generate Keys
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-textSecondary mb-1">Key Prefix</label>
                <input
                  type="text"
                  required
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value.substring(0, 10))}
                  placeholder="AERO"
                  className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-textSecondary mb-1">Validity (Days)</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={3650}
                  value={validityDays}
                  onChange={(e) => setValidityDays(parseInt(e.target.value) || 1)}
                  className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-textSecondary mb-1">Quantity</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={100}
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:border-primary"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full mt-4 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <RefreshCw className="animate-spin" size={18} />
                ) : (
                  <>
                    <KeyRound size={18} />
                    <span>Generate Keys</span>
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right Column: Key List & Details */}
        <div className="lg:col-span-2 space-y-6">
          {successMsg && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 p-4 rounded-xl text-sm flex items-start gap-2">
              <Info size={18} className="mt-0.5" />
              <div>
                <p className="font-semibold">{successMsg}</p>
                {newlyCreatedKeys.length > 0 && (
                  <div className="mt-2 space-y-1 font-mono text-xs max-h-40 overflow-y-auto bg-black/5 dark:bg-white/5 p-2 rounded-lg border border-border">
                    {newlyCreatedKeys.map((k) => (
                      <div key={k} className="flex justify-between items-center gap-2 py-1">
                        <span>{k}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(k)}
                          className="hover:text-primary transition-colors"
                        >
                          {copiedKey === k ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 p-4 rounded-xl text-sm flex items-center gap-2">
              <AlertCircle size={18} />
              <span>{errorMsg}</span>
            </div>
          )}

          <Card className="shadow-soft">
            <CardHeader className="border-b border-border flex flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar size={20} className="text-primary" /> Active & Generated Keys ({allKeys.length})
              </CardTitle>
              <button
                onClick={fetchKeys}
                className="text-textSecondary hover:text-primary p-1.5 rounded-lg hover:bg-background transition-colors"
              >
                <RefreshCw size={16} />
              </button>
            </CardHeader>
            <CardContent className="p-0 max-h-[500px] overflow-y-auto">
              {allKeys.length === 0 ? (
                <div className="text-center p-8 text-textSecondary text-sm">
                  No license keys found.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {allKeys.map((item) => (
                    <div key={item.key_code} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-sm">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-primary">{item.key_code}</span>
                          <button
                            onClick={() => handleCopy(item.key_code)}
                            className="text-textSecondary hover:text-primary transition-colors"
                          >
                            {copiedKey === item.key_code ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                          </button>
                        </div>
                        <div className="text-xs text-textSecondary flex flex-wrap gap-x-4 gap-y-1">
                          <span>Expires: <strong>{item.expires_at ? new Date(item.expires_at).toLocaleDateString() : 'Never'}</strong></span>
                          {item.user_email && (
                            <span className="text-blue-500">Claimed by: <strong>{item.user_email}</strong></span>
                          )}
                          {item.isLocalOnly && (
                            <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded text-[10px] font-bold">Local Backup</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          item.status === 'active' 
                            ? 'bg-emerald-500/10 text-emerald-600' 
                            : 'bg-red-500/10 text-red-600'
                        }`}>
                          {item.status.toUpperCase()}
                        </span>
                        
                        <button
                          onClick={() => handleDelete(item.key_code)}
                          className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 p-2 rounded-lg transition-colors"
                          title="Delete Key"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
