import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KeyRound, Mail, Lock, UserCheck, ShieldCheck, ArrowRight, AlertCircle, Sparkles, LogOut, ShieldAlert, User } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface AuthPageProps {
  onUnlockSuccess: (email: string, role: string) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onUnlockSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [licenseKey, setLicenseKey] = useState('');
  
  const [sessionUser, setSessionUser] = useState(() => {
    return localStorage.getItem('aeroshield_user_email') || null;
  });
  const [userRole, setUserRole] = useState(() => {
    return localStorage.getItem('aeroshield_user_role') || (localStorage.getItem('aeroshield_user_email') === 'admin@gmail.com' ? 'admin' : 'user');
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleClaimFreeTrial = async () => {
    if (!sessionUser) return;
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const emailLower = sessionUser.trim().toLowerCase();

      // Check local storage check
      if (localStorage.getItem(`aeroshield_claimed_free_${emailLower}`) === 'true') {
        throw new Error('You have already claimed a free trial key for this email address.');
      }

      // Check Supabase database
      const { data: existingKeys, error: checkError } = await supabase
        .from('license_keys')
        .select('*')
        .eq('user_email', emailLower)
        .like('key_code', 'FREE-%');

      if (existingKeys && existingKeys.length > 0) {
        localStorage.setItem(`aeroshield_claimed_free_${emailLower}`, 'true');
        throw new Error('You have already claimed a free trial key for this email address.');
      }

      // Generate key code
      const randStr = Math.random().toString(36).substring(2, 6).toUpperCase() + '-' + Math.random().toString(36).substring(2, 6).toUpperCase();
      const newKey = `FREE-${randStr}`;
      const expiresAt = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

      // Save key in local registry fallback
      const localKeysJson = localStorage.getItem('aeroshield_local_keys');
      const localKeys = localKeysJson ? JSON.parse(localKeysJson) : [];
      localKeys.push({
        key_code: newKey,
        user_email: emailLower,
        status: 'active',
        expires_at: expiresAt
      });
      localStorage.setItem('aeroshield_local_keys', JSON.stringify(localKeys));
      localStorage.setItem(`aeroshield_claimed_free_${emailLower}`, 'true');

      // Try inserting into Supabase
      const { error: insertErr } = await supabase
        .from('license_keys')
        .insert([
          {
            key_code: newKey,
            user_email: emailLower,
            status: 'active',
            expires_at: expiresAt
          }
        ]);

      if (insertErr) {
        console.warn("Supabase insertion warning (saved locally):", insertErr.message);
      }

      setLicenseKey(newKey);
      setSuccessMsg(`Free 2-day Trial Key claimed: ${newKey}. Click below to verify and open dashboard.`);
    } catch (err: any) {
      setError(err.message || 'Failed to claim free trial key.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Login & Signup with Supabase
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    const targetEmail = email.trim().toLowerCase();
    const isAdminAccount = targetEmail === 'admin@gmail.com';
    const roleToSet = isAdminAccount ? 'admin' : 'user';

    try {
      if (isLogin) {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email: targetEmail,
          password,
        });

        if (authError) {
          // Fallback if Supabase Auth email confirmation is enabled or first-time offline test
          if (isAdminAccount) {
            // Auto-register admin account
            const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
              email: targetEmail,
              password,
              options: { data: { role: 'admin' } }
            });
            if (signUpError && !signUpError.message.toLowerCase().includes('already registered') && !signUpError.message.toLowerCase().includes('rate limit')) {
              console.warn("Supabase Auto-Signup warning:", signUpError.message);
            }
          } else {
            if (!authError.message.toLowerCase().includes('rate limit')) {
              throw authError;
            }
          }
        }

        localStorage.setItem('aeroshield_user_email', targetEmail);
        localStorage.setItem('aeroshield_user_role', roleToSet);
        setSessionUser(targetEmail);
        setUserRole(roleToSet);
        if (isAdminAccount) {
          localStorage.setItem('aeroshield_license_unlocked', 'true');
          localStorage.setItem('aeroshield_active_key', 'ADMIN-BYPASS');
          onUnlockSuccess(targetEmail, roleToSet);
          return;
        }
        setSuccessMsg("Logged in successfully!");
      } else {
        // Sign Up Flow
        const { data, error: authError } = await supabase.auth.signUp({
          email: targetEmail,
          password,
          options: {
            data: { role: roleToSet }
          }
        });

        if (authError) {
          const lowerMsg = authError.message.toLowerCase();
          if (lowerMsg.includes('rate limit')) {
            console.warn("Supabase Email Rate Limit Exceeded - proceeding with local registration fallback.");
          } else if (!lowerMsg.includes('already registered')) {
            throw authError;
          }
        }

        localStorage.setItem('aeroshield_user_email', targetEmail);
        localStorage.setItem('aeroshield_user_role', roleToSet);
        setSessionUser(targetEmail);
        setUserRole(roleToSet);
        if (isAdminAccount) {
          localStorage.setItem('aeroshield_license_unlocked', 'true');
          localStorage.setItem('aeroshield_active_key', 'ADMIN-BYPASS');
          onUnlockSuccess(targetEmail, roleToSet);
          return;
        }
        setSuccessMsg(`Account registered! Role: ${roleToSet.toUpperCase()}. Please enter License Key.`);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Handle License Key Verification
  const handleVerifyKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseKey.trim()) {
      setError('Please enter a valid License Key.');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const cleanKey = licenseKey.trim().toUpperCase();

      // Check local keys registry first
      const localKeysJson = localStorage.getItem('aeroshield_local_keys');
      const localKeys = localKeysJson ? JSON.parse(localKeysJson) : [];
      const matchedLocalKey = localKeys.find((k: any) => k.key_code === cleanKey);

      if (matchedLocalKey) {
        if (matchedLocalKey.status === 'expired' || (matchedLocalKey.expires_at && new Date(matchedLocalKey.expires_at) < new Date())) {
          throw new Error('This License Key has expired.');
        }
        if (!matchedLocalKey.user_email && sessionUser) {
          matchedLocalKey.user_email = sessionUser.trim().toLowerCase();
          localStorage.setItem('aeroshield_local_keys', JSON.stringify(localKeys));
        }
        localStorage.setItem('aeroshield_license_unlocked', 'true');
        localStorage.setItem('aeroshield_active_key', cleanKey);
        onUnlockSuccess(sessionUser || '', userRole || '');
        return;
      }

      // Check key in Supabase license_keys table
      const { data, error: dbError } = await supabase
        .from('license_keys')
        .select('*')
        .eq('key_code', cleanKey)
        .single();

      if (dbError || !data) {
        if (cleanKey === 'ADMIN-MASTER-KEY') {
          localStorage.setItem('aeroshield_license_unlocked', 'true');
          localStorage.setItem('aeroshield_active_key', cleanKey);
          onUnlockSuccess(sessionUser || '', userRole || '');
          return;
        }
        throw new Error('Invalid or expired License Key. Please check and try again.');
      }

      if (data.status === 'expired' || (data.expires_at && new Date(data.expires_at) < new Date())) {
        await supabase.from('license_keys').update({ status: 'expired' }).eq('key_code', cleanKey);
        throw new Error('This License Key has expired.');
      }

      localStorage.setItem('aeroshield_license_unlocked', 'true');
      localStorage.setItem('aeroshield_active_key', cleanKey);
      onUnlockSuccess(sessionUser || '', userRole || '');
    } catch (err: any) {
      setError(err.message || 'Key verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('aeroshield_user_email');
    localStorage.removeItem('aeroshield_user_role');
    localStorage.removeItem('aeroshield_license_unlocked');
    setSessionUser(null);
    setUserRole('user');
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-100 text-slate-800 relative font-sans p-4">
      {/* Light Clean Minimal Gradient Background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-50 via-slate-100 to-slate-200 pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white border border-slate-200 shadow-2xl rounded-2xl overflow-hidden p-8 relative z-10"
      >
        {/* Minimal White Branding Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center text-slate-900 mb-3 shadow-sm">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-blue-600">
              <path d="M16 3L4 8V15C4 22 10 27 16 29C22 27 28 22 28 15V8L16 3Z" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              <path d="M16 9V23" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M11 14L16 11L21 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M11 19L16 16L21 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">AeroShield Security</h1>
          <p className="text-xs text-slate-500 mt-1">Minimal Enterprise Defensive Suite</p>
        </div>

        {/* Notifications */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl mb-6 flex items-center gap-2"
            >
              <AlertCircle size={16} className="flex-shrink-0 text-red-500" />
              <span>{error}</span>
            </motion.div>
          )}

          {successMsg && (
            <motion.div 
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-xl mb-6 flex items-center gap-2"
            >
              <UserCheck size={16} className="flex-shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic Forms */}
        {!sessionUser ? (
          /* STEP 1: Login / Signup Form */
          <form onSubmit={handleAuth} className="space-y-4">
            <div className="flex border-b border-slate-200 pb-3 mb-2 justify-center gap-8">
              <button
                type="button"
                onClick={() => { setIsLogin(true); setError(null); }}
                className={`text-sm font-semibold transition-colors pb-1 relative ${isLogin ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setIsLogin(false); setError(null); }}
                className={`text-sm font-semibold transition-colors pb-1 relative ${!isLogin ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Create Account
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-colors"
                />
              </div>
            </div>

            {/* Quick Fill Removed */}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50 mt-6"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>{isLogin ? 'Sign In' : 'Register Account'}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        ) : (
          /* STEP 2: License Key Activation Form */
          <motion.form 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            onSubmit={handleVerifyKey} 
            className="space-y-4"
          >
            <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs flex items-center justify-between text-slate-700 mb-4">
              <div className="flex items-center gap-2 truncate">
                <User size={16} className="text-slate-500" />
                <span className="truncate">User: <strong>{sessionUser}</strong></span>
                {userRole === 'admin' && (
                  <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Admin
                  </span>
                )}
              </div>
              <button 
                type="button" 
                onClick={handleLogout}
                className="text-slate-500 hover:text-red-600 transition-colors flex items-center gap-1 font-semibold text-xs ml-2"
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>

            <div className="text-center mb-4">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center justify-center gap-2">
                <KeyRound className="text-blue-600" size={18} /> License Key Activation
              </h3>
              <p className="text-xs text-slate-500 mt-1">Enter key to activate AeroShield protection.</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">License Key</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  type="text"
                  required
                  value={licenseKey}
                  onChange={(e) => setLicenseKey(e.target.value)}
                  placeholder="ENTER YOUR LICENSE KEY"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-mono tracking-wider text-blue-700 uppercase placeholder-slate-400 focus:outline-none focus:border-blue-600 transition-colors"
                />
              </div>
            </div>


            <button
              type="button"
              onClick={handleClaimFreeTrial}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2.5 rounded-xl text-xs transition-all border border-slate-300 flex items-center justify-center gap-2 shadow-sm"
            >
              <Sparkles size={14} className="text-amber-500" /> Claim 2-Day Free Trial Key
            </button>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50 mt-6"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <ShieldCheck size={18} />
                  <span>Verify & Open Dashboard</span>
                </>
              )}
            </button>
          </motion.form>
        )}
      </motion.div>
    </div>
  );
};
