/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useTaskStore } from './store/useTaskStore';
import { generateDailyPDFReport } from './utils/pdfGenerator';
import { getTodayDateString, formatFriendlyDate } from './utils/dateHelpers';
import Timeline from './components/Timeline';
import WeeklyPlanner from './components/WeeklyPlanner';
import Boards from './components/Boards';
import AnalyticsCharts from './components/AnalyticsCharts';
import Deployments from './components/Deployments';
import AdminPanel from './components/AdminPanel';
import {
  Clock,
  Compass,
  TrendingUp,
  Settings,
  LogOut,
  Download,
  Flame,
  LayoutGrid,
  Bell,
  Sparkles,
  ChevronRight,
  Shield,
  HelpCircle,
  Laptop,
  Smartphone,
  Wifi,
  WifiOff,
  Database,
  RefreshCw,
  Globe,
  MapPin,
  Activity,
} from 'lucide-react';

export default function App() {
  const {
    user,
    tasks,
    activeDate,
    reports,
    settings,
    isOnline,
    isManualOfflineMode,
    pendingSyncQueue,
    syncStatus,
    signInSimulated,
    signInWithGoogle,
    signOutSimulated,
    addPDFReportEntry,
    updateSettings,
    setActiveDate,
    getDailyStatsForDate,
    setManualOfflineMode,
    triggerCloudSync
  } = useTaskStore();

  const [activeTab, setActiveTab] = useState<'Timeline' | 'Planner' | 'Boards' | 'Analytics' | 'Deployments' | 'Admin' | 'Settings'>('Timeline');
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  // Authentication custom form helpers
  const [loginName, setLoginName] = useState('Commander Berserker');
  const [loginEmail, setLoginEmail] = useState('diromaeuropeantowhid@gmail.com');
  const [loginAvatar, setLoginAvatar] = useState('https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120');

  // Trigger dark mode styles
  useEffect(() => {
    const rootElement = document.documentElement;
    if (settings.darkMode) {
      rootElement.classList.add('dark');
    } else {
      rootElement.classList.remove('dark');
    }
  }, [settings.darkMode]);

  // Load daily values automatically
  useEffect(() => {
    setActiveDate(getTodayDateString());
  }, []);

  // Compute stats for current active date
  const stats = getDailyStatsForDate(activeDate);

  // Real-time tracking and location discovery states
  const [currentTime, setCurrentTime] = useState(new Date());
  const [detectedLocation, setDetectedLocation] = useState<{
    country: string;
    countryCode: string;
    city: string;
    ip: string;
    loading: boolean;
    timezone: string;
    isCustom: boolean;
  }>({
    country: 'Detecting Location...',
    countryCode: '',
    city: '',
    ip: '127.0.0.1',
    loading: true,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    isCustom: false,
  });

  const [pingLatency, setPingLatency] = useState<number | null>(null);
  const [customTimezone, setCustomTimezone] = useState<string>('');

  // Live timer tick every second
  useEffect(() => {
    const clockTimer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  // Live internet latency check
  useEffect(() => {
    if (!isOnline || isManualOfflineMode) {
      setPingLatency(null);
      return;
    }

    const checkPing = async () => {
      try {
        const start = performance.now();
        // Measure server response instantly of index.html
        await fetch('/index.html', { method: 'HEAD', cache: 'no-store' });
        const end = performance.now();
        setPingLatency(Math.round(end - start));
      } catch (err) {
        setPingLatency(null);
      }
    };

    checkPing();
    const pingTimer = setInterval(checkPing, 8000);
    return () => clearInterval(pingTimer);
  }, [isOnline, isManualOfflineMode]);

  // Read actual location based on internet/database source API, or fallback dynamically
  useEffect(() => {
    const fetchGeoInfo = async () => {
      try {
        if (!isOnline || isManualOfflineMode) {
          throw new Error('Offline mode Active');
        }
        // Try reliable endpoint for geo lookup
        const res = await fetch('https://ipapi.co/json/');
        if (!res.ok) throw new Error('API request failed');
        const data = await res.json();
        setDetectedLocation({
          country: data.country_name || 'Global Node',
          countryCode: data.country_code || '',
          city: data.city || '',
          ip: data.ip || 'Local Network',
          loading: false,
          timezone: data.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          isCustom: false,
        });
      } catch (err) {
        // Safe robust fallback using browser properties
        const systemTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        const locale = navigator.language || 'en-US';
        let matchedCountry = 'Internet User';
        let code = '';
        try {
          const parts = locale.split('-');
          code = parts[parts.length - 1].toUpperCase();
          if (code.length === 2) {
            const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
            matchedCountry = regionNames.of(code) || 'Local Sandbox';
          }
        } catch {
          // ignore DisplayNames error
        }

        setDetectedLocation({
          country: matchedCountry,
          countryCode: code || 'SYS',
          city: systemTz.split('/')[1]?.replace('_', ' ') || 'Local Server',
          ip: 'Local Loopback',
          loading: false,
          timezone: systemTz,
          isCustom: false,
        });
      }
    };

    fetchGeoInfo();
  }, [isOnline, isManualOfflineMode]);

  const renderTimeInSelectedZone = () => {
    const tzToUse = detectedLocation.timezone;
    try {
      return currentTime.toLocaleTimeString('en-US', {
        timeZone: tzToUse,
        hour12: true,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (e) {
      return currentTime.toLocaleTimeString(); // Safe fallback
    }
  };

  const renderDateInSelectedZone = () => {
    const tzToUse = detectedLocation.timezone;
    try {
      return currentTime.toLocaleDateString('en-US', {
        timeZone: tzToUse,
        weekday: 'long',
        year: 'numeric',
        month: 'short',
        day: '2-digit'
      });
    } catch (e) {
      return currentTime.toLocaleDateString(); // Safe fallback
    }
  };

  const handleTimezoneChange = (timezoneValue: string) => {
    if (timezoneValue === 'DETECT') {
      const systemTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      setDetectedLocation(prev => ({
        ...prev,
        timezone: systemTz,
        isCustom: false
      }));
    } else {
      let detectedCountry = 'Custom Offset';
      let dCode = 'GEO';
      if (timezoneValue === 'Asia/Dhaka') { detectedCountry = 'Bangladesh'; dCode = 'BD'; }
      else if (timezoneValue === 'Asia/Singapore') { detectedCountry = 'Singapore'; dCode = 'SG'; }
      else if (timezoneValue === 'Europe/London') { detectedCountry = 'United Kingdom'; dCode = 'GB'; }
      else if (timezoneValue === 'America/New_York') { detectedCountry = 'United States'; dCode = 'US'; }
      else if (timezoneValue === 'Europe/Paris') { detectedCountry = 'France'; dCode = 'FR'; }
      else if (timezoneValue === 'Asia/Tokyo') { detectedCountry = 'Japan'; dCode = 'JP'; }
      else if (timezoneValue === 'Australia/Sydney') { detectedCountry = 'Australia'; dCode = 'AU'; }
      else if (timezoneValue === 'Asia/Dubai') { detectedCountry = 'United Arab Emirates'; dCode = 'AE'; }
      else if (timezoneValue === 'UTC') { detectedCountry = 'Universal Coordinated Time'; dCode = 'UTC'; }
      
      setDetectedLocation(prev => ({
        ...prev,
        timezone: timezoneValue,
        country: detectedCountry,
        countryCode: dCode,
        isCustom: true
      }));
    }
  };

  /**
   * PDF Download event coordinator
   */
  const handleDownloadPDF = () => {
    const textStats = {
      total: stats.totalTasks,
      completed: stats.completedTasks,
      missed: stats.missedTasks,
      swapped: tasks.filter(t => t.status === 'completed' && t.swappedFromTime).length,
      rate: stats.completionRate
    };

    const pdfDoc = generateDailyPDFReport(activeDate, tasks, textStats);
    pdfDoc.save(`BDS_Briefing_${activeDate}.pdf`);

    // Log the generated report to history list
    addPDFReportEntry(activeDate, textStats);
  };

  /**
   * Google Sign in emulator
   */
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    signInSimulated(loginName, loginEmail, loginAvatar);
  };

  // 1. LOGIN GATE: Show pristine splash screen if user is unauthenticated
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 selection:bg-indigo-500 selection:text-white" id="login_gate_container">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(99,102,241,0.06),transparent_60%)] pointer-events-none" />
        <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px] pointer-events-none" />

        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl relative z-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center p-3.5 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-2xl mb-2">
              <Clock className="w-8 h-8 stroke-[2]" />
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">BERSERKER DAY SCHEDULER</h1>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">
              Command your attention blocks with precision layout and task schedules.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="auth_name" className="block text-xs font-bold text-slate-400 uppercase tracking-widest">DISPLAY NAME</label>
              <input
                id="auth_name"
                type="text"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                placeholder="e.g. Commander Jack"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-550 focus:ring-1 focus:ring-indigo-550 transition-all font-sans"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth_email" className="block text-xs font-bold text-slate-400 uppercase tracking-widest">EMAIL ADDRESS</label>
              <input
                id="auth_email"
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="diromaeuropeantowhid@gmail.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-550 focus:ring-1 focus:ring-indigo-550 transition-all font-sans"
                required
              />
            </div>

            {/* Avatar selectors */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">SELECT AVATAR CHARACTER</label>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { id: 'av1', url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120', name: 'Commander' },
                  { id: 'av2', url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=120', name: 'Sentinel' },
                  { id: 'av3', url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=120', name: 'Vanguard' },
                  { id: 'av4', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120', name: 'Nomad' }
                ].map(av => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setLoginAvatar(av.url)}
                    className={`p-1 rounded-xl border transition-all cursor-pointer relative group ${
                      loginAvatar === av.url ? 'border-indigo-550 bg-indigo-950/20' : 'border-slate-800 hover:border-slate-705'
                    }`}
                  >
                    <img src={av.url} alt={av.name} className="w-10 h-10 rounded-lg mx-auto object-cover" />
                    <span className="text-[9px] text-slate-500 font-bold block mt-1 text-center group-hover:text-slate-300 transition-colors">
                      {av.name}
                    </span>
                    {loginAvatar === av.url && (
                      <div className="absolute top-1 right-1 w-2.5 h-2.5 bg-indigo-500 rounded-full" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Real Firebase Google Authentication Action */}
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full bg-indigo-650 hover:bg-indigo-600 text-white font-bold py-3 px-4 rounded-lg text-sm transition-all focus:outline-none flex items-center justify-center gap-2.5 shadow-lg shadow-indigo-950/50 hover:shadow-indigo-900/30 font-sans cursor-pointer active:scale-98"
            >
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.14-5.136 4.14A5.4 5.4 0 0 1 8.54 13.1a5.4 5.4 0 0 1 5.45-5.44c1.47 0 2.8.53 3.84 1.39l3.12-3.12C18.91 3.93 16.58 3 13.99 3A10.1 10.1 0 0 0 3.9 13.1a10.1 10.1 0 0 0 10.09 10.1c5.54 0 10.1-4.01 10.1-10.1 0-.69-.08-1.35-.21-1.815H12.24Z"/>
              </svg>
              <span>Sign in with Google</span>
            </button>

            <div className="relative py-1 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800"></div></div>
              <span className="relative bg-slate-900 px-3 text-[10px] uppercase font-black text-slate-500 font-sans tracking-widest">or sandbox mode</span>
            </div>

            {/* Offline Sandbox Simulation submit */}
            <button
              type="submit"
              className="w-full bg-slate-800 hover:bg-slate-750 text-slate-200 font-bold py-2.5 px-4 rounded-lg text-xs transition-all focus:outline-none flex items-center justify-center gap-1.5 border border-slate-700/50 cursor-pointer active:scale-98"
            >
              <span>Initialize Simulated Offline Session</span>
            </button>
          </form>

          <div className="text-center pt-2">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-sans flex items-center justify-center gap-1">
              <Shield className="w-3 h-3 text-emerald-500" /> Offline Local storage encryption enabled
            </span>
          </div>
        </div>
      </div>
    );
  }

  // 2. MAIN APPLICATION WORKSPACE LAYOUT
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans transition-colors duration-300" id="app_frame">
      
      {/* HEADER BAR */}
      <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-indigo-650 rounded-xl relative overflow-hidden flex shrink-0">
              <Clock className="w-5 h-5 text-indigo-100 stroke-[2.5]" />
              <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/30 to-indigo-700/10" />
            </div>
            <div>
              <h1 className="text-sm font-black tracking-wider text-slate-100 font-mono flex items-center gap-1">
                BERSERKER <span className="text-indigo-400">DAY</span>
              </h1>
              <p className="text-[10px] text-indigo-300 uppercase font-bold tracking-widest font-mono">Operations Scheduler</p>
            </div>
          </div>

          {/* Core tabs bar for Desktop view */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-950/65 p-1 rounded-xl border border-slate-805">
            {[
              { id: 'Timeline', label: 'Day Timeline', icon: Clock },
              { id: 'Planner', label: 'Weekly Planner', icon: Compass },
              { id: 'Boards', label: 'Execution Boards', icon: LayoutGrid },
              { id: 'Analytics', label: 'My Progress', icon: TrendingUp },
              ...(user?.email === 'diromaeuropeantowhid@gmail.com' ? [{ id: 'Admin', label: 'Admin Panel', icon: Shield }] : []),
              { id: 'Deployments', label: 'System Updates', icon: Sparkles },
              { id: 'Settings', label: 'Settings', icon: Settings },
            ].map(tab => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    setProfileDropdownOpen(false);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    isSelected ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {tab.label}
                </button>
              );
            })}
          </nav>

          {/* User profile dropdown triggers */}
          <div className="flex items-center gap-3 relative">
            
            {/* Quick Daily stats indicator ring */}
            <div className="hidden sm:flex flex-col items-end text-right justify-center">
              <p className="text-xs font-bold text-slate-200">Done Rate: {stats.completionRate}%</p>
              <div className="w-24 h-1.5 bg-slate-950 rounded-full border border-slate-800 overflow-hidden mt-1">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${stats.completionRate}%` }} />
              </div>
            </div>

            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="w-10 h-10 rounded-xl relative border border-slate-700 overflow-hidden hover:border-indigo-400 transition-colors cursor-pointer shrink-0"
              aria-label="Profile navigation dropdown"
            >
              <img src={user.photoURL} alt={user.displayName} className="w-full h-full object-cover" />
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-slate-900" />
            </button>

            {/* Profile Dropdown dialog */}
            {profileDropdownOpen && (
              <div className="absolute right-0 top-12 w-64 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-4 space-y-3 mt-1.5 animate-fade-in text-left">
                <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
                  <img src={user.photoURL} alt={user.fullName} className="w-10 h-10 rounded-lg object-cover border border-slate-700" />
                  <div className="overflow-hidden">
                    <h4 className="text-xs font-bold text-white truncate">{user.displayName}</h4>
                    <p className="text-[10px] text-slate-490 truncate">{user.email}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Rank multiplier:</span>
                    <strong className="text-indigo-450 font-bold">1.25x</strong>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Operations total:</span>
                    <strong className="text-white font-bold">{tasks.length} tasks Today</strong>
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-2 space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('Settings');
                      setProfileDropdownOpen(false);
                    }}
                    className="w-full text-left py-1.5 px-2 text-xs font-semibold text-slate-300 hover:bg-slate-850 hover:text-white rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5" /> Workspace Config
                  </button>
                  
                  <button
                    onClick={signOutSimulated}
                    className="w-full text-left py-1.5 px-2 text-xs font-bold text-rose-450 hover:bg-slate-850 rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MOBILE TAB LIST NAVIGATOR */}
      <div className="md:hidden bg-slate-900 border-b border-slate-800 p-2 grid grid-cols-5 gap-1">
        {[
          { id: 'Timeline', label: 'Day', icon: Clock },
          { id: 'Planner', label: 'Plan', icon: Compass },
          { id: 'Boards', label: 'Boards', icon: LayoutGrid },
          ...(user?.email === 'diromaeuropeantowhid@gmail.com' ? [{ id: 'Admin', label: 'Admin', icon: Shield }] : []),
          { id: 'Deployments', label: 'Updates', icon: Sparkles },
        ].map(tab => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 py-1 px-2 text-center rounded-lg flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                isSelected ? 'bg-indigo-600/20 text-indigo-400 font-bold' : 'text-slate-450 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] select-none">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* CORE WORKSPACE PANEL */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="master_content_wrapper">
        
        {/* RENDER ACTIVE TAB CODES */}
        {activeTab === 'Timeline' && (
          <div className="space-y-6">
            
            {/* Real-Time Location-Based Temporal Sync Center */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5" id="temporal_sync_grid_container">
              
              {/* Left Panel: Real-time Clock, Country & Internet Latency tracker */}
              <div className="md:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4" id="live_timekeeper_panel">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/60 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2.5 bg-indigo-950/80 border border-indigo-900/40 rounded-xl text-indigo-400">
                      <Clock className="w-5 h-5 animate-pulse" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-white uppercase tracking-wider">Dynamic Geo-Temporal Sync</h3>
                      <p className="text-[10px] text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-rose-500" /> Resolved via {detectedLocation.isCustom ? 'Manual Choice' : 'Internet Geolocation Gateway'}
                      </p>
                    </div>
                  </div>

                  {/* Latency and Network Speed bar */}
                  <div className="flex items-center gap-2 bg-slate-950/80 p-2 rounded-lg border border-slate-850 px-3">
                    <div className="w-2.5 h-2.5 rounded-full relative">
                      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                        !isOnline || isManualOfflineMode ? 'bg-rose-450' : (pingLatency && pingLatency < 100 ? 'bg-emerald-400' : 'bg-amber-455')
                      }`} />
                      <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                        !isOnline || isManualOfflineMode ? 'bg-rose-500' : (pingLatency && pingLatency < 100 ? 'bg-emerald-500' : 'bg-amber-500')
                      }`} />
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-slate-350">
                        {!isOnline || isManualOfflineMode ? 'Offline Sandbox' : `Connection Latency: ${pingLatency ? `${pingLatency}ms` : 'Calculating...'}`}
                      </p>
                      <p className="text-[9px] text-slate-500">
                        {!isOnline || isManualOfflineMode ? 'Safe Cache Mode' : (pingLatency && pingLatency < 60 ? '⚡ Ultra Excellent' : '🟢 Standard Bandwidth')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Dynamic Clock Presentation */}
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-black tracking-widest text-indigo-400 block font-mono">LIVE CLOCK TIME</span>
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-black text-white tracking-tight" id="live_clock_ticker">
                        {renderTimeInSelectedZone()}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-350">{renderDateInSelectedZone()}</p>
                  </div>

                  {/* Geolocation metadata presentation */}
                  <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-850 space-y-2 flex flex-col justify-between">
                    <div className="space-y-1">
                      <span className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Identified Network Gateway</span>
                      <div className="flex items-center gap-2">
                        <span className="text-lg leading-none select-none" role="img" aria-label="country-flag">
                          {detectedLocation.countryCode === 'BD' ? '🇧🇩' :
                           detectedLocation.countryCode === 'US' ? '🇺🇸' :
                           detectedLocation.countryCode === 'GB' ? '🇬🇧' :
                           detectedLocation.countryCode === 'SG' ? '🇸🇬' :
                           detectedLocation.countryCode === 'FR' ? '🇫🇷' :
                           detectedLocation.countryCode === 'JP' ? '🇯🇵' :
                           detectedLocation.countryCode === 'AU' ? '🇦🇺' :
                           detectedLocation.countryCode === 'AE' ? '🇦🇪' :
                           detectedLocation.countryCode === 'SYS' ? '💼' : '🌍'}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-slate-200">{detectedLocation.city || 'Global Gateway'}, {detectedLocation.country}</p>
                          <p className="text-[10px] font-mono text-slate-500">IP address: {detectedLocation.ip}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interactiveness: Choose your localized custom timezone/country */}
                <div className="flex flex-col sm:flex-row items-center gap-2 bg-slate-950/40 p-2 rounded-lg border border-slate-850/60 justify-between">
                  <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                    <Globe className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Cross-coordinate time tracking:</span>
                  </div>
                  <select
                    value={detectedLocation.isCustom ? detectedLocation.timezone : 'DETECT'}
                    onChange={(e) => handleTimezoneChange(e.target.value)}
                    className="bg-slate-900 border border-slate-750 text-xs text-indigo-300 font-bold p-1 rounded focus:outline-none w-full sm:w-64 cursor-pointer hover:border-slate-750"
                    id="timezone_locator_selector"
                  >
                    <option value="DETECT">🌍 Auto-Detect (Location Server)</option>
                    <option value="UTC">🕒 Coordinated Universal Time (UTC)</option>
                    <option value="Asia/Dhaka">🇧🇩 Dhaka, Bangladesh (GMT+6)</option>
                    <option value="Asia/Singapore">🇸🇬 Singapore (GMT+8)</option>
                    <option value="Europe/London">🇬🇧 London, United Kingdom (BST/GMT)</option>
                    <option value="America/New_York">🇺🇸 New York, US (EST/EDT)</option>
                    <option value="Europe/Paris">🇫🇷 Paris, France (CEST/CET)</option>
                    <option value="Asia/Tokyo">🇯🇵 Tokyo, Japan (JST)</option>
                    <option value="Australia/Sydney">🇦🇺 Sydney, Australia (AEST)</option>
                    <option value="Asia/Dubai">🇦🇪 Dubai, UAE (GST)</option>
                  </select>
                </div>
              </div>

              {/* Right Panel: Active Operations stats & printable PDF action */}
              <div className="md:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between space-y-4" id="active_brief_downloader">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Today's Briefing Stats</span>
                    <span className="text-[10px] bg-emerald-950/70 text-emerald-400 border border-emerald-900/50 px-2 py-0.5 rounded-full font-black font-mono">ONLINE SYNCED</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center pt-1">
                    <div className="bg-slate-950/50 p-2 rounded-lg border border-slate-850">
                      <strong className="block text-sm font-mono font-black text-indigo-400">{stats.totalTasks}</strong>
                      <span className="text-[9px] text-slate-500 font-bold uppercase">Assigned</span>
                    </div>
                    <div className="bg-slate-950/50 p-2 rounded-lg border border-slate-850">
                      <strong className="block text-sm font-mono font-black text-emerald-400">{stats.completionRate}%</strong>
                      <span className="text-[9px] text-slate-500 font-bold uppercase">Rate</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[10px] text-slate-400 leading-snug">Generate and archive a physical PDF briefing containing today's timelines and completion statistics.</p>
                  <button
                    onClick={handleDownloadPDF}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-500 shadow-md text-xs font-bold rounded-lg flex items-center justify-center gap-2 transform active:scale-95 transition-all cursor-pointer"
                    title="Generates printable stylized PDF Report"
                  >
                    <Download className="w-4 h-4" /> Export Operations PDF
                  </button>
                </div>
              </div>

            </div>

            <Timeline />
          </div>
        )}

        {activeTab === 'Planner' && <WeeklyPlanner />}

        {activeTab === 'Boards' && (
          <Boards onJumpToTimeline={() => setActiveTab('Timeline')} />
        )}

        {activeTab === 'Analytics' && <AnalyticsCharts />}

        {activeTab === 'Deployments' && <Deployments />}

        {activeTab === 'Admin' && user?.email === 'diromaeuropeantowhid@gmail.com' && <AdminPanel />}

        {activeTab === 'Settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="settings_workspace_panel">
            {/* Preferences options cards */}
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl space-y-6 shadow-lg">
                <h3 className="text-md font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Settings className="w-5 h-5 text-indigo-500" /> Workspace Preferences
                </h3>

                <div className="space-y-4">
                  {/* Dark Mode toggle */}
                  <div className="flex items-center justify-between p-4 bg-slate-950 border border-slate-850 rounded-xl">
                    <div className="space-y-1 max-w-sm">
                      <h4 className="text-sm font-bold text-slate-200">Dynamic Dark Contrast Theme</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Optimize rendering colors to visual eye-safety modes across late evening slots.
                      </p>
                    </div>
                    <button
                      onClick={() => updateSettings({ darkMode: !settings.darkMode })}
                      className={`w-12 h-6.5 rounded-full p-1 transition-all duration-300 cursor-pointer flex shrink-0 ${
                        settings.darkMode ? 'bg-indigo-600 justify-end' : 'bg-slate-800 justify-start'
                      }`}
                    >
                      <div className="w-4.5 h-4.5 rounded-full bg-white shadow-md" />
                    </button>
                  </div>

                  {/* Notifications setup */}
                  <div className="flex items-center justify-between p-4 bg-slate-950 border border-slate-855 rounded-xl">
                    <div className="space-y-1 max-w-sm">
                      <h4 className="text-sm font-bold text-slate-200">Web Push Notifications API</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Deliver instant desktop alarm notifications when scheduled tasks start.
                      </p>
                    </div>
                    <button
                      onClick={() => updateSettings({ notificationsEnabled: !settings.notificationsEnabled })}
                      className={`w-12 h-6.5 rounded-full p-1 transition-all duration-300 cursor-pointer flex shrink-0 ${
                        settings.notificationsEnabled ? 'bg-indigo-600 justify-end' : 'bg-slate-800 justify-start'
                      }`}
                    >
                      <div className="w-4.5 h-4.5 rounded-full bg-white shadow-md" />
                    </button>
                  </div>

                  {/* Calendar Start point */}
                  <div className="flex items-center justify-between p-4 bg-slate-950 border border-slate-855 rounded-xl">
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-slate-200">Cycle Commencement Day</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">Select default start point day for 7-day planner tabs.</p>
                    </div>
                    <select
                      value={settings.weekStartDay}
                      onChange={(e: any) => updateSettings({ weekStartDay: e.target.value })}
                      className="bg-slate-900 border border-slate-800 text-xs font-bold text-indigo-400 rounded-lg p-2 focus:outline-none"
                    >
                      <option value="Sunday">Sunday Start</option>
                      <option value="Monday">Monday Start</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Offline Synchronization & Cloud Registry Options */}
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl space-y-6 shadow-lg">
                <h3 className="text-md font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Database className="w-5 h-5 text-indigo-500" /> Offline Sync & Database Gateway
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed font-sans">
                  Configure your device synchronization strategy. When offline, all scheduled tasks, plans, and preferences are securely cached inside your local sandbox container database and automatically or manually synchronized once server connections are established.
                </p>

                <div className="space-y-4">
                  {/* Connection Status indicator */}
                  <div className="flex items-center justify-between p-4 bg-slate-950 border border-slate-850 rounded-xl">
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-slate-200">Network Gateway Status</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">Detects live internet connection availability.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {isOnline ? (
                        <span className="px-3 py-1 text-xs font-bold text-emerald-400 bg-emerald-950 border border-emerald-900/60 rounded-full flex items-center gap-1.5 shadow-sm">
                          <Wifi className="w-3.5 h-3.5" /> Online / Connected
                        </span>
                      ) : (
                        <span className="px-3 py-1 text-xs font-bold text-rose-400 bg-rose-950 border border-rose-900/60 rounded-full flex items-center gap-1.5 shadow-sm animate-pulse">
                          <WifiOff className="w-3.5 h-3.5" /> Offline / Disconnected
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Simulated Offline Mode toggle */}
                  <div className="flex items-center justify-between p-4 bg-slate-950 border border-slate-850 rounded-xl">
                    <div className="space-y-1 max-w-sm">
                      <h4 className="text-sm font-bold text-slate-200">Force-Offline Sandbox (Manual override)</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Manually isolate the local application from the cloud database server to test offline functionality and queue local changes.
                      </p>
                    </div>
                    <button
                      onClick={() => setManualOfflineMode(!isManualOfflineMode)}
                      className={`w-12 h-6.5 rounded-full p-1 transition-all duration-300 cursor-pointer flex shrink-0 ${
                        isManualOfflineMode ? 'bg-amber-600 justify-end' : 'bg-slate-800 justify-start'
                      }`}
                    >
                      <div className="w-4.5 h-4.5 rounded-full bg-white shadow-md" />
                    </button>
                  </div>

                  {/* Pending synchronization queue stats and manual trigger */}
                  <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-slate-200">Pending Local Sync Queue</h4>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Tracks compiled task changes made offline waiting to push to Google Firebase servers.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs bg-slate-900 border border-slate-800 font-mono font-bold px-2.5 py-1 text-amber-500 rounded-lg">
                          {pendingSyncQueue.length} pending operations
                        </span>
                      </div>
                    </div>

                    {pendingSyncQueue.length > 0 && (
                      <div className="max-h-[140px] overflow-y-auto bg-slate-900/50 rounded-lg border border-slate-850 p-2.5 text-[11px] font-mono space-y-1">
                        {pendingSyncQueue.slice(-5).map((action: any) => (
                          <div key={action.id} className="flex items-center justify-between text-slate-400">
                            <span className="text-indigo-400 font-bold">{action.type}</span>
                            <span className="text-slate-500 font-normal">{action.collection} ID: {action.documentId.slice(0, 10)}...</span>
                          </div>
                        ))}
                        {pendingSyncQueue.length > 5 && (
                          <div className="text-center text-[10px] text-slate-500 font-sans italic pt-1">
                            + {pendingSyncQueue.length - 5} additional operations in sync backlog
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-end pt-2">
                      <button
                        onClick={() => triggerCloudSync()}
                        disabled={pendingSyncQueue.length === 0 || !isOnline || isManualOfflineMode}
                        className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center gap-2 shadow-lg transition-all ${
                          pendingSyncQueue.length === 0 || !isOnline || isManualOfflineMode
                            ? 'bg-slate-850 border border-slate-800 text-slate-500 cursor-not-allowed shadow-none'
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500 transform active:scale-95 cursor-pointer'
                        }`}
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                        {syncStatus === 'syncing' ? 'Synchronizing Archive...' : 'Sync Pending Actions Now'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* PC and Mobile Native Application Download Center */}
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl space-y-6 shadow-lg">
                <h3 className="text-md font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Download className="w-5 h-5 text-emerald-500" /> PC & Mobile Application Installation Hub
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed font-sans">
                  Access the Berserker Day Scheduler client on any system natively. Follow the setup directions below to compile, build, or deploy individual application builds to your devices.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* PC Version */}
                  <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                        <Laptop className="w-4 h-4 text-indigo-400" /> PC / Desktop Build
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Install as a high-performance Progressive Web App (PWA) with native system notifications, keyboard bindings, and standalone offline database containers.
                      </p>
                      <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-4 leading-normal">
                        <li>Open this application inside **Google Chrome** or **Microsoft Edge**.</li>
                        <li>Look at the address bar on the right side next to the bookmark symbol.</li>
                        <li>Click the **"Install App"** square icon (or click settings and choose **"Save and share &gt; Install Page as App"**).</li>
                        <li>The system will launch as a dedicated desktop app with zero browser window margins!</li>
                      </ul>
                    </div>
                    <div className="pt-2">
                      <span className="inline-block text-[10px] font-mono font-bold bg-indigo-950 border border-indigo-900/60 p-1.5 px-3 rounded-md text-indigo-400">
                        Desktop Standalone Support: Enabled
                      </span>
                    </div>
                  </div>

                  {/* Mobile Android / APK Version */}
                  <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                        <Smartphone className="w-4 h-4 text-emerald-400" /> Mobile Build (Android APK)
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed font-sans">
                        Deploy the Berserker portal as a lightweight Android standalone app. All operations continue to run offline automatically, syncing instantly when internet is detected.
                      </p>
                      <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-4 leading-normal">
                        <li>**PWA Android App**: Open this site on Chrome for Android, tap the vertical ellipsis menu and choose **"Add to Home screen"**. This registers the PWA in your Android launcher.</li>
                        <li>**Developer Native APK**: You can package this web repository easily using tools like **Capacitor** or **PWA2APK** to download a compiled `.apk` installer file for offline hosting.</li>
                        <li>**Automatic OTA Updates**: Since the app runs client-side backed by server-side Firebase, any edits made by the creator are deployed Over-the-Air instantly without requiring you to download a new APK!</li>
                      </ul>
                    </div>
                    <div className="pt-2">
                      <span className="inline-block text-[10px] font-mono font-bold bg-emerald-950 border border-emerald-900/60 p-1.5 px-3 rounded-md text-emerald-400">
                        Over-The-Air Sync Support: Active
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Historic Generated Reports Log Section */}
            <div className="lg:col-span-4 bg-slate-900 border border-slate-800 p-6 rounded-xl space-y-4 shadow-lg" id="performance_reports_history_log">
              <h3 className="text-md font-bold text-white flex items-center gap-2">
                <Download className="w-5 h-5 text-emerald-500" /> Performance Report Logs
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                A ledger mapping historic PDF filings downloaded over current cycles.
              </p>

              {reports.length === 0 ? (
                <div className="text-center py-8 bg-slate-950 rounded-xl border border-slate-850 p-4 space-y-1">
                  <p className="text-xs text-slate-400 font-sans italic">No reports recorded yet.</p>
                  <p className="text-[10px] text-slate-500 leading-normal">
                    Generate the schedule briefing from the Timeline header first!
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                  {reports.map((report, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-950/80 border border-slate-850 rounded-lg flex items-center justify-between group hover:border-indigo-500/25 transition-all"
                    >
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-indigo-400 font-mono">{report.date}</p>
                        <p className="text-[9px] text-slate-400 font-sans flex items-center gap-1"><Shield className="w-2.5 h-2.5 text-emerald-500" /> Score: {report.summary.rate}% done</p>
                      </div>
                      <button
                        onClick={() => {
                          // Allow user to download again by generating live PDF
                          const textStats = {
                            total: report.summary.total,
                            completed: report.summary.completed,
                            missed: report.summary.missed,
                            swapped: report.summary.swapped,
                            rate: report.summary.rate
                          };
                          const regeneratedDoc = generateDailyPDFReport(report.date, tasks, textStats);
                          regeneratedDoc.save(`BDS_Briefing_${report.date}.pdf`);
                        }}
                        className="p-1 px-2 bg-indigo-950 border border-indigo-900 hover:bg-indigo-600 hover:text-white rounded text-[10px] font-bold text-indigo-300 transition-all cursor-pointer flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> Get
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* FOOTER BAR */}
      <footer className="bg-slate-900 border-t border-slate-850 py-10 mt-20 text-center text-xs text-slate-500" id="footer_bar">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p>© 2026 Berserker Day Scheduler. All Rights Reserved.</p>
          <p className="text-[10px] text-indigo-400 font-bold flex items-center justify-center gap-1"><HelpCircle className="w-3.5 h-3.5" /> High-Performance Offline-First Operations Portal</p>
        </div>
      </footer>
    </div>
  );
}
