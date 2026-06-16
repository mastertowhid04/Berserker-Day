/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Task, UserProfile, UserSettings, SwapHistoryItem, DailyReport, DailyStats, SyncAction } from '../types';
import { pureSwapTask } from '../utils/swapEngine';
import { getTodayDateString, getDayOfWeekFromDate, getWeekId } from '../utils/dateHelpers';

// Firebase Imports
import { 
  auth, 
  db, 
  googleProvider, 
  handleFirestoreError, 
  OperationType 
} from '../lib/firebase';
import { 
  signInWithPopup, 
  signOut as firebaseSignOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  writeBatch 
} from 'firebase/firestore';

// Define the full store state interface
interface TaskStoreState {
  user: UserProfile | null;
  tasks: Task[]; // Active day's tasks
  activeDate: string; // YYYY-MM-DD
  weeklyPlans: Record<string, { days: Record<string, Task[]> }>; // weekId -> { days -> { dayOfWeek -> Task[] } }
  swapHistory: SwapHistoryItem[];
  reports: DailyReport[];
  settings: UserSettings;
  isOnline: boolean;
  isManualOfflineMode: boolean;
  pendingSyncQueue: SyncAction[];
  syncStatus: 'synced' | 'pending' | 'syncing' | 'offline';
}

// Initial mockup tasks to seed the app so the user starts with an active, beautiful workspace!
const SEED_TASKS_SUNDAY = [
  { taskId: 'se1', title: 'Plan Weekly Berserker Schedule', description: 'Align target outcomes for the upcoming work cycles.', assignedTime: '09:00', assignedDate: '', dayOfWeek: 'Sunday', status: 'pending' as const, isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
  { taskId: 'se2', title: 'Strength Training: Heavy Deads', description: 'Berserker standard regimen. Maintain form.', assignedTime: '11:30', assignedDate: '', dayOfWeek: 'Sunday', status: 'pending' as const, isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
  { taskId: 'se3', title: 'Review Metric Tracker', description: 'Double check productivity benchmarks.', assignedTime: '14:00', assignedDate: '', dayOfWeek: 'Sunday', status: 'pending' as const, isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
  { taskId: 'se4', title: 'Family Sync & Dinner', description: 'Wind down and align calendars.', assignedTime: '18:00', assignedDate: '', dayOfWeek: 'Sunday', status: 'pending' as const, isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
];

const SEED_TASKS_DEFAULT = [
  { taskId: 'sd1', title: 'Morning Reading & Meditation', description: 'Focus on strategy logs and calming mind blocks.', assignedTime: '08:00', assignedDate: '', dayOfWeek: '', status: 'pending' as const, isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
  { taskId: 'sd2', title: 'Core Work Session: Deep Architecture', description: 'No Slack, no emails - pure focused coding.', assignedTime: '10:00', assignedDate: '', dayOfWeek: '', status: 'pending' as const, isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
  { taskId: 'sd3', title: 'Cross-Team Synchronization', description: 'Provide status logs on current deliverables.', assignedTime: '13:30', assignedDate: '', dayOfWeek: '', status: 'pending' as const, isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
  { taskId: 'sd4', title: 'Post-Lunch Recharge & Walk', description: 'Reset attention cycle. Walk 2.5km outside.', assignedTime: '15:00', assignedDate: '', dayOfWeek: '', status: 'pending' as const, isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
  { taskId: 'sd5', title: 'Code Review & PR Clearouts', description: 'Review and approve pending releases.', assignedTime: '16:30', assignedDate: '', dayOfWeek: '', status: 'pending' as const, isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
  { taskId: 'sd6', title: 'Evening Tactical Review', description: 'Brief retrospective and review tomorrow\'s slots.', assignedTime: '18:00', assignedDate: '', dayOfWeek: '', status: 'pending' as const, isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
  { taskId: 'sd7', title: 'Social Network Connect', description: 'Catch up on team blogs or call colleagues.', assignedTime: '20:30', assignedDate: '', dayOfWeek: '', status: 'pending' as const, isSubtask: false, parentTaskId: null, swappedFromTime: null, actualCompletionTime: null },
];

// Helper to load localStorage with fallback
const getInitialState = (): TaskStoreState => {
  const defaultSettings: UserSettings = {
    darkMode: true,
    notificationsEnabled: true,
    weekStartDay: 'Sunday'
  };

  try {
    const localUser = localStorage.getItem('bds_user');
    const localActiveDate = localStorage.getItem('bds_active_date') || getTodayDateString();
    const localTasks = localStorage.getItem('bds_tasks');
    const localWeeklyPlans = localStorage.getItem('bds_weekly_plans');
    const localSwapHistory = localStorage.getItem('bds_swap_history');
    const localReports = localStorage.getItem('bds_reports');
    const localSettings = localStorage.getItem('bds_settings');

    const parsedUser = localUser ? JSON.parse(localUser) : {
      uid: 'u_default',
      displayName: 'Commander Berserker',
      email: 'diromaeuropeantowhid@gmail.com',
      photoURL: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
      createdAt: new Date().toISOString()
    };

    const parsedSettings = localSettings ? JSON.parse(localSettings) : defaultSettings;
    const parsedWeeklyPlans = localWeeklyPlans ? JSON.parse(localWeeklyPlans) : {};
    
    // Seed an initial weekly plan if none exists so the planner starts beautifully!
    const currentWeekId = getWeekId(localActiveDate);
    if (!parsedWeeklyPlans[currentWeekId]) {
      const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      parsedWeeklyPlans[currentWeekId] = { days: {} };
      weekdays.forEach(day => {
        const seedSource = day === 'Sunday' ? SEED_TASKS_SUNDAY : SEED_TASKS_DEFAULT;
        parsedWeeklyPlans[currentWeekId].days[day] = seedSource.map(t => ({
          ...t,
          dayOfWeek: day,
          taskId: `${day.slice(0,2).toLowerCase()}_${Math.random().toString(36).substr(2, 5)}`
        }));
      });
    }

    const parsedTasks = localTasks ? JSON.parse(localTasks) : [];
    const parsedSwap = localSwapHistory ? JSON.parse(localSwapHistory) : [];
    const parsedReports = localReports ? JSON.parse(localReports) : [];

    const localPending = localStorage.getItem('bds_pending_sync_queue');
    const parsedPending = localPending ? JSON.parse(localPending) : [];
    const localManualOffline = localStorage.getItem('bds_manual_offline') === 'true';
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

    return {
      user: parsedUser,
      tasks: parsedTasks,
      activeDate: localActiveDate,
      weeklyPlans: parsedWeeklyPlans,
      swapHistory: parsedSwap,
      reports: parsedReports,
      settings: parsedSettings,
      isOnline,
      isManualOfflineMode: localManualOffline,
      pendingSyncQueue: parsedPending,
      syncStatus: parsedPending.length > 0 ? (isOnline && !localManualOffline ? 'pending' : 'offline') : 'synced'
    };
  } catch (e) {
    console.error('Error parsing local storage config:', e);
    return {
      user: null,
      tasks: [],
      activeDate: getTodayDateString(),
      weeklyPlans: {},
      swapHistory: [],
      reports: [],
      settings: defaultSettings,
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      isManualOfflineMode: false,
      pendingSyncQueue: [],
      syncStatus: 'synced'
    };
  }
};

// Store state singleton
let globalState: TaskStoreState = getInitialState();
const listeners = new Set<() => void>();

const updateGlobalState = (updates: Partial<TaskStoreState>) => {
  globalState = { ...globalState, ...updates };
  
  // Save to LocalStorage
  try {
    if (updates.user !== undefined) {
      if (updates.user) {
        localStorage.setItem('bds_user', JSON.stringify(updates.user));
      } else {
        localStorage.removeItem('bds_user');
      }
    }
    if (updates.activeDate !== undefined) {
      localStorage.setItem('bds_active_date', updates.activeDate);
    }
    if (updates.tasks !== undefined) {
      localStorage.setItem('bds_tasks', JSON.stringify(updates.tasks));
    }
    if (updates.weeklyPlans !== undefined) {
      localStorage.setItem('bds_weekly_plans', JSON.stringify(updates.weeklyPlans));
    }
    if (updates.swapHistory !== undefined) {
      localStorage.setItem('bds_swap_history', JSON.stringify(updates.swapHistory));
    }
    if (updates.reports !== undefined) {
      localStorage.setItem('bds_reports', JSON.stringify(updates.reports));
    }
    if (updates.settings !== undefined) {
      localStorage.setItem('bds_settings', JSON.stringify(updates.settings));
    }
    if (updates.isManualOfflineMode !== undefined) {
      localStorage.setItem('bds_manual_offline', String(updates.isManualOfflineMode));
    }
    if (updates.pendingSyncQueue !== undefined) {
      localStorage.setItem('bds_pending_sync_queue', JSON.stringify(updates.pendingSyncQueue));
    }
  } catch (error) {
    console.error('Failed storing to localStorage:', error);
  }

  // Trigger reactive listeners
  listeners.forEach(listener => listener());
};

// Firestore unsubscribes tracker
let unsubscribes: (() => void)[] = [];
let globalAllTasks: Task[] | null = null;

const clearSync = () => {
  unsubscribes.forEach(unsub => unsub());
  unsubscribes = [];
  globalAllTasks = null;
};

// Reactive refresh function triggered on changes
const refreshActiveDateTasks = (dateStr: string, allTasks: Task[]) => {
  const activeDayTasks = allTasks.filter(t => t.assignedDate === dateStr);
  
  if (activeDayTasks.length > 0) {
    updateGlobalState({ tasks: activeDayTasks.sort((a,b) => a.assignedTime.localeCompare(b.assignedTime)) });
  } else {
    // Automatically seed from planner if weekly template has tasks
    const weekId = getWeekId(dateStr);
    const dayOfWeek = getDayOfWeekFromDate(dateStr);
    const weeklyPlanForWeek = globalState.weeklyPlans[weekId];
    
    if (weeklyPlanForWeek && weeklyPlanForWeek.days && weeklyPlanForWeek.days[dayOfWeek] && weeklyPlanForWeek.days[dayOfWeek].length > 0) {
      const plannedTasks = weeklyPlanForWeek.days[dayOfWeek];
      const initializedTasks: Task[] = plannedTasks.map(t => ({
        ...t,
        assignedDate: dateStr,
        status: 'pending' as const,
        isSubtask: false,
        parentTaskId: null,
        swappedFromTime: null,
        actualCompletionTime: null
      }));

      if (auth.currentUser) {
        const batch = writeBatch(db);
        initializedTasks.forEach(task => {
          const taskRef = doc(db, 'users', auth.currentUser!.uid, 'tasks', task.taskId);
          batch.set(taskRef, task);
        });
        batch.commit().catch(e => {
          handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser?.uid}/tasks`);
        });
      } else {
        updateGlobalState({ tasks: initializedTasks });
      }
    } else {
      updateGlobalState({ tasks: [] });
    }
  }
};

const syncStateWithFirestore = (userId: string) => {
  clearSync();

  try {
    // 1. Sync settings Document
    const settingsDocRef = doc(db, 'users', userId, 'settings', 'preferences');
    unsubscribes.push(
      onSnapshot(settingsDocRef, (docSnap) => {
        if (docSnap.exists()) {
          updateGlobalState({ settings: docSnap.data() as UserSettings });
        } else {
          setDoc(settingsDocRef, globalState.settings).catch(e => {
            handleFirestoreError(e, OperationType.WRITE, `users/${userId}/settings/preferences`);
          });
        }
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${userId}/settings/preferences`);
      })
    );

    // 2. Sync all Tasks inside subcollection flatly
    const tasksCollRef = collection(db, 'users', userId, 'tasks');
    unsubscribes.push(
      onSnapshot(tasksCollRef, (snapshot) => {
        const allTasks = snapshot.docs.map(docSnap => docSnap.data() as Task);
        globalAllTasks = allTasks;
        refreshActiveDateTasks(globalState.activeDate, allTasks);
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${userId}/tasks`);
      })
    );

    // 3. Sync Weekly Plans
    const weeklyPlansCollRef = collection(db, 'users', userId, 'weeklyPlans');
    unsubscribes.push(
      onSnapshot(weeklyPlansCollRef, (snapshot) => {
        const plans: Record<string, { days: Record<string, Task[]> }> = {};
        snapshot.docs.forEach(docSnap => {
          plans[docSnap.id] = docSnap.data() as any;
        });
        updateGlobalState({ weeklyPlans: plans });
        
        if (globalAllTasks) {
          refreshActiveDateTasks(globalState.activeDate, globalAllTasks);
        }
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${userId}/weeklyPlans`);
      })
    );

    // 4. Sync Swap History audit logs
    const swapCollRef = collection(db, 'users', userId, 'swapHistory');
    unsubscribes.push(
      onSnapshot(swapCollRef, (snapshot) => {
        const swaps = snapshot.docs.map(dDoc => dDoc.data() as SwapHistoryItem)
          .sort((a,b) => b.swapTime.localeCompare(a.swapTime));
        updateGlobalState({ swapHistory: swaps });
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${userId}/swapHistory`);
      })
    );

    // 5. Sync Daily briefs lists
    const reportsCollRef = collection(db, 'users', userId, 'reports');
    unsubscribes.push(
      onSnapshot(reportsCollRef, (snapshot) => {
        const reps = snapshot.docs.map(dDoc => dDoc.data() as DailyReport)
          .sort((a,b) => b.generatedAt.localeCompare(a.generatedAt));
        updateGlobalState({ reports: reps });
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${userId}/reports`);
      })
    );

  } catch (error) {
    console.error('Fatal database synchronization configuration error:', error);
  }
};

// Automate Auth listener instantly upon runtime setup
onAuthStateChanged(auth, async (firebaseUser) => {
  if (firebaseUser) {
    const userProfile: UserProfile = {
      uid: firebaseUser.uid,
      displayName: firebaseUser.displayName || 'Authorized Operator',
      email: firebaseUser.email || '',
      photoURL: firebaseUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
      createdAt: firebaseUser.metadata.creationTime || new Date().toISOString()
    };

    try {
      await setDoc(doc(db, 'users', firebaseUser.uid), userProfile, { merge: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${firebaseUser.uid}`);
    }

    updateGlobalState({ user: userProfile });
    syncStateWithFirestore(firebaseUser.uid);
  } else {
    clearSync();
    const localUser = localStorage.getItem('bds_user');
    const parsedUser = localUser ? JSON.parse(localUser) : null;
    updateGlobalState({ user: parsedUser });
  }
});

// Support for browser online & offline event handlers
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    updateGlobalState({ isOnline: true });
    // Trigger automatic synchronization when connection is re-established!
    triggerCloudSync();
  });
  window.addEventListener('offline', () => {
    updateGlobalState({ isOnline: false, syncStatus: 'offline' });
  });
}

// Function to run cloud synchronization
export const triggerCloudSync = async () => {
  if (!auth.currentUser || !navigator.onLine || globalState.isManualOfflineMode) {
    updateGlobalState({ 
      syncStatus: (navigator.onLine && !globalState.isManualOfflineMode) ? 'pending' : 'offline' 
    });
    return;
  }
  
  const queue = [...globalState.pendingSyncQueue];
  if (queue.length === 0) {
    updateGlobalState({ syncStatus: 'synced' });
    return;
  }
  
  updateGlobalState({ syncStatus: 'syncing' });
  const uid = auth.currentUser.uid;
  
  try {
    const batch = writeBatch(db);
    for (const action of queue) {
      if (action.type === 'WRITE_TASK') {
        const docRef = doc(db, 'users', uid, 'tasks', action.documentId);
        batch.set(docRef, action.data);
      } else if (action.type === 'DELETE_TASK') {
        const docRef = doc(db, 'users', uid, 'tasks', action.documentId);
        batch.delete(docRef);
      } else if (action.type === 'WRITE_WEEKLY_PLAN') {
        const docRef = doc(db, 'users', uid, 'weeklyPlans', action.documentId);
        batch.set(docRef, action.data);
      } else if (action.type === 'WRITE_SWAP') {
        const docRef = doc(db, 'users', uid, 'swapHistory', action.documentId);
        batch.set(docRef, action.data);
      } else if (action.type === 'WRITE_REPORT') {
        const docRef = doc(db, 'users', uid, 'reports', action.documentId);
        batch.set(docRef, action.data);
      } else if (action.type === 'WRITE_SETTINGS') {
        const docRef = doc(db, 'users', uid, 'settings', action.documentId);
        batch.set(docRef, action.data);
      }
    }
    
    await batch.commit();
    updateGlobalState({ 
      pendingSyncQueue: [], 
      syncStatus: 'synced' 
    });
    console.log("Successfully synchronized offline cached records to cloud!");
  } catch (err) {
    console.error("Cloud synchronization failure:", err);
    updateGlobalState({ syncStatus: 'pending' });
  }
};


/**
 * Custom State Hook
 */
export function useTaskStore() {
  const [state, setState] = useState<TaskStoreState>(globalState);

  useEffect(() => {
    const handleUpdate = () => {
      setState(globalState);
    };
    listeners.add(handleUpdate);
    return () => {
      listeners.delete(handleUpdate);
    };
  }, []);

  // Core Actions
  const signInSimulated = (displayName: string, email: string, avatarUrl?: string) => {
    const mockUser: UserProfile = {
      uid: `u_${Date.now()}`,
      displayName: displayName || 'Vanguard Commander',
      email: email || 'diromaeuropeantowhid@gmail.com',
      photoURL: avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
      createdAt: new Date().toISOString()
    };
    updateGlobalState({ user: mockUser });
  };

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      console.error('Google Sign-In failed:', e);
      throw e;
    }
  };

  const signOutSimulated = async () => {
    if (auth.currentUser) {
      try {
        await firebaseSignOut(auth);
      } catch (e) {
         console.error('Firebase Sign-Out failure:', e);
      }
    }
    updateGlobalState({ user: null });
    localStorage.removeItem('bds_user');
  };

  const setActiveDate = (dateStr: string) => {
    updateGlobalState({ activeDate: dateStr });
    
    if (auth.currentUser && globalAllTasks) {
      refreshActiveDateTasks(dateStr, globalAllTasks);
    } else {
      loadTasksForDate(dateStr);
    }
  };

  /**
   * Load or initialize daily tasks (Local fallback cache mode)
   */
  const loadTasksForDate = (dateStr: string) => {
    const historicalKey = `bds_history_${dateStr}`;
    const cachedData = localStorage.getItem(historicalKey);
    
    if (cachedData) {
      try {
        const parsedTasks = JSON.parse(cachedData) as Task[];
        updateGlobalState({ tasks: parsedTasks });
        return;
      } catch (e) {
        console.error('Error reading index record:', e);
      }
    }

    const weekId = getWeekId(dateStr);
    const dayOfWeek = getDayOfWeekFromDate(dateStr);
    
    const weeklyPlanForWeek = globalState.weeklyPlans[weekId];
    if (weeklyPlanForWeek && weeklyPlanForWeek.days && weeklyPlanForWeek.days[dayOfWeek]) {
      const plannedTasks = weeklyPlanForWeek.days[dayOfWeek];
      
      const initializedTasks: Task[] = plannedTasks.map(t => ({
        ...t,
        assignedDate: dateStr,
        status: 'pending' as const,
        isSubtask: false,
        parentTaskId: null,
        swappedFromTime: null,
        actualCompletionTime: null
      }));

      updateGlobalState({ tasks: initializedTasks });
      localStorage.setItem(historicalKey, JSON.stringify(initializedTasks));
    } else {
      const initializedTasks: Task[] = [];
      updateGlobalState({ tasks: initializedTasks });
      localStorage.setItem(historicalKey, JSON.stringify(initializedTasks));
    }
  };

  /**
   * Add a task to today's active schedule
   */
  const addTask = async (title: string, description: string, assignedTime: string) => {
    const dayOfWeek = getDayOfWeekFromDate(globalState.activeDate);
    const taskId = `tsk_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    
    const newTask: Task = {
      taskId,
      title,
      description,
      assignedTime,
      assignedDate: globalState.activeDate,
      dayOfWeek,
      status: 'pending',
      isSubtask: false,
      parentTaskId: null,
      swappedFromTime: null,
      actualCompletionTime: null
    };

    const isCloudWritable = auth.currentUser && navigator.onLine && !globalState.isManualOfflineMode;

    if (isCloudWritable) {
      try {
        await setDoc(doc(db, 'users', auth.currentUser!.uid, 'tasks', taskId), newTask);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser!.uid}/tasks/${taskId}`);
      }
    } else {
      const newTasks = [...globalState.tasks, newTask].sort((a, b) => a.assignedTime.localeCompare(b.assignedTime));
      updateGlobalState({ tasks: newTasks });
      localStorage.setItem(`bds_history_${globalState.activeDate}`, JSON.stringify(newTasks));

      if (auth.currentUser) {
        const syncAction: SyncAction = {
          id: `sa_${Date.now()}`,
          type: 'WRITE_TASK',
          collection: 'tasks',
          documentId: taskId,
          data: newTask
        };
        updateGlobalState({
          pendingSyncQueue: [...globalState.pendingSyncQueue, syncAction],
          syncStatus: 'pending'
        });
      }
    }
  };

  /**
   * Update/edit a task on active schedule
   */
  const editTask = async (taskId: string, updates: Partial<Task>) => {
    const existingTask = globalState.tasks.find(t => t.taskId === taskId);
    if (!existingTask) return;
    const mergedTask = { ...existingTask, ...updates };

    const isCloudWritable = auth.currentUser && navigator.onLine && !globalState.isManualOfflineMode;

    if (isCloudWritable) {
      try {
        const taskDocRef = doc(db, 'users', auth.currentUser!.uid, 'tasks', taskId);
        await setDoc(taskDocRef, mergedTask);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser!.uid}/tasks/${taskId}`);
      }
    } else {
      const newTasks = globalState.tasks.map(t => t.taskId === taskId ? mergedTask : t)
        .sort((a, b) => a.assignedTime.localeCompare(b.assignedTime));

      updateGlobalState({ tasks: newTasks });
      localStorage.setItem(`bds_history_${globalState.activeDate}`, JSON.stringify(newTasks));

      if (auth.currentUser) {
        const syncAction: SyncAction = {
          id: `sa_${Date.now()}`,
          type: 'WRITE_TASK',
          collection: 'tasks',
          documentId: taskId,
          data: mergedTask
        };
        updateGlobalState({
          pendingSyncQueue: [...globalState.pendingSyncQueue, syncAction],
          syncStatus: 'pending'
        });
      }
    }
  };

  /**
   * Delete a task from today
   */
  const deleteTask = async (taskId: string) => {
    const isCloudWritable = auth.currentUser && navigator.onLine && !globalState.isManualOfflineMode;

    if (isCloudWritable) {
      try {
        await deleteDoc(doc(db, 'users', auth.currentUser!.uid, 'tasks', taskId));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `users/${auth.currentUser!.uid}/tasks/${taskId}`);
      }
    } else {
      const newTasks = globalState.tasks.filter(t => t.taskId !== taskId);
      updateGlobalState({ tasks: newTasks });
      localStorage.setItem(`bds_history_${globalState.activeDate}`, JSON.stringify(newTasks));

      if (auth.currentUser) {
        const syncAction: SyncAction = {
          id: `sa_${Date.now()}`,
          type: 'DELETE_TASK',
          collection: 'tasks',
          documentId: taskId,
          data: null
        };
        updateGlobalState({
          pendingSyncQueue: [...globalState.pendingSyncQueue, syncAction],
          syncStatus: 'pending'
        });
      }
    }
  };

  /**
   * Complete task + compute swap logic if completed early!
   */
  const completeTaskWithSwap = async (taskId: string, actualTime: string) => {
    const { updatedTasks, swapsCreated } = pureSwapTask(
      globalState.tasks,
      taskId,
      actualTime,
      globalState.activeDate
    );

    const isCloudWritable = auth.currentUser && navigator.onLine && !globalState.isManualOfflineMode;

    if (isCloudWritable) {
      try {
        const batch = writeBatch(db);
        updatedTasks.forEach(task => {
          const taskRef = doc(db, 'users', auth.currentUser!.uid, 'tasks', task.taskId);
          batch.set(taskRef, task);
        });
        swapsCreated.forEach(swap => {
          const swapRef = doc(db, 'users', auth.currentUser!.uid, 'swapHistory', swap.swapId);
          batch.set(swapRef, swap);
        });
        await batch.commit();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser!.uid}/batch_swap`);
      }
    } else {
      updateGlobalState({
        tasks: updatedTasks,
        swapHistory: [...swapsCreated, ...globalState.swapHistory]
      });
      localStorage.setItem(`bds_history_${globalState.activeDate}`, JSON.stringify(updatedTasks));

      if (auth.currentUser) {
        const actions: SyncAction[] = [];
        updatedTasks.forEach(task => {
          actions.push({
            id: `sa_${Date.now()}_t_${task.taskId}`,
            type: 'WRITE_TASK',
            collection: 'tasks',
            documentId: task.taskId,
            data: task
          });
        });
        swapsCreated.forEach(swap => {
          actions.push({
            id: `sa_${Date.now()}_s_${swap.swapId}`,
            type: 'WRITE_SWAP',
            collection: 'swapHistory',
            documentId: swap.swapId,
            data: swap
          });
        });
        updateGlobalState({
          pendingSyncQueue: [...globalState.pendingSyncQueue, ...actions],
          syncStatus: 'pending'
        });
      }
    }
  };

  /**
   * Weekly Plan management
   */
  const addWeeklyTask = async (weekId: string, dayOfWeek: string, title: string, description: string, assignedTime: string) => {
    const plansCloned = { ...globalState.weeklyPlans };
    
    if (!plansCloned[weekId]) {
      plansCloned[weekId] = { days: {} };
    }
    if (!plansCloned[weekId].days[dayOfWeek]) {
      plansCloned[weekId].days[dayOfWeek] = [];
    }

    const newTaskForPlan: Task = {
      taskId: `plan_${Date.now()}`,
      title,
      description,
      assignedTime,
      assignedDate: '',
      dayOfWeek,
      status: 'pending',
      isSubtask: false,
      parentTaskId: null,
      swappedFromTime: null,
      actualCompletionTime: null
    };

    plansCloned[weekId].days[dayOfWeek] = [
      ...plansCloned[weekId].days[dayOfWeek], 
      newTaskForPlan
    ].sort((a, b) => a.assignedTime.localeCompare(b.assignedTime));

    const isCloudWritable = auth.currentUser && navigator.onLine && !globalState.isManualOfflineMode;

    if (isCloudWritable) {
      try {
        await setDoc(doc(db, 'users', auth.currentUser!.uid, 'weeklyPlans', weekId), plansCloned[weekId]);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser!.uid}/weeklyPlans/${weekId}`);
      }
    } else {
      updateGlobalState({ weeklyPlans: plansCloned });
      
      const activeWeekId = getWeekId(globalState.activeDate);
      const activeDayOfWeek = getDayOfWeekFromDate(globalState.activeDate);
      if (activeWeekId === weekId && activeDayOfWeek === dayOfWeek) {
        loadTasksForDate(globalState.activeDate);
      }

      if (auth.currentUser) {
        const syncAction: SyncAction = {
          id: `sa_${Date.now()}`,
          type: 'WRITE_WEEKLY_PLAN',
          collection: 'weeklyPlans',
          documentId: weekId,
          data: plansCloned[weekId]
        };
        updateGlobalState({
          pendingSyncQueue: [...globalState.pendingSyncQueue, syncAction],
          syncStatus: 'pending'
        });
      }
    }
  };

  const deleteWeeklyTask = async (weekId: string, dayOfWeek: string, taskId: string) => {
    const plansCloned = { ...globalState.weeklyPlans };
    if (plansCloned[weekId] && plansCloned[weekId].days[dayOfWeek]) {
      plansCloned[weekId].days[dayOfWeek] = plansCloned[weekId].days[dayOfWeek].filter(t => t.taskId !== taskId);
      
      const isCloudWritable = auth.currentUser && navigator.onLine && !globalState.isManualOfflineMode;

      if (isCloudWritable) {
        try {
          await setDoc(doc(db, 'users', auth.currentUser!.uid, 'weeklyPlans', weekId), plansCloned[weekId]);
        } catch (e) {
          handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser!.uid}/weeklyPlans/${weekId}`);
        }
      } else {
        updateGlobalState({ weeklyPlans: plansCloned });
        
        const activeWeekId = getWeekId(globalState.activeDate);
        const activeDayOfWeek = getDayOfWeekFromDate(globalState.activeDate);
        if (activeWeekId === weekId && activeDayOfWeek === dayOfWeek) {
          loadTasksForDate(globalState.activeDate);
        }

        if (auth.currentUser) {
          const syncAction: SyncAction = {
            id: `sa_${Date.now()}`,
            type: 'WRITE_WEEKLY_PLAN',
            collection: 'weeklyPlans',
            documentId: weekId,
            data: plansCloned[weekId]
          };
          updateGlobalState({
            pendingSyncQueue: [...globalState.pendingSyncQueue, syncAction],
            syncStatus: 'pending'
          });
        }
      }
    }
  };

  /**
   * Copy Previous Week Plan (preserving times and titles, resetting statuses to pending)
   */
  const copyPreviousWeekPlan = async (targetWeekId: string) => {
    const curWeekNumber = parseInt(targetWeekId.split('W')[1], 10);
    const year = targetWeekId.split('-')[0];
    const prevWeekId = `${year}-W${String(curWeekNumber - 1).padStart(2, '0')}`;
    
    const sourcePlan = globalState.weeklyPlans[prevWeekId] || Object.values(globalState.weeklyPlans)[0];
    
    if (!sourcePlan) return false;

    const plansCloned = { ...globalState.weeklyPlans };
    plansCloned[targetWeekId] = { days: {} };

    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    weekdays.forEach(day => {
      const dayTasks = (sourcePlan.days && sourcePlan.days[day]) || [];
      plansCloned[targetWeekId].days[day] = dayTasks.map(t => ({
        ...t,
        taskId: `plan_copied_${Math.random().toString(36).substr(2, 5)}`,
        status: 'pending',
        isSubtask: false,
        parentTaskId: null,
        swappedFromTime: null,
        actualCompletionTime: null
      }));
    });

    const isCloudWritable = auth.currentUser && navigator.onLine && !globalState.isManualOfflineMode;

    if (isCloudWritable) {
      try {
        await setDoc(doc(db, 'users', auth.currentUser!.uid, 'weeklyPlans', targetWeekId), plansCloned[targetWeekId]);
        return true;
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser!.uid}/weeklyPlans/${targetWeekId}`);
        return false;
      }
    } else {
      updateGlobalState({ weeklyPlans: plansCloned });
      loadTasksForDate(globalState.activeDate);

      if (auth.currentUser) {
        const syncAction: SyncAction = {
          id: `sa_${Date.now()}`,
          type: 'WRITE_WEEKLY_PLAN',
          collection: 'weeklyPlans',
          documentId: targetWeekId,
          data: plansCloned[targetWeekId]
        };
        updateGlobalState({
          pendingSyncQueue: [...globalState.pendingSyncQueue, syncAction],
          syncStatus: 'pending'
        });
      }
      return true;
    }
  };

  /**
   * Create empty fresh week planner
   */
  const createFreshWeek = async (targetWeekId: string) => {
    const plansCloned = { ...globalState.weeklyPlans };
    plansCloned[targetWeekId] = { days: {} };
    
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    weekdays.forEach(day => {
      plansCloned[targetWeekId].days[day] = [];
    });

    const isCloudWritable = auth.currentUser && navigator.onLine && !globalState.isManualOfflineMode;
    
    if (isCloudWritable) {
      try {
        await setDoc(doc(db, 'users', auth.currentUser!.uid, 'weeklyPlans', targetWeekId), plansCloned[targetWeekId]);
      } catch (e) {
         handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser!.uid}/weeklyPlans/${targetWeekId}`);
      }
    } else {
      updateGlobalState({ weeklyPlans: plansCloned });
      loadTasksForDate(globalState.activeDate);

      if (auth.currentUser) {
        const syncAction: SyncAction = {
          id: `sa_${Date.now()}`,
          type: 'WRITE_WEEKLY_PLAN',
          collection: 'weeklyPlans',
          documentId: targetWeekId,
          data: plansCloned[targetWeekId]
        };
        updateGlobalState({
          pendingSyncQueue: [...globalState.pendingSyncQueue, syncAction],
          syncStatus: 'pending'
        });
      }
    }
  };

  /**
   * Generate daily stat percentages dynamically
   */
  const getDailyStatsForDate = (dateStr: string): DailyStats => {
    let items: Task[] = [];
    
    if (auth.currentUser && globalAllTasks) {
      items = globalAllTasks.filter(t => t.assignedDate === dateStr);
    } else {
      const historicalKey = `bds_history_${dateStr}`;
      const cachedData = localStorage.getItem(historicalKey);
      if (cachedData) {
        try {
          items = JSON.parse(cachedData);
        } catch (e) {}
      }
    }

    const total = items.length;
    if (total === 0) {
      return { date: dateStr, completionRate: 0, totalTasks: 0, completedTasks: 0, missedTasks: 0 };
    }

    const completed = items.filter(t => t.status === 'completed').length;
    const missed = items.filter(t => t.status === 'skipped').length;
    const completionRate = Math.round((completed / total) * 100);

    return {
      date: dateStr,
      completionRate,
      totalTasks: total,
      completedTasks: completed,
      missedTasks: missed
    };
  };

  /**
   * Add generated PDF report to profile record list
   */
  const addPDFReportEntry = async (dateStr: string, summary: any) => {
    const reportId = `rep_${Date.now()}`;
    const newReport: DailyReport = {
      date: dateStr,
      generatedAt: new Date().toISOString(),
      summary
    };

    const isCloudWritable = auth.currentUser && navigator.onLine && !globalState.isManualOfflineMode;

    if (isCloudWritable) {
      try {
        await setDoc(doc(db, 'users', auth.currentUser.uid, 'reports', reportId), newReport);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser.uid}/reports/${reportId}`);
      }
    } else {
      updateGlobalState({ reports: [newReport, ...globalState.reports] });

      if (auth.currentUser) {
        const syncAction: SyncAction = {
          id: `sa_${Date.now()}`,
          type: 'WRITE_REPORT',
          collection: 'reports',
          documentId: reportId,
          data: newReport
        };
        updateGlobalState({
          pendingSyncQueue: [...globalState.pendingSyncQueue, syncAction],
          syncStatus: 'pending'
        });
      }
    }
  };

  /**
   * Toggle Settings Preferences
   */
  const updateSettings = async (updates: Partial<UserSettings>) => {
    const updated = { ...globalState.settings, ...updates };
    
    const isCloudWritable = auth.currentUser && navigator.onLine && !globalState.isManualOfflineMode;

    if (isCloudWritable) {
      try {
        await setDoc(doc(db, 'users', auth.currentUser.uid, 'settings', 'preferences'), updated);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser.uid}/settings/preferences`);
      }
    } else {
      updateGlobalState({ settings: updated });

      if (auth.currentUser) {
        const syncAction: SyncAction = {
          id: `sa_${Date.now()}`,
          type: 'WRITE_SETTINGS',
          collection: 'settings',
          documentId: 'preferences',
          data: updated
        };
        updateGlobalState({
          pendingSyncQueue: [...globalState.pendingSyncQueue, syncAction],
          syncStatus: 'pending'
        });
      }
    }
  };

  const setManualOfflineMode = (offline: boolean) => {
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    updateGlobalState({ 
      isManualOfflineMode: offline,
      syncStatus: globalState.pendingSyncQueue.length > 0 ? (isOnline && !offline ? 'pending' : 'offline') : 'synced'
    });
    if (!offline && isOnline) {
      triggerCloudSync();
    }
  };

  return {
    ...state,
    signInSimulated,
    signInWithGoogle,
    signOutSimulated,
    setActiveDate,
    addTask,
    editTask,
    deleteTask,
    completeTaskWithSwap,
    addWeeklyTask,
    deleteWeeklyTask,
    copyPreviousWeekPlan,
    createFreshWeek,
    getDailyStatsForDate,
    addPDFReportEntry,
    updateSettings,
    setManualOfflineMode,
    triggerCloudSync
  };
}
