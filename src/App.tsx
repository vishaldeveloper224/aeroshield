import { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import { Shield, Zap, Search, FolderSearch, Eye, ShieldAlert, FileText, RefreshCw, Settings, Info, Menu, X, Brain, Lock, Wifi, Sparkles, Activity, BarChart2, User, KeyRound, Wrench } from 'lucide-react';
import { motion } from 'framer-motion';

import { Dashboard } from './pages/Dashboard';
import { SettingsPage } from './pages/SettingsPage';
import { ScanPage } from './pages/ScanPage';
import { RealTimePage } from './pages/RealTimePage';
import { QuarantinePage } from './pages/QuarantinePage';
import { LogsPage } from './pages/LogsPage';
import { UpdatesPage } from './pages/UpdatesPage';
import { AboutPage } from './pages/AboutPage';

// Advanced Pages
import { AiAnalysisPage } from './pages/AiAnalysisPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { OptimizationPage } from './pages/OptimizationPage';
import { PerformancePage } from './pages/PerformancePage';
import { NetworkSecurityPage } from './pages/NetworkSecurityPage';
import { SystemToolsPage } from './pages/SystemToolsPage';
import { ReportsPage } from './pages/ReportsPage';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';
import { CreateLicensePage } from './pages/CreateLicensePage';

const translations: Record<string, Record<string, string>> = {
  English: {
    dashboard: "Dashboard",
    quickScan: "Quick Scan",
    fullScan: "Full Scan",
    customScan: "Custom Scan",
    realTime: "Real-Time Protection",
    quarantine: "Quarantine",
    logs: "Logs",
    updates: "Updates",
    settings: "Settings",
    about: "About",
    aiAnalysis: "AI Threat Analysis",
    privacy: "Privacy Shields",
    networkSecurity: "Network Security",
    optimization: "PC Optimization",
    performance: "Performance",
    systemTools: "System Tools",
    reports: "Audit Reports",
  },
  Hindi: {
    dashboard: "डैशबोर्ड",
    quickScan: "त्वरित स्कैन",
    fullScan: "पूर्ण स्कैन",
    customScan: "कस्टम स्कैन",
    realTime: "वास्तविक समय सुरक्षा",
    quarantine: "क्वारंटाइन",
    logs: "लॉग्स",
    updates: "अपडेट",
    settings: "सेटिंग्स",
    about: "हमारे बारे में",
    aiAnalysis: "एआई ख़तरा विश्लेषण",
    privacy: "गोपनीयता शील्ड",
    networkSecurity: "नेटवर्क सुरक्षा",
    optimization: "पीसी अनुकूलन",
    performance: "प्रदर्शन मॉनिटर",
    systemTools: "सिस्टम टूल्स",
    reports: "ऑडिट रिपोर्ट",
  },
  Spanish: {
    dashboard: "Tablero",
    quickScan: "Escaneo Rápido",
    fullScan: "Escaneo Completo",
    customScan: "Escaneo Personalizado",
    realTime: "Protección en Tiempo Real",
    quarantine: "Cuarentena",
    logs: "Registros",
    updates: "Actualizaciones",
    settings: "Ajustes",
    about: "Acerca de",
    aiAnalysis: "Análisis de IA",
    privacy: "Protección de Privacidad",
    networkSecurity: "Seguridad de Red",
    optimization: "Optimización de PC",
    performance: "Rendimiento",
    systemTools: "Herramientas de Sistema",
    reports: "Informes de Auditoría",
  }
};

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [unlocked, setUnlocked] = useState(() => localStorage.getItem('aeroshield_license_unlocked') === 'true');
  const [sessionUser, setSessionUser] = useState(() => localStorage.getItem('aeroshield_user_email'));
  const [lang, setLang] = useState(() => localStorage.getItem('aeroshield_lang') || 'English');

  useEffect(() => {
    // Initial theme setup
    const savedTheme = localStorage.getItem('aeroshield_theme') || 'Light (Default)';
    if (savedTheme === 'Dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Keep checking if language changes in localStorage
    const interval = setInterval(() => {
      const currentLang = localStorage.getItem('aeroshield_lang') || 'English';
      if (currentLang !== lang) {
        setLang(currentLang);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [lang]);

  // Spawn widget on startup if configured
  useEffect(() => {
    const isWidgetRoute = window.location.hash.includes('/widget');
    if (isWidgetRoute) return;

    const isWidgetEnabled = localStorage.getItem('aeroshield_desktop_widget') !== 'false';
    const userEmail = localStorage.getItem('aeroshield_user_email');
    // @ts-ignore
    if (window.electron?.ipcRenderer) {
      // @ts-ignore
      window.electron.ipcRenderer.send('settings:save', { desktopWidget: isWidgetEnabled, userEmail });
    }
  }, []);

  // Check active key validity on mount & unlocked state change
  useEffect(() => {
    const checkLicenseExpiry = async () => {
      const userEmail = localStorage.getItem('aeroshield_user_email') || '';
      const userRole = localStorage.getItem('aeroshield_user_role') || (userEmail === 'admin@gmail.com' ? 'admin' : 'user');
      const isAdmin = userRole === 'admin' || userEmail === 'admin@gmail.com';

      if (isAdmin) {
        return;
      }

      const isUnlocked = localStorage.getItem('aeroshield_license_unlocked') === 'true';
      const activeKey = localStorage.getItem('aeroshield_active_key');
      if (!isUnlocked || !activeKey) return;

      const cleanKey = activeKey.trim().toUpperCase();

      // 1. Check local keys
      const localKeysJson = localStorage.getItem('aeroshield_local_keys');
      const localKeys = localKeysJson ? JSON.parse(localKeysJson) : [];
      const matchedLocalKey = localKeys.find((k: any) => k.key_code === cleanKey);

      if (matchedLocalKey) {
        if (matchedLocalKey.status === 'expired' || (matchedLocalKey.expires_at && new Date(matchedLocalKey.expires_at) < new Date())) {
          matchedLocalKey.status = 'expired';
          localStorage.setItem('aeroshield_local_keys', JSON.stringify(localKeys));
          localStorage.removeItem('aeroshield_license_unlocked');
          localStorage.removeItem('aeroshield_active_key');
          setUnlocked(false);
          alert("Your License Key has expired. Please enter a new key.");
        }
        return;
      }

      // 2. Check Supabase
      try {
        const { supabase } = await import('./lib/supabase');
        const { data, error } = await supabase
          .from('license_keys')
          .select('*')
          .eq('key_code', cleanKey)
          .single();

        if (error || !data) {
          if (cleanKey === 'ADMIN-MASTER-KEY') {
            return;
          }
          localStorage.removeItem('aeroshield_license_unlocked');
          localStorage.removeItem('aeroshield_active_key');
          setUnlocked(false);
          return;
        }

        if (data.status === 'expired' || (data.expires_at && new Date(data.expires_at) < new Date())) {
          localStorage.removeItem('aeroshield_license_unlocked');
          localStorage.removeItem('aeroshield_active_key');
          setUnlocked(false);
          await supabase.from('license_keys').update({ status: 'expired' }).eq('key_code', cleanKey);
          alert("Your License Key has expired. Please enter a new key.");
        }
      } catch (e) {
        console.error("Error checking license key validity:", e);
      }
    };

    checkLicenseExpiry();
  }, [unlocked]);

  // Background Auto-Scan (Hourly) scheduler
  useEffect(() => {
    let intervalId: any = null;

    const runAutoScan = async () => {
      const autoscanEnabled = localStorage.getItem('aeroshield_autoscan') === 'true';
      if (!autoscanEnabled) return;

      console.log("Background Auto-Scan Triggered...");
      localStorage.setItem('aeroshield_autoscan_active', 'true');
      
      try {
        // @ts-ignore
        if (window.electron?.scan) {
          // @ts-ignore
          await window.electron.scan.start({ scanType: 'quick', isBackground: true });
        } else {
          // Mock delay
          await new Promise(r => setTimeout(r, 8000));
        }
      } catch (e) {
        console.error("Background auto-scan error:", e);
      } finally {
        localStorage.setItem('aeroshield_autoscan_active', 'false');
      }
    };

    const checkerInterval = setInterval(() => {
      const isEnabled = localStorage.getItem('aeroshield_autoscan') === 'true';
      if (isEnabled && !intervalId) {
        runAutoScan();
        intervalId = setInterval(runAutoScan, 3600000); // 1 hour
      } else if (!isEnabled && intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    }, 5000);

    return () => {
      clearInterval(checkerInterval);
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  const t = (key: string) => {
    const langDict = translations[lang] || translations['English'];
    return langDict[key] || key;
  };

  const userEmail = localStorage.getItem('aeroshield_user_email') || '';
  const userRole = localStorage.getItem('aeroshield_user_role') || (userEmail === 'admin@gmail.com' ? 'admin' : 'user');
  const isAdmin = userRole === 'admin' || userEmail === 'admin@gmail.com';

  const adminNavItems = [
    { path: '/profile', label: 'User Profile', icon: <User size={20} /> },
  ];

  if (isAdmin) {
    adminNavItems.push({ path: '/create-license', label: 'Create License Key', icon: <KeyRound size={20} /> });
  }

  adminNavItems.push(
    { path: '/logs', label: t('logs'), icon: <FileText size={20} /> },
    { path: '/updates', label: t('updates'), icon: <RefreshCw size={20} /> },
    { path: '/reports', label: t('reports'), icon: <BarChart2 size={20} /> },
    { path: '/settings', label: t('settings'), icon: <Settings size={20} /> },
    { path: '/about', label: t('about'), icon: <Info size={20} /> }
  );

  const navGroups = [
    {
      title: "Core Security",
      items: [
        { path: '/', label: t('dashboard'), icon: <Shield size={20} /> },
        { path: '/quick-scan', label: t('quickScan'), icon: <Zap size={20} /> },
        { path: '/full-scan', label: t('fullScan'), icon: <Search size={20} /> },
        { path: '/custom-scan', label: t('customScan'), icon: <FolderSearch size={20} /> },
        { path: '/real-time', label: t('realTime'), icon: <Eye size={20} /> },
        { path: '/quarantine', label: t('quarantine'), icon: <ShieldAlert size={20} /> },
      ]
    },
    {
      title: "Advanced Shields",
      items: [
        { path: '/ai-analysis', label: t('aiAnalysis'), icon: <Brain size={20} /> },
        { path: '/privacy', label: t('privacy'), icon: <Lock size={20} /> },
        { path: '/network-security', label: t('networkSecurity'), icon: <Wifi size={20} /> },
      ]
    },
    {
      title: "System Utility",
      items: [
        { path: '/optimization', label: t('optimization'), icon: <Sparkles size={20} /> },
        { path: '/performance', label: t('performance'), icon: <Activity size={20} /> },
        { path: '/system-tools', label: t('systemTools'), icon: <Settings size={20} /> },
      ]
    },
    {
      title: "Administration",
      items: adminNavItems
    }
  ];

  const isLoggedIn = !!sessionUser;

  const handleLogout = () => {
    localStorage.removeItem('aeroshield_user_email');
    localStorage.removeItem('aeroshield_user_role');
    localStorage.removeItem('aeroshield_license_unlocked');
    localStorage.removeItem('aeroshield_active_key');
    setSessionUser(null);
    setUnlocked(false);
    
    // @ts-ignore
    if (window.electron?.ipcRenderer) {
      // @ts-ignore
      window.electron.ipcRenderer.send('settings:save', { userEmail: null });
    }
  };

  // Check if we are running in the widget window
  const isWidgetRoute = window.location.hash.includes('/widget');

  useEffect(() => {
    if (isWidgetRoute) {
      document.body.style.background = 'transparent';
      document.body.style.backgroundColor = 'transparent';
      document.documentElement.style.background = 'transparent';
      document.documentElement.style.backgroundColor = 'transparent';
    }
  }, [isWidgetRoute]);

  if (isWidgetRoute) {
    return <DesktopWidget />;
  }

  if (!isLoggedIn) {
    return <AuthPage onUnlockSuccess={(email, role) => {
      setSessionUser(email);
      setUnlocked(role === 'admin' || localStorage.getItem('aeroshield_license_unlocked') === 'true');
      
      // @ts-ignore
      if (window.electron?.ipcRenderer) {
        const isWidgetEnabled = localStorage.getItem('aeroshield_desktop_widget') !== 'false';
        // @ts-ignore
        window.electron.ipcRenderer.send('settings:save', { desktopWidget: isWidgetEnabled, userEmail: email });
      }
    }} />;
  }

  return (
    <Router>
      <IpcNavigationHandler />
      <div className="flex h-screen bg-background overflow-hidden font-sans">
        {/* Sidebar */}
        <motion.aside
          initial={{ width: 260 }}
          animate={{ width: sidebarOpen ? 260 : 80 }}
          className="h-full bg-card border-r border-border flex flex-col shadow-soft z-20 relative transition-all duration-300"
        >
          <div className="flex items-center justify-between p-6 border-b border-border h-20 flex-shrink-0">
            {sidebarOpen && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3">
                <svg width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-primary flex-shrink-0">
                  <path d="M16 3L4 8V15C4 22 10 27 16 29C22 27 28 22 28 15V8L16 3Z" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                  <path d="M16 9V23" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M11 14L16 11L21 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M11 19L16 16L21 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span className="font-bold text-xl text-textMain tracking-tight">AeroShield</span>
              </motion.div>
            )}
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-textSecondary hover:text-primary transition-colors p-2 rounded-lg hover:bg-background"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
          
          <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-4">
            {navGroups.map((group, gIdx) => (
              <div key={gIdx} className="space-y-1">
                {sidebarOpen && (
                  <h4 className="text-xxs font-bold uppercase tracking-wider text-textSecondary/60 px-3 py-1">{group.title}</h4>
                )}
                {group.items.map((item) => {
                  const isLinkLocked = !unlocked && !isAdmin && item.path !== '/profile';
                  return (
                    <NavLink
                      key={item.path}
                      to={isLinkLocked ? '#' : item.path}
                      onClick={(e) => {
                        if (isLinkLocked) {
                          e.preventDefault();
                          alert("License Expired / Invalid. Please activate or claim a free trial key in the license activation modal.");
                        }
                      }}
                      className={({ isActive }) =>
                        `flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                          isLinkLocked
                            ? 'opacity-60 cursor-not-allowed text-textSecondary hover:bg-transparent'
                            : isActive 
                              ? 'bg-primary text-white shadow-md' 
                              : 'text-textSecondary hover:bg-background hover:text-primary'
                        }`
                      }
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex-shrink-0">{item.icon}</div>
                        {sidebarOpen && (
                          <span className="font-medium text-sm whitespace-nowrap">{item.label}</span>
                        )}
                      </div>
                      {isLinkLocked && sidebarOpen && (
                        <Lock size={14} className="text-amber-500" />
                      )}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>
          
          <div className="p-3 border-t border-border">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-red-500 hover:bg-red-500/10 transition-colors font-medium text-sm"
            >
              <Lock size={20} className="flex-shrink-0" />
              {sidebarOpen && <span>Sign Out</span>}
            </button>
          </div>
        </motion.aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col h-screen relative bg-background">
          {/* Top Drag Region for Electron */}
          <div className="h-10 w-full absolute top-0 left-0" style={{ WebkitAppRegion: 'drag' } as any}></div>
          
          <div className="flex-1 overflow-y-auto pt-10">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/quick-scan" element={<ScanPage />} />
              <Route path="/full-scan" element={<ScanPage />} />
              <Route path="/custom-scan" element={<ScanPage />} />
              <Route path="/real-time" element={<RealTimePage />} />
              <Route path="/quarantine" element={<QuarantinePage />} />
              <Route path="/logs" element={<LogsPage />} />
              <Route path="/updates" element={<UpdatesPage />} />
              <Route path="/profile" element={<ProfilePage onLogout={handleLogout} />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/about" element={<AboutPage />} />

              {/* Advanced Routes */}
              <Route path="/ai-analysis" element={<AiAnalysisPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/optimization" element={<OptimizationPage />} />
              <Route path="/performance" element={<PerformancePage />} />
              <Route path="/network-security" element={<NetworkSecurityPage />} />
              <Route path="/system-tools" element={<SystemToolsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              {isAdmin && <Route path="/create-license" element={<CreateLicensePage />} />}
            </Routes>
          </div>
        </main>
      </div>

      {/* Activation Modal Overlay */}
      {(!unlocked && !isAdmin) && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-border rounded-2xl w-full max-w-md p-8 shadow-2xl relative">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mb-4">
                <Lock size={32} />
              </div>
              <h2 className="text-xl font-bold text-textMain">License Activation Required</h2>
              <p className="text-sm text-textSecondary mt-2">
                Your license key is expired or inactive. Please enter a valid license key to unlock the antivirus features.
              </p>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const input = form.elements.namedItem('key') as HTMLInputElement;
              const cleanKey = input.value.trim().toUpperCase();
              if (!cleanKey) return;

              try {
                // Check local keys
                const localKeysJson = localStorage.getItem('aeroshield_local_keys');
                const localKeys = localKeysJson ? JSON.parse(localKeysJson) : [];
                const matchedLocalKey = localKeys.find((k: any) => k.key_code === cleanKey);

                if (matchedLocalKey) {
                  if (matchedLocalKey.status === 'expired' || (matchedLocalKey.expires_at && new Date(matchedLocalKey.expires_at) < new Date())) {
                    throw new Error('This License Key has expired.');
                  }
                  localStorage.setItem('aeroshield_license_unlocked', 'true');
                  localStorage.setItem('aeroshield_active_key', cleanKey);
                  setUnlocked(true);
                  return;
                }

                const { supabase } = await import('./lib/supabase');
                const { data, error } = await supabase
                  .from('license_keys')
                  .select('*')
                  .eq('key_code', cleanKey)
                  .single();

                if (error || !data) {
                  if (cleanKey === 'ADMIN-MASTER-KEY') {
                    localStorage.setItem('aeroshield_license_unlocked', 'true');
                    localStorage.setItem('aeroshield_active_key', cleanKey);
                    setUnlocked(true);
                    return;
                  }
                  throw new Error('Invalid or expired License Key.');
                }

                if (data.status === 'expired' || (data.expires_at && new Date(data.expires_at) < new Date())) {
                  await supabase.from('license_keys').update({ status: 'expired' }).eq('key_code', cleanKey);
                  throw new Error('This License Key has expired.');
                }

                localStorage.setItem('aeroshield_license_unlocked', 'true');
                localStorage.setItem('aeroshield_active_key', cleanKey);
                setUnlocked(true);
              } catch (err: any) {
                alert(err.message || "Failed to verify key.");
              }
            }} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-textSecondary mb-1.5">License Key</label>
                <input
                  name="key"
                  type="text"
                  required
                  placeholder="ENTER YOUR LICENSE KEY"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-xl px-4 py-3 text-sm font-mono tracking-wider text-primary uppercase focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-1/3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-textMain text-sm font-medium py-3 rounded-xl transition-all"
                >
                  Logout
                </button>
                <button
                  type="submit"
                  className="w-2/3 bg-primary hover:bg-blue-600 text-white text-sm font-semibold py-3 rounded-xl shadow-md transition-all"
                >
                  Activate
                </button>
              </div>
            </form>

            <div className="pt-4 border-t border-border mt-4 text-center">
              <span className="text-xs text-textSecondary font-semibold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-border inline-block">
                Get your key on your provider
              </span>
            </div>
          </div>
        </div>
      )}
    </Router>
  );
}

export default App;

function IpcNavigationHandler() {
  const navigate = useNavigate();

  useEffect(() => {
    // @ts-ignore
    if (window.electron?.ipcRenderer) {
      const listener = (_event: any, path: string) => {
        if (path === 'toggle-shield') return;
        navigate(path);
      };
      // @ts-ignore
      window.electron.ipcRenderer.on('navigate-to', listener);
      return () => {
        // @ts-ignore
        window.electron.ipcRenderer.off('navigate-to', listener);
      };
    }
  }, [navigate]);

  return null;
}

function DesktopWidget() {
  const [shieldActive, setShieldActive] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [widgetTheme, setWidgetTheme] = useState(() => localStorage.getItem('aeroshield_widget_theme') || 'light');
  const [autoscanActive, setAutoscanActive] = useState(false);

  // Sync theme and background scan activity from localStorage
  useEffect(() => {
    const interval = setInterval(() => {
      const savedTheme = localStorage.getItem('aeroshield_widget_theme') || 'light';
      if (savedTheme !== widgetTheme) {
        setWidgetTheme(savedTheme);
      }
      
      const isAutoscanActive = localStorage.getItem('aeroshield_autoscan_active') === 'true';
      if (isAutoscanActive !== autoscanActive) {
        setAutoscanActive(isAutoscanActive);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [widgetTheme, autoscanActive]);

  const handleAction = (action: string) => {
    // @ts-ignore
    if (window.electron?.ipcRenderer) {
      if (action === 'toggle-shield') {
        const nextState = !shieldActive;
        setShieldActive(nextState);
        // @ts-ignore
        window.electron.realtime.toggle({ shield: 'fileSystem', active: nextState });
        return;
      }
      if (action === 'quick-scan') {
        setIsScanning(true);
        setTimeout(() => setIsScanning(false), 5000);
      }
      // @ts-ignore
      window.electron.ipcRenderer.send('widget:action', action);
    }
  };

  const widgetBg = widgetTheme === 'dark' 
    ? 'bg-slate-900/95 border-slate-800 text-white' 
    : 'bg-white/95 border-slate-200 text-slate-800';

  const btnClass = widgetTheme === 'dark'
    ? 'hover:bg-slate-800 text-slate-300'
    : 'hover:bg-slate-100 text-slate-700';

  return (
    <div className="w-screen h-screen flex items-center justify-center bg-transparent select-none font-sans overflow-hidden">
      <div 
        style={{ WebkitAppRegion: 'drag' } as any}
        className={`w-[160px] h-[160px] cursor-move rounded-full border border-slate-300 dark:border-slate-800 flex items-center justify-center relative p-3 transition-all duration-300 ${widgetBg}`}
      >
        {/* Top Button: Quick Scan */}
        <button
          style={{ WebkitAppRegion: 'no-drag' } as any}
          onClick={() => handleAction('/quick-scan')}
          title="Quick Scan"
          className={`absolute top-2 left-1/2 -translate-x-1/2 p-1.5 rounded-full transition-all ${btnClass}`}
        >
          <Search size={16} className={isScanning ? "animate-spin text-primary" : ""} />
        </button>

        {/* Right Button: Optimization */}
        <button
          style={{ WebkitAppRegion: 'no-drag' } as any}
          onClick={() => handleAction('/optimization')}
          title="PC Optimization"
          className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full transition-all ${btnClass}`}
        >
          <Wrench size={16} />
        </button>

        {/* Bottom Button: Audit Reports */}
        <button
          style={{ WebkitAppRegion: 'no-drag' } as any}
          onClick={() => handleAction('/reports')}
          title="Audit Reports"
          className={`absolute bottom-2 left-1/2 -translate-x-1/2 p-1.5 rounded-full transition-all ${btnClass}`}
        >
          <FileText size={16} />
        </button>

        {/* Left Button: Real-time Shield */}
        <button
          style={{ WebkitAppRegion: 'no-drag' } as any}
          onClick={() => handleAction('toggle-shield')}
          title={shieldActive ? "Disable Real-time Protection" : "Enable Real-time Protection"}
          className={`absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full transition-all ${btnClass}`}
        >
          {shieldActive ? (
            <Shield size={16} className="text-green-500" />
          ) : (
            <ShieldAlert size={16} className="text-red-500 animate-pulse" />
          )}
        </button>

        {/* Center Logo */}
        <button
          style={{ WebkitAppRegion: 'no-drag' } as any}
          onClick={() => handleAction('/')}
          title="Open AeroShield Antivirus"
          className="w-12 h-12 bg-blue-600 hover:bg-blue-700 rounded-full flex items-center justify-center shadow-lg border border-white text-white cursor-pointer transition-all active:scale-95"
        >
          <svg width="20" height="20" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 3L4 8V15C4 22 10 27 16 29C22 27 28 22 28 15V8L16 3Z" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            <path d="M16 9V23" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M11 14L16 11L21 14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M11 19L16 16L21 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        {/* Autoscan Background Indicator Bar */}
        {autoscanActive && (
          <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 w-24 flex flex-col items-center select-none pointer-events-none">
            <span className="text-[7px] font-extrabold text-blue-500 uppercase tracking-widest animate-pulse whitespace-nowrap">Auto-Scanning</span>
            <div className="w-full h-1 bg-blue-100 dark:bg-slate-800 rounded-full overflow-hidden mt-0.5 border border-blue-200/20 shadow-sm">
              <div className="h-full bg-blue-500 rounded-full animate-pulse w-2/3"></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
