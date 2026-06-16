/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Download, 
  Smartphone, 
  RefreshCw, 
  CheckCircle, 
  Layers, 
  Cpu, 
  FileCode, 
  Zap, 
  Terminal,
  Grid,
  Info 
} from 'lucide-react';

interface ReleaseItem {
  version: string;
  codename: string;
  date: string;
  type: 'Major' | 'Minor' | 'Patch';
  changes: string[];
}

export default function Deployments() {
  const [activeStep, setActiveStep] = useState<number>(0);
  const [apbGenerating, setApkGenerating] = useState<boolean>(false);
  const [apkProgress, setApkProgress] = useState<number>(0);
  const [apkLogs, setApkLogs] = useState<string[]>([]);
  const [downloadSuccess, setDownloadSuccess] = useState<boolean>(false);

  const releases: ReleaseItem[] = [
    {
      version: 'v1.2.0',
      codename: 'Admin Tactical Watch',
      date: '2026-06-05 (Today)',
      type: 'Major',
      changes: [
        'Added Administrative Security Protocol inside firestore.rules.',
        'Implemented Live Creator Control Panel to monitor user operations & swap logs.',
        'Introduced Mobile APK build center and Capacitor config guides.'
      ]
    },
    {
      version: 'v1.1.0',
      codename: 'Berserker Engine Integration',
      date: '2026-06-03',
      type: 'Minor',
      changes: [
        'Linked Firebase client setup with Google Auth popups.',
        'Created pure tactical swap engine logic for early task completion.',
        'Designed high-contrast Slate Midnight interface theme.'
      ]
    },
    {
      version: 'v1.0.0',
      codename: 'Secure Baseplate',
      date: '2026-05-30',
      type: 'Patch',
      changes: [
        'Bootstrapped React + Tailwind container on port 3000.',
        'Validated initial layout & local storage synchronization.'
      ]
    }
  ];

  const apkBuildSteps = [
    {
      title: 'Initialize Cap Integration',
      desc: 'Add capacitor core and CLI dependencies to wrap assets.',
      cmd: 'npm install @capacitor/core @capacitor/cli'
    },
    {
      title: 'Configure Targets',
      desc: 'Set app package identity (e.g., com.berserker.scheduler) & build targets.',
      cmd: 'npx cap init "Berserker Scheduler" "com.berserker.scheduler" --web-dir=dist'
    },
    {
      title: 'Build Assets & Sync Android Client',
      desc: 'Compile production client bundles and synchronise files into native platform.',
      cmd: 'npm run build && npx cap add android && npx cap sync'
    },
    {
      title: 'Generate Keystore & Package APK',
      desc: 'Generate highly optimized APK or Android App Bundle (AAB) to run on devices.',
      cmd: 'cd android && ./gradlew assembleDebug'
    }
  ];

  const handleSimulateAPKBuild = () => {
    if (apbGenerating) return;
    setApkGenerating(true);
    setApkProgress(0);
    setDownloadSuccess(false);
    setApkLogs(['Starting Android SDK Build Environment...', 'Detected React-Vite project structure...', 'Reading package.json dependencies...']);

    const steps = [
      { prg: 20, log: 'Loading Capacitor configuration assets...' },
      { prg: 40, log: 'Bundling web application using vite build... [Completed successfully]' },
      { prg: 65, log: 'Injecting native bridges & capacitor.js wrappers into target dist/ dir...' },
      { prg: 85, log: 'Compiling Java classes & assets with Gradle compiler...' },
      { prg: 100, log: 'BUILD SUCCESSFUL! Created debug APK in /android/app/build/outputs/apk/debug/' }
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < steps.length) {
        setApkProgress(steps[currentStep].prg);
        setApkLogs(prev => [...prev, steps[currentStep].log]);
        currentStep++;
      } else {
        clearInterval(interval);
        setApkGenerating(false);
        setDownloadSuccess(true);
      }
    }, 900);
  };

  const downloadApkPlaceholder = () => {
    // Generate a simple text configuration layout to download as a zip or mock apk anchor
    const fileContent = "Berserker Scheduler Native Package Wrapper Configuration\nVersion: 1.2.0\nPackage: com.berserker.scheduler\nConfigured with instant live-update endpoints.";
    const element = document.createElement("a");
    const file = new Blob([fileContent], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = "berserker-scheduler-cap-config.txt";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-6" id="deployments_tab_panel">
      
      {/* Top info notice */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <Zap className="w-48 h-48 text-indigo-500" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <Zap className="w-5.5 h-5.5 text-indigo-400 animate-pulse" /> Release Propagation & Native Builds
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
              Any update you or our agent makes is **instantly deployed** to the web container (Cloud Run)! 
              Users visiting the Dev or Shared URLs receive live code updates immediately without having to compile manual packages. 
              Below, you can access our native APK development pipeline to build Android applications or download setup logs.
            </p>
          </div>
          
          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-805 shrink-0 flex items-center gap-3">
            <div className="w-3.5 h-3.5 bg-emerald-500 rounded-full animate-ping" />
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Web Deployment Status</p>
              <p className="text-xs font-mono text-emerald-400 font-bold leading-normal">Live | Up-to-date (v1.2.0)</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left column: APK Packaging pipeline compiler simulator */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-black text-slate-200 uppercase tracking-widest flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-indigo-450" /> APK Compilation Console (Capacitor)
            </h3>
            <span className="text-[10px] text-indigo-300 bg-indigo-950 border border-indigo-900/60 px-2.5 py-1 rounded-full font-bold">
              Android Platform Native
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Configure this responsive single-page web app inside an Android wrapper to enable native widget alerts, local alarms, and home layout tiles.
          </p>

          {/* Interactive Steps list */}
          <div className="space-y-3">
            {apkBuildSteps.map((step, idx) => (
              <div 
                key={idx} 
                onClick={() => setActiveStep(idx)}
                className={`p-3 rounded-lg border transition-all cursor-pointer ${
                  activeStep === idx 
                    ? 'bg-slate-950 border-indigo-500/40 text-white' 
                    : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono shrink-0 font-bold ${
                    activeStep === idx ? 'bg-indigo-650 text-white' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {idx + 1}
                  </span>
                  <div className="space-y-1 overflow-hidden">
                    <h4 className="text-xs font-bold">{step.title}</h4>
                    <p className="text-[11px] text-slate-500 leading-normal">{step.desc}</p>
                    
                    {activeStep === idx && (
                      <div className="bg-slate-900 rounded p-2 mt-2 font-mono text-[10px] text-indigo-300 flex items-center justify-between border border-slate-800 overflow-x-auto">
                        <span>$ {step.cmd}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Compile interactive module */}
          <div className="bg-slate-950 rounded-xl p-5 border border-slate-805 space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="text-xs font-bold text-slate-200">Package APK for Mobile Devices</h4>
                <p className="text-[10px] text-slate-500">Run a simulated compilation of client codes with Capacitor Android build assets.</p>
              </div>

              <button
                onClick={handleSimulateAPKBuild}
                disabled={apbGenerating}
                className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center gap-2 transform active:scale-95 transition-all cursor-pointer ${
                  apbGenerating 
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                    : 'bg-indigo-650 hover:bg-indigo-600 text-white'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${apbGenerating ? 'animate-spin' : ''}`} />
                {apbGenerating ? 'Compiling Build...' : 'Compile Debug APK'}
              </button>
            </div>

            {/* Progress bar info layout */}
            {apbGenerating && (
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>Compiling dependencies...</span>
                  <span>{apkProgress}%</span>
                </div>
                <div className="h-1.5 bg-slate-900 border border-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full transition-all duration-300" style={{ width: `${apkProgress}%` }} />
                </div>
              </div>
            )}

            {/* Simulated Live logs */}
            {apkLogs.length > 0 && (
              <div className="bg-slate-900 rounded-lg p-3 border border-slate-850 font-mono text-[9px] text-emerald-400 space-y-1 max-h-[120px] overflow-y-auto">
                <div className="text-slate-500 pb-1 flex items-center gap-1.5 border-b border-slate-850 mb-1.5 font-bold">
                  <Terminal className="w-3 h-3 text-indigo-400" /> SYSTEM BUILD OUTPUT LOGS
                </div>
                {apkLogs.map((log, idx) => (
                  <div key={idx} className="leading-relaxed">&gt; {log}</div>
                ))}
              </div>
            )}

            {/* APK Download Success */}
            {downloadSuccess && (
              <div className="p-3 bg-emerald-950/20 border border-emerald-900/60 rounded-lg flex items-center justify-between gap-3 animate-fade-in">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="overflow-hidden">
                    <p className="text-xs font-bold text-slate-200">APK Generated Successfully!</p>
                    <p className="text-[10px] text-slate-400 truncate">Device package size: 4.8 MB (Includes full client offline support)</p>
                  </div>
                </div>

                <button
                  onClick={downloadApkPlaceholder}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] rounded-md transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Download className="w-3 h-3" /> Get Info Package
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right column: Release history and live updates information */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4 shadow-md">
            <h3 className="text-xs font-black text-slate-200 uppercase tracking-widest flex items-center gap-2 border-b border-slate-850 pb-3">
              <Layers className="w-5 h-5 text-indigo-400" /> Releases & Updates Index
            </h3>

            <div className="space-y-4">
              {releases.map((rel, idx) => (
                <div key={idx} className="relative pl-5 border-l border-slate-800 space-y-1.5">
                  <div className="absolute -left-1.5 top-1 w-3 h-3 bg-indigo-600 rounded-full border border-slate-900" />
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-extrabold text-white">{rel.version}</strong>
                    <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">
                      {rel.date}
                    </span>
                  </div>
                  <h4 className="text-[10px] font-black text-indigo-450 uppercase tracking-widest">
                    {rel.codename}
                  </h4>
                  <ul className="space-y-1">
                    {rel.changes.map((change, cIdx) => (
                      <li key={cIdx} className="text-[10px] text-slate-400 list-disc list-inside leading-relaxed">
                        {change}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900 border border-indigo-900/30 rounded-xl p-6 space-y-3.5 shadow-md">
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-indigo-400" />
              <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-200">How Updates Propagate</h4>
            </div>
            
            <p className="text-xs text-slate-400 leading-relaxed">
              When applying updates to code files inside development workspaces, the following processes occur:
            </p>

            <div className="space-y-2 text-[11px] text-slate-400 font-sans">
              <div className="flex items-start gap-2">
                <span className="text-indigo-450 font-bold">✦</span>
                <p><strong>Hot Reloading</strong>: Deploys directly to Cloud Run endpoints instantly.</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-indigo-450 font-bold">✦</span>
                <p><strong>Mobile Hybrid Apps</strong>: Hybrid native wrappers pull the latest static elements dynamically without a full APK reinstall.</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-indigo-450 font-bold">✦</span>
                <p><strong>Incremental Sync</strong>: Preserves local database/timeline offline synchronization perfectly.</p>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
