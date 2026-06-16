/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  createdAt: string;
}

export interface UserSettings {
  darkMode: boolean;
  notificationsEnabled: boolean;
  weekStartDay: 'Sunday' | 'Monday';
}

export type TaskStatus = 'pending' | 'completed' | 'skipped' | 'swapped';

export interface Task {
  taskId: string;
  title: string;
  description?: string;
  assignedTime: string; // HH:MM
  assignedDate: string; // YYYY-MM-DD
  dayOfWeek: string;    // 'Sunday' | 'Monday' | ...
  status: TaskStatus;
  isSubtask: boolean;
  parentTaskId: string | null;
  swappedFromTime: string | null; // Keeps track of original time if swapped
  actualCompletionTime: string | null;
}

export interface SwapHistoryItem {
  swapId: string;
  originalTask: Task;
  displacedTask: Task;
  swapTime: string; // HH:MM
  date: string; // YYYY-MM-DD
}

export interface DailyReportSummary {
  total: number;
  completed: number;
  missed: number;
  swapped: number;
}

export interface DailyReport {
  date: string; // YYYY-MM-DD
  generatedAt: string;
  summary: DailyReportSummary;
  pdfDataUrl?: string; // Stored locally to allow re-download
}

export interface DailyStats {
  date: string; // YYYY-MM-DD
  completionRate: number; // 0 to 100
  totalTasks: number;
  completedTasks: number;
  missedTasks: number;
}

export interface SyncAction {
  id: string; // unique operation timestamp
  type: 'WRITE_TASK' | 'DELETE_TASK' | 'WRITE_WEEKLY_PLAN' | 'WRITE_SWAP' | 'WRITE_REPORT' | 'WRITE_SETTINGS';
  collection: string; // e.g. 'tasks', 'weeklyPlans', 'swapHistory', 'reports', 'settings'
  documentId: string;
  data: any;
}
