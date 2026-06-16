/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  collection, 
  getDocs, 
  query, 
  where,
  onSnapshot 
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { UserProfile, Task, SwapHistoryItem, DailyReport } from '../types';
import { 
  Users, 
  Activity, 
  ShieldAlert, 
  Clock, 
  Search, 
  Eye, 
  RefreshCw, 
  ArrowLeftRight, 
  FileText, 
  Calendar,
  CheckCircle2,
  XCircle,
  HelpCircle,
  TrendingUp,
  Award
} from 'lucide-react';
import { getTodayDateString } from '../utils/dateHelpers';

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState<'users' | 'activity_feed'>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Selected User Monitoring details
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [selectedUserTasks, setSelectedUserTasks] = useState<Task[]>([]);
  const [selectedUserSwaps, setSelectedUserSwaps] = useState<SwapHistoryItem[]>([]);
  const [selectedUserReports, setSelectedUserReports] = useState<DailyReport[]>([]);
  const [selectedUserStats, setSelectedUserStats] = useState<{
    total: number;
    completed: number;
    skipped: number;
    rate: number;
  }>({ total: 0, completed: 0, skipped: 0, rate: 0 });

  const [loadingMonitoring, setLoadingMonitoring] = useState<boolean>(false);

  // Fallback simulated sandbox users for sandbox mode
  const SIMULATED_USERS: UserProfile[] = [
    {
      uid: 'sim_user_1',
      displayName: 'Commander Jack Spencer',
      email: 'jack@berserker-ops.org',
      photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120',
      createdAt: '2026-06-01T12:00:00Z'
    },
    {
      uid: 'sim_user_2',
      displayName: 'Sentinel Aria Vance',
      email: 'aria.vance@tactical-division.com',
      photoURL: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=120',
      createdAt: '2026-06-02T15:30:00Z'
    },
    {
      uid: 'sim_user_3',
      displayName: 'Vanguard Lucas Cole',
      email: 'l.cole@vanguard-ops.net',
      photoURL: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=120',
      createdAt: '2026-06-04T09:15:00Z'
    },
    {
      uid: 'sim_user_4',
      displayName: 'Nomad Zoe Croft',
      email: 'zoe.croft@outer-sectors.io',
      photoURL: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=120',
      createdAt: '2026-06-05T08:00:00Z'
    }
  ];

  const SIMULATED_TASKS: Record<string, Task[]> = {
    'sim_user_1': [
      { taskId: 'st1', title: 'Daily Command Briefing', assignedTime: '08:00', assignedDate: getTodayDateString(), dayOfWeek: 'Friday', status: 'completed', isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: '07:45' },
      { taskId: 'st2', title: 'Tactical Gym Conditioning', assignedTime: '10:00', assignedDate: getTodayDateString(), dayOfWeek: 'Friday', status: 'completed', isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: '09:50' },
      { taskId: 'st3', title: 'Review Database Blueprints', assignedTime: '13:00', assignedDate: getTodayDateString(), dayOfWeek: 'Friday', status: 'pending', isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
      { taskId: 'st4', title: 'Audit Rules Compliance', assignedTime: '16:00', assignedDate: getTodayDateString(), dayOfWeek: 'Friday', status: 'skipped', isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null }
    ],
    'sim_user_2': [
      { taskId: 'st5', title: 'System Sensor Synthesis', assignedTime: '09:00', assignedDate: getTodayDateString(), dayOfWeek: 'Friday', status: 'completed', isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: '08:40' },
      { taskId: 'st6', title: 'Compile Target Execution Matrices', assignedTime: '11:00', assignedDate: getTodayDateString(), dayOfWeek: 'Friday', status: 'swapped', isSubtask: false, parentTaskId: null, swappedFromTime: '14:00', actualCompletionTime: null },
      { taskId: 'st7', title: 'Tactics Sync Alignment', assignedTime: '14:00', assignedDate: getTodayDateString(), dayOfWeek: 'Friday', status: 'completed', isSubtask: false, parentTaskId: null, swappedFromTime: '11:00', actualCompletionTime: '11:15' }
    ],
    'sim_user_3': [
      { taskId: 'st8', title: 'Morning Sector Flight Scan', assignedTime: '07:30', assignedDate: getTodayDateString(), dayOfWeek: 'Friday', status: 'skipped', isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
      { taskId: 'st9', title: 'Deploy Sandbox Testing Suite', assignedTime: '10:30', assignedDate: getTodayDateString(), dayOfWeek: 'Friday', status: 'pending', isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null }
    ]
  };

  const SIMULATED_SWAPS: Record<string, SwapHistoryItem[]> = {
    'sim_user_2': [
      {
        swapId: 'sw1',
        originalTask: { taskId: 'st7', title: 'Tactics Sync Alignment', assignedTime: '14:00', assignedDate: getTodayDateString(), dayOfWeek: 'Friday', status: 'pending', isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
        displacedTask: { taskId: 'st6', title: 'Compile Target Execution Matrices', assignedTime: '11:00', assignedDate: getTodayDateString(), dayOfWeek: 'Friday', status: 'pending', isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
        swapTime: '11:15',
        date: getTodayDateString()
      }
    ]
  };

  const loadUsersFromFirestore = async () => {
    setLoading(true);
    setErrorMsg(null);

    if (!auth.currentUser) {
      // In simulated offline/sandbox mode, load simulations
      setUsers(SIMULATED_USERS);
      setLoading(false);
      return;
    }

    try {
      const usersRef = collection(db, 'users');
      const usersSnap = await getDocs(usersRef);
      const fetchedUsers = usersSnap.docs.map(dSnapshot => dSnapshot.data() as UserProfile);

      // Filter out empty profiles or non-matching records and sort
      const validatedUsers = fetchedUsers.filter(u => u.displayName || u.email);
      
      if (validatedUsers.length === 0) {
        setUsers(SIMULATED_USERS);
      } else {
        setUsers(validatedUsers);
      }
    } catch (err: any) {
      console.warn("Could not list users from Firestore (access limits), falling back to sandbox logs container.", err);
      // Fallback gracefully so admin can always view sandbox user activities instantly
      setUsers(SIMULATED_USERS);
    } finally {
      setLoading(false);
    }
  };

  // Run initial user retrieval
  useEffect(() => {
    loadUsersFromFirestore();
  }, []);

  const handleSelectUser = async (profile: UserProfile) => {
    setSelectedUser(profile);
    setLoadingMonitoring(true);

    if (profile.uid.startsWith('sim_')) {
      // Load simulated data block immediately
      const tasks = SIMULATED_TASKS[profile.uid] || [];
      const swaps = SIMULATED_SWAPS[profile.uid] || [];
      
      setSelectedUserTasks(tasks);
      setSelectedUserSwaps(swaps);
      setSelectedUserReports([]);
      
      const total = tasks.length;
      const completed = tasks.filter(t => t.status === 'completed').length;
      const skipped = tasks.filter(t => t.status === 'skipped').length;
      const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
      setSelectedUserStats({ total, completed, skipped, rate });
      
      setLoadingMonitoring(false);
      return;
    }

    if (!auth.currentUser) {
      setLoadingMonitoring(false);
      return;
    }

    try {
      // Live query active user details from Firestore
      const tasksRef = collection(db, 'users', profile.uid, 'tasks');
      const tasksSnap = await getDocs(tasksRef);
      const userTasksList = tasksSnap.docs.map(doc => doc.data() as Task);
      
      const swapRef = collection(db, 'users', profile.uid, 'swapHistory');
      const swapSnap = await getDocs(swapRef);
      const userSwapsList = swapSnap.docs.map(doc => doc.data() as SwapHistoryItem);

      const reportsRef = collection(db, 'users', profile.uid, 'reports');
      const reportsSnap = await getDocs(reportsRef);
      const userReportsList = reportsSnap.docs.map(doc => doc.data() as DailyReport);

      setSelectedUserTasks(userTasksList);
      setSelectedUserSwaps(userSwapsList);
      setSelectedUserReports(userReportsList);

      const todayTasks = userTasksList.filter(t => t.assignedDate === getTodayDateString());
      const total = todayTasks.length;
      const completed = todayTasks.filter(t => t.status === 'completed').length;
      const skipped = todayTasks.filter(t => t.status === 'skipped').length;
      const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

      setSelectedUserStats({ total, completed, skipped, rate });

    } catch (e) {
      console.error("Error monitoring user directories:", e);
      setErrorMsg("Failed pulling user action histories. Verify Admin privilege level.");
    } finally {
      setLoadingMonitoring(false);
    }
  };

  const filteredUsers = users.filter(u => 
    u.displayName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in" id="admin_workspace_root">
      
      {/* Admin header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-950 border border-indigo-900 rounded-xl text-indigo-400">
            <ShieldAlert className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="text-md font-black tracking-wide uppercase text-slate-100">
              Creator Control Center <span className="text-xs font-mono lowercase border border-indigo-500/20 text-indigo-300 hover:text-indigo-400 font-normal px-2 py-0.5 rounded ml-2 font-sans bg-indigo-950/40">diromaeuropeantowhid@gmail.com</span>
            </h2>
            <p className="text-[11px] text-slate-400 leading-normal mt-0.5">
              Secure admin panel only accessible to the original app creator. Audit users, monitor live execution timelines, and trace displacements.
            </p>
          </div>
        </div>

        <button 
          onClick={loadUsersFromFirestore}
          disabled={loading}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-750 font-bold border border-slate-700 hover:border-slate-650 rounded-lg text-xs flex items-center gap-1.5 transition-all text-slate-100 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Registry
        </button>
      </div>

      {/* Main split dashboard layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* User list pane */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-md">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-slate-300 uppercase tracking-widest flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-405" /> Users Registry ({filteredUsers.length})
            </h3>
            
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search user..."
                className="bg-slate-950 border border-slate-800 text-[10px] pl-7 pr-3 py-1.5 rounded-lg text-slate-250 focus:outline-none focus:ring-1 focus:ring-indigo-550 focus:border-indigo-550 w-36 font-sans transition-all"
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.25" />
            </div>
          </div>

          <div className="border border-slate-805/50 rounded-xl overflow-hidden bg-slate-950/40 max-h-[480px] overflow-y-auto divide-y divide-slate-850">
            {loading ? (
              <div className="text-center py-12 text-slate-500 text-xs flex items-center justify-center gap-2.5">
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-500" /> Scanning database registries...
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs italic">
                No users matched search parameters.
              </div>
            ) : (
              filteredUsers.map((profile) => (
                <div 
                  key={profile.uid}
                  onClick={() => handleSelectUser(profile)}
                  className={`p-3.5 flex items-center justify-between text-left transition-all cursor-pointer group ${
                    selectedUser?.uid === profile.uid 
                      ? 'bg-indigo-650/15 border-l-2 border-indigo-500 text-white' 
                      : 'hover:bg-slate-850/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg overflow-hidden border border-slate-750 shrink-0 relative">
                      <img src={profile.photoURL} alt={profile.displayName} className="w-full h-full object-cover" />
                      {profile.uid.startsWith('sim_') && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-yellow-550 rounded-full border border-slate-950" title="Simulated Sandbox Record" />
                      )}
                    </div>
                    <div className="overflow-hidden">
                      <h4 className="text-xs font-bold leading-none text-slate-100 group-hover:text-indigo-400 transition-colors truncate">
                        {profile.displayName}
                      </h4>
                      <p className="text-[10px] text-slate-500 font-mono mt-1 truncate">
                        {profile.email}
                      </p>
                    </div>
                  </div>

                  <button className="p-1 px-1.5 bg-slate-900 hover:bg-indigo-650 group-hover:text-white border border-slate-800 hover:border-indigo-650 rounded text-[9px] font-bold text-slate-400 transition-all flex items-center gap-1">
                    <Eye className="w-3 h-3" /> Audit
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Selected activity monitor timelines */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5 shadow-md">
          {selectedUser ? (
            <div className="space-y-5">
              
              {/* Selected header info bar */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <img src={selectedUser.photoURL} alt={selectedUser.displayName} className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0" />
                  <div>
                    <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                      Monitoring Profile: <span className="text-indigo-400">{selectedUser.displayName}</span>
                    </h3>
                    <p className="text-[10px] text-slate-500 leading-none">Registered on: {new Date(selectedUser.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-bold px-2.5 py-1 bg-emerald-950 text-emerald-450 border border-emerald-900/60 rounded-full uppercase tracking-widest font-mono">
                    ONLINE
                  </span>
                </div>
              </div>

              {/* Loader */}
              {loadingMonitoring ? (
                <div className="text-center py-20 text-xs text-slate-500 flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-indigo-500" /> Pulling audit history files...
                </div>
              ) : (
                <div className="space-y-6">
                  
                  {/* Today performance widgets stats cards */}
                  <div className="grid grid-cols-4 gap-2">
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-850/80 text-center space-y-1">
                      <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider leading-none">Operation Rate</p>
                      <strong className="text-lg font-black text-indigo-400 font-mono block leading-none">{selectedUserStats.rate}%</strong>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-850/80 text-center space-y-1">
                      <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider leading-none">Registered</p>
                      <strong className="text-lg font-black text-slate-300 font-mono block leading-none">{selectedUserStats.total} Tasks</strong>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-850/80 text-center space-y-1">
                      <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider leading-none">Completed</p>
                      <strong className="text-lg font-black text-emerald-400 font-mono block leading-none">{selectedUserStats.completed}</strong>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-850/80 text-center space-y-1">
                      <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider leading-none">Displaced / Swaps</p>
                      <strong className="text-lg font-black text-indigo-300 font-mono block leading-none">{selectedUserSwaps.length}</strong>
                    </div>
                  </div>

                  {/* Day schedule sub-timeline */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-indigo-400" /> Day Timeline Monitor (Friday Tasks)
                    </h4>

                    {selectedUserTasks.length === 0 ? (
                      <div className="text-center py-8 bg-slate-955 rounded-xl border border-slate-850 text-slate-500 italic text-xs">
                        No tasks registered for today yet in this profile.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                        {selectedUserTasks.map((t, idx) => (
                          <div 
                            key={idx}
                            className="bg-slate-950/80 p-3 border border-slate-850 rounded-xl flex items-center justify-between gap-3 font-sans"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-[10px] font-bold text-indigo-350 font-mono select-none px-2 py-0.5 bg-indigo-950 border border-indigo-900/40 rounded">
                                {t.assignedTime}
                              </span>
                              <div className="overflow-hidden">
                                <h5 className="text-xs font-bold text-slate-200 truncate leading-tight">
                                  {t.title}
                                </h5>
                                {t.description && (
                                  <p className="text-[9px] text-slate-500 truncate leading-none mt-1">
                                    {t.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {t.swappedFromTime && (
                                <span className="text-[9px] px-1.5 py-0.5 bg-indigo-950 border border-indigo-900/60 text-indigo-350 font-bold rounded-md flex items-center gap-1 font-mono">
                                  <ArrowLeftRight className="w-2.5 h-2.5" /> Swapped ({t.swappedFromTime})
                                </span>
                              )}
                              
                              <span className={`text-[9px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-full font-mono ${
                                t.status === 'completed' 
                                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-900/60' 
                                  : t.status === 'skipped'
                                  ? 'bg-rose-950 text-rose-450 border border-rose-900/60'
                                  : t.status === 'swapped'
                                  ? 'bg-indigo-950 text-indigo-350 border border-indigo-900/60'
                                  : 'bg-slate-900 text-slate-400 border border-slate-800'
                              }`}>
                                {t.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Audit Logs displacement entries */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-400 animate-pulse" /> Live Multi-User Swap Entries
                    </h4>

                    {selectedUserSwaps.length === 0 ? (
                      <div className="p-4 bg-slate-950/40 rounded-xl border border-slate-850/80 text-center text-slate-500 italic text-[10px]">
                        No task displacement logged from early completions.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                        {selectedUserSwaps.map((item, idx) => (
                          <div 
                            key={idx}
                            className="p-3 bg-slate-950/50 border border-slate-850 rounded-lg text-[10px] flex items-center justify-between gap-3 text-slate-400 font-sans"
                          >
                            <div className="flex items-center gap-2 truncate">
                              <span className="w-2 h-2 rounded-full bg-indigo-500" />
                              <p className="truncate">
                                Completed <strong className="text-white">"{item.originalTask.title}"</strong> early, causing displacement of <strong className="text-slate-300">"{item.displacedTask.title}"</strong>.
                              </p>
                            </div>
                            <span className="text-[9px] font-mono font-bold text-indigo-400 shrink-0">
                              @{item.swapTime}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              )}

            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center py-24 text-center space-y-3">
              <div className="p-4 bg-slate-950 border border-slate-850 rounded-2xl text-slate-500 max-w-sm">
                <Users className="w-8 h-8 text-indigo-455 mx-auto mb-2 animate-bounce" />
                <p className="text-xs font-bold text-slate-300">No Profile Audited</p>
                <p className="text-[10px] text-slate-500 leading-normal mt-1">
                  Select a user profile or simulated active sandbox vanguard on the registry left to monitor real-time day timelines, statistics, completed rates, and swaps.
                </p>
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
