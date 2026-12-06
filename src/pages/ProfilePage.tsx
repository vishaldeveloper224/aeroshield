import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Shield, KeyRound, LogOut, CheckCircle, Save, Lock, BadgeCheck, Clock, RefreshCw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/Card';
import { Button } from '../components/Button';
import { supabase } from '../lib/supabase';

interface ProfilePageProps {
  onLogout: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ onLogout }) => {
  const [email, setEmail] = useState(() => localStorage.getItem('aeroshield_user_email') || 'admin@gmail.com');
  const [displayName, setDisplayName] = useState(() => localStorage.getItem('aeroshield_user_name') || (email.startsWith('admin') ? 'System Administrator' : 'Secured User'));
  const [role, setRole] = useState(() => localStorage.getItem('aeroshield_user_role') || (email === 'admin@gmail.com' ? 'admin' : 'user'));
  const [activeKey, setActiveKey] = useState(() => localStorage.getItem('aeroshield_active_key') || 'AERO-2026-VIP');
  
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [expiryDate, setExpiryDate] = useState<string | null>(null);
  const [licenseStatus, setLicenseStatus] = useState<string>('Active');

  useEffect(() => {
    // Sync with Supabase session if available
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setEmail(data.user.email || email);
        if (data.user.user_metadata?.display_name) {
          setDisplayName(data.user.user_metadata.display_name);
        }
      }
    });
  }, []);

  useEffect(() => {
    if (role === 'admin') {
      setExpiryDate('Never (Unlimited Admin License)');
      setLicenseStatus('Unlimited');
      return;
    }

    const checkExpiryInfo = async () => {
      const cleanKey = activeKey.trim().toUpperCase();

      // 1. Check local keys
      const localKeysJson = localStorage.getItem('aeroshield_local_keys');
      const localKeys = localKeysJson ? JSON.parse(localKeysJson) : [];
      const matchedLocalKey = localKeys.find((k: any) => k.key_code === cleanKey);

      if (matchedLocalKey) {
        if (matchedLocalKey.expires_at) {
          const exp = new Date(matchedLocalKey.expires_at);
          setExpiryDate(exp.toLocaleDateString() + ' ' + exp.toLocaleTimeString());
          if (exp < new Date()) {
            setLicenseStatus('Expired');
          } else {
            setLicenseStatus('Active');
          }
        } else {
          setExpiryDate('Never');
          setLicenseStatus('Active');
        }
        return;
      }

      // 2. Check Supabase
      try {
        const { supabase } = await import('../lib/supabase');
        const { data } = await supabase.from('license_keys').select('*').eq('key_code', cleanKey).single();
        if (data) {
          if (data.expires_at) {
            const exp = new Date(data.expires_at);
            setExpiryDate(exp.toLocaleDateString() + ' ' + exp.toLocaleTimeString());
            if (exp < new Date() || data.status === 'expired') {
              setLicenseStatus('Expired');
            } else {
              setLicenseStatus('Active');
            }
          } else {
            setExpiryDate('Never');
            setLicenseStatus('Active');
          }
        } else {
          setExpiryDate('Never (VIP Master Key)');
          setLicenseStatus('Active');
        }
      } catch (e) {
        setExpiryDate('Unknown');
        setLicenseStatus('Active');
      }
    };

    checkExpiryInfo();
  }, [activeKey, role]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);

    try {
      localStorage.setItem('aeroshield_user_name', displayName);
      
      // Update metadata in Supabase
      await supabase.auth.updateUser({
        data: { display_name: displayName }
      });

      setSuccessMsg("Profile updated successfully!");
    } catch (err: any) {
      console.error(err);
      setSuccessMsg("Profile saved locally!");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-bold text-textMain tracking-tight flex items-center gap-3">
            <User className="text-primary" size={32} /> User Profile & Security Account
          </h1>
          <p className="text-textSecondary text-sm mt-1">
            Manage your credentials, active license key, and authentication security.
          </p>
        </div>

        <Button 
          variant="outline"
          onClick={onLogout}
          className="text-red-500 hover:bg-red-500/10 border-red-500/30 flex items-center gap-2"
        >
          <LogOut size={18} /> Sign Out & Lock
        </Button>
      </div>

      {successMsg && (
        <motion.div 
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 p-4 rounded-xl text-sm flex items-center gap-2"
        >
          <CheckCircle size={18} />
          <span>{successMsg}</span>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: User Summary Card */}
        <Card className="lg:col-span-1 shadow-soft">
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-primary/10 border-2 border-primary/30 flex items-center justify-center text-primary font-bold text-3xl mb-4 relative shadow-inner">
              {displayName.charAt(0).toUpperCase()}
              <div className="absolute bottom-0 right-0 w-6 h-6 bg-emerald-500 border-2 border-card rounded-full flex items-center justify-center text-white text-xs">
                ✓
              </div>
            </div>

            <h2 className="text-xl font-bold text-textMain">{displayName}</h2>
            <p className="text-xs text-textSecondary mt-0.5">{email}</p>

            <div className="mt-4 flex items-center gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                role === 'admin' 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}>
                {role === 'admin' ? '🛡️ Administrator' : '👤 Standard User'}
              </span>
            </div>

            <div className="w-full border-t border-border my-6"></div>

            <div className="w-full space-y-3 text-xs text-left">
              <div className="flex justify-between items-center text-textSecondary">
                <span>Account Status:</span>
                <span className="text-emerald-500 font-semibold flex items-center gap-1">
                  <BadgeCheck size={14} /> Active Protection
                </span>
              </div>
              <div className="flex justify-between items-center text-textSecondary">
                <span>Session Security:</span>
                <span className="font-semibold text-textMain">Encrypted (Supabase)</span>
              </div>
              <div className="flex justify-between items-center text-textSecondary">
                <span>Last Verified:</span>
                <span className="font-semibold text-textMain">Today</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Edit Profile & License Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Edit Profile Form */}
          <Card className="shadow-soft">
            <CardHeader className="border-b border-border">
              <CardTitle className="text-base flex items-center gap-2">
                <User size={20} className="text-primary" /> Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-textSecondary mb-1">Display Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 text-textSecondary/60" size={18} />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm text-textMain focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-textSecondary mb-1">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 text-textSecondary/60" size={18} />
                    <input
                      type="email"
                      disabled
                      value={email}
                      className="w-full bg-background/50 border border-border/60 rounded-xl pl-10 pr-4 py-2.5 text-sm text-textSecondary cursor-not-allowed opacity-80"
                    />
                  </div>
                  <p className="text-xxs text-textSecondary/60 mt-1">Email address is managed by Supabase Authentication.</p>
                </div>

                <div className="pt-2 flex justify-end">
                  <Button 
                    type="submit" 
                    disabled={saving}
                    className="flex items-center gap-2"
                  >
                    {saving ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <Save size={16} /> Save Profile Changes
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* License & Subscription Details */}
          <Card className="shadow-soft">
            <CardHeader className="border-b border-border">
              <CardTitle className="text-base flex items-center gap-2">
                <KeyRound size={20} className="text-yellow-500" /> Active License Key Details
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between p-4 bg-background border border-border rounded-xl">
                <div>
                  <p className="text-xs text-textSecondary font-medium">Activated Product Key</p>
                  <p className="text-base font-mono font-bold text-primary tracking-wider mt-0.5">{role === 'admin' ? 'ADMIN-BYPASS (No Key Required)' : activeKey}</p>
                </div>
                <div className={`border px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                  licenseStatus === 'Active' || licenseStatus === 'Unlimited'
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                    : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30'
                }`}>
                  <CheckCircle size={14} /> {licenseStatus === 'Unlimited' ? 'Admin License' : `${licenseStatus} License`}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-background border border-border rounded-xl space-y-1">
                  <span className="text-textSecondary">Protection Level:</span>
                  <p className="font-bold text-textMain flex items-center gap-1">
                    <Shield size={14} className="text-primary" /> {role === 'admin' ? 'Full Suite (Unlimited)' : 'Full Enterprise Suite'}
                  </p>
                </div>

                <div className="p-3 bg-background border border-border rounded-xl space-y-1">
                  <span className="text-textSecondary">Valid Until:</span>
                  <p className="font-bold text-textMain flex items-center gap-1">
                    <Clock size={14} className="text-emerald-500" /> {expiryDate || 'Calculating...'}
                  </p>
                </div>
              </div>

              <div className="pt-2 flex justify-between items-center border-t border-border">
                <span className="text-xs text-textSecondary">Need to switch accounts or change product key?</span>
                <Button 
                  variant="outline"
                  onClick={onLogout}
                  className="text-xs text-red-500 border-red-500/30 hover:bg-red-500/10 flex items-center gap-1.5"
                >
                  <LogOut size={14} /> Re-verify License Key
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
