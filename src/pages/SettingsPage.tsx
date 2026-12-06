import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';
import { Shield, Bell, Power, RefreshCw, EyeOff, Globe, Palette } from 'lucide-react';
import { motion } from 'framer-motion';

function Toggle({ checked, onChange }: { checked: boolean; onChange: (c: boolean) => void }) {
  return (
    <button
      type="button"
      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
        checked ? 'bg-primary' : 'bg-gray-200'
      }`}
      onClick={() => onChange(!checked)}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function SettingsPage() {
  const [settings, setSettings] = useState(() => ({
    realTime: true,
    notifications: localStorage.getItem('aeroshield_notifications') !== 'false',
    startupLaunch: localStorage.getItem('aeroshield_startupLaunch') !== 'false',
    autoUpdates: localStorage.getItem('aeroshield_autoUpdates') !== 'false',
  }));
  const [theme, setTheme] = useState(() => localStorage.getItem('aeroshield_theme') || 'Light (Default)');
  const [lang, setLang] = useState(() => localStorage.getItem('aeroshield_lang') || 'English');
  const [widgetEnabled, setWidgetEnabled] = useState(() => localStorage.getItem('aeroshield_desktop_widget') !== 'false');
  const [widgetTheme, setWidgetTheme] = useState(() => localStorage.getItem('aeroshield_widget_theme') || 'light');
  const [isExclusionsModalOpen, setIsExclusionsModalOpen] = useState(false);
  const [exclusionsList, setExclusionsList] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('aeroshield_exclusions') || '[]');
    } catch (e) {
      return [];
    }
  });
  const [newExclusionInput, setNewExclusionInput] = useState('');

  const addExclusion = () => {
    if (!newExclusionInput.trim()) return;
    const updated = [...exclusionsList, newExclusionInput.trim()];
    setExclusionsList(updated);
    localStorage.setItem('aeroshield_exclusions', JSON.stringify(updated));
    setNewExclusionInput('');
  };

  const removeExclusion = (index: number) => {
    const updated = exclusionsList.filter((_, i) => i !== index);
    setExclusionsList(updated);
    localStorage.setItem('aeroshield_exclusions', JSON.stringify(updated));
  };

  useEffect(() => {
    // @ts-ignore
    if (window.electron?.realtime) {
      // @ts-ignore
      window.electron.realtime.getStatus().then((status: any) => {
        if (status) {
          setSettings(prev => ({
            ...prev,
            realTime: status.fileSystem
          }));
        }
      });
    }
  }, []);

  const toggleSetting = async (key: keyof typeof settings) => {
    const nextVal = !settings[key];
    if (key === 'realTime') {
      // @ts-ignore
      if (window.electron?.realtime) {
        // @ts-ignore
        const status = await window.electron.realtime.toggle({ shield: 'fileSystem', active: nextVal });
        if (status) {
          setSettings((prev) => ({ ...prev, realTime: status.fileSystem }));
        }
        return;
      }
    }
    localStorage.setItem(`aeroshield_${key}`, String(nextVal));
    setSettings((prev) => ({ ...prev, [key]: nextVal }));
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <div className="p-8 pb-20 max-w-4xl mx-auto">
      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-textMain">Settings</h1>
          <p className="text-textSecondary mt-1">Manage your security preferences and application behavior.</p>
        </div>

        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle>Protection</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-blue-50 text-primary rounded-lg">
                    <Shield size={24} />
                  </div>
                  <div>
                    <h3 className="font-medium text-textMain">Real-Time Protection</h3>
                    <p className="text-sm text-textSecondary">Monitor your device continuously for threats.</p>
                  </div>
                </div>
                <Toggle checked={settings.realTime} onChange={() => toggleSetting('realTime')} />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-gray-50 text-gray-500 rounded-lg">
                    <EyeOff size={24} />
                  </div>
                  <div>
                    <h3 className="font-medium text-textMain">Exclusions</h3>
                    <p className="text-sm text-textSecondary">Manage files and folders ignored by scans.</p>
                  </div>
                </div>
                <button onClick={() => setIsExclusionsModalOpen(true)} className="text-sm font-medium text-primary hover:underline">Manage</button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle>General</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-gray-50 text-gray-500 rounded-lg">
                    <Power size={24} />
                  </div>
                  <div>
                    <h3 className="font-medium text-textMain">Startup Launch</h3>
                    <p className="text-sm text-textSecondary">Launch AeroShield automatically when Windows starts.</p>
                  </div>
                </div>
                <Toggle checked={settings.startupLaunch} onChange={() => toggleSetting('startupLaunch')} />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-gray-50 text-gray-500 rounded-lg">
                    <Bell size={24} />
                  </div>
                  <div>
                    <h3 className="font-medium text-textMain">Notifications</h3>
                    <p className="text-sm text-textSecondary">Show Windows notifications for threats and updates.</p>
                  </div>
                </div>
                <Toggle checked={settings.notifications} onChange={() => toggleSetting('notifications')} />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-gray-50 text-gray-500 rounded-lg">
                    <RefreshCw size={24} />
                  </div>
                  <div>
                    <h3 className="font-medium text-textMain">Automatic Updates</h3>
                    <p className="text-sm text-textSecondary">Automatically download and install virus signatures.</p>
                  </div>
                </div>
                <Toggle checked={settings.autoUpdates} onChange={() => toggleSetting('autoUpdates')} />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle>Appearance & Localization</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-gray-50 text-gray-500 rounded-lg">
                    <Palette size={24} />
                  </div>
                  <div>
                    <h3 className="font-medium text-textMain">Theme</h3>
                    <p className="text-sm text-textSecondary">Choose between light, dark, or system preference.</p>
                  </div>
                </div>
                <select 
                  value={theme}
                  onChange={(e) => {
                    const nextTheme = e.target.value;
                    setTheme(nextTheme);
                    localStorage.setItem('aeroshield_theme', nextTheme);
                    if (nextTheme === 'Dark') {
                      document.documentElement.classList.add('dark');
                    } else {
                      document.documentElement.classList.remove('dark');
                    }
                  }}
                  className="bg-background border border-border text-textMain text-sm rounded-lg focus:ring-primary focus:border-primary block p-2 outline-none cursor-pointer"
                >
                  <option>Light (Default)</option>
                  <option>Dark</option>
                  <option>System</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-gray-50 text-gray-500 rounded-lg">
                    <Globe size={24} />
                  </div>
                  <div>
                    <h3 className="font-medium text-textMain">Language</h3>
                    <p className="text-sm text-textSecondary">Change application language.</p>
                  </div>
                </div>
                <select 
                  value={lang}
                  onChange={(e) => {
                    const nextLang = e.target.value;
                    setLang(nextLang);
                    localStorage.setItem('aeroshield_lang', nextLang);
                  }}
                  className="bg-background border border-border text-textMain text-sm rounded-lg focus:ring-primary focus:border-primary block p-2 outline-none cursor-pointer"
                >
                  <option>English</option>
                  <option>Hindi</option>
                  <option>Spanish</option>
                </select>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle>Desktop Gadget Widget</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-gray-50 text-gray-500 rounded-lg">
                    <Palette size={24} />
                  </div>
                  <div>
                    <h3 className="font-medium text-textMain">Display Desktop Widget</h3>
                    <p className="text-sm text-textSecondary">Show a floating quick control widget on your desktop screen.</p>
                  </div>
                </div>
                <Toggle 
                  checked={widgetEnabled} 
                  onChange={(checked) => {
                    setWidgetEnabled(checked);
                    localStorage.setItem('aeroshield_desktop_widget', checked ? 'true' : 'false');
                    // @ts-ignore
                    if (window.electron?.ipcRenderer) {
                      const userEmail = localStorage.getItem('aeroshield_user_email');
                      // @ts-ignore
                      window.electron.ipcRenderer.send('settings:save', { desktopWidget: checked, userEmail });
                    }
                  }} 
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-gray-50 text-gray-500 rounded-lg">
                    <Palette size={24} />
                  </div>
                  <div>
                    <h3 className="font-medium text-textMain">Widget Styling</h3>
                    <p className="text-sm text-textSecondary">Select the color design and layout style of the gadget widget.</p>
                  </div>
                </div>
                <select 
                  value={widgetTheme}
                  onChange={(e) => {
                    const nextStyle = e.target.value;
                    setWidgetTheme(nextStyle);
                    localStorage.setItem('aeroshield_widget_theme', nextStyle);
                    // @ts-ignore
                    if (window.electron?.ipcRenderer) {
                      // @ts-ignore
                      window.electron.ipcRenderer.send('settings:save', { widgetTheme: nextStyle });
                    }
                  }}
                  className="bg-background border border-border text-textMain text-sm rounded-lg focus:ring-primary focus:border-primary block p-2 outline-none cursor-pointer"
                >
                  <option value="light">White Minimalist</option>
                  <option value="dark">Dark Minimalist</option>
                </select>
              </div>
            </CardContent>
          </Card>
        </motion.div>

      </motion.div>

      {isExclusionsModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-card border border-border w-full max-w-md rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-textMain">Manage Exclusions</h3>
              <button onClick={() => setIsExclusionsModalOpen(false)} className="text-textSecondary hover:text-textMain text-lg font-semibold">&times;</button>
            </div>
            <p className="text-sm text-textSecondary">Files and folders listed below will be completely ignored during system scans.</p>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. C:\Folder or filename"
                value={newExclusionInput}
                onChange={(e) => setNewExclusionInput(e.target.value)}
                className="flex-1 bg-background border border-border rounded-xl px-3 py-2 text-sm text-textMain outline-none focus:border-primary"
              />
              <Button onClick={addExclusion} size="sm">Add</Button>
            </div>

            <div className="border border-border rounded-xl max-h-48 overflow-y-auto divide-y divide-border bg-background">
              {exclusionsList.length === 0 ? (
                <div className="p-4 text-center text-sm text-textSecondary">No custom exclusions configured.</div>
              ) : (
                exclusionsList.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 text-sm text-textMain">
                    <span className="truncate flex-1 pr-4">{item}</span>
                    <button onClick={() => removeExclusion(idx)} className="text-red-500 hover:text-red-700 text-xs font-semibold">Remove</button>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={() => setIsExclusionsModalOpen(false)}>Close</Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
