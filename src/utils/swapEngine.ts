/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Task, SwapHistoryItem } from '../types';

/**
 * pureSwapTask: Executes the swap algorithm purely.
 * 
 * If a task is completed at an 'actualTime' that is different (and earlier)
 * than its 'assignedTime', find any other tasks at that 'actualTime'.
 * Displace those tasks to become subtasks of the completed task.
 * The completed task's assignedTime becomes that actualTime.
 */
export function pureSwapTask(
  tasks: Task[],
  targetTaskId: string,
  actualTime: string, // HH:MM
  dateStr: string // YYYY-MM-DD
): {
  updatedTasks: Task[];
  swapsCreated: SwapHistoryItem[];
} {
  // Find the target task
  const targetTask = tasks.find(t => t.taskId === targetTaskId);
  if (!targetTask) {
    return { updatedTasks: [...tasks], swapsCreated: [] };
  }

  const originalAssignedTime = targetTask.assignedTime;
  
  // If no change or completed at/after scheduled time, just mark completed in-place (no swap)
  // Let's assume we do swap on mismatch if completion time is different and has tasks scheduled there.
  // The system specifically states: "When the user marks a task as done before its assigned time, the app detects the time mismatch."
  const isEarly = parseTimeInMinutes(actualTime) < parseTimeInMinutes(originalAssignedTime);
  
  // Find other tasks (not already subtasks, and not this target task) at the completion time slot
  const displacedTasks = tasks.filter(
    t => 
      t.taskId !== targetTaskId && 
      !t.isSubtask && 
      t.assignedTime === actualTime
  );

  if (!isEarly || displacedTasks.length === 0) {
    // Standard completion without swap!
    const updated = tasks.map(t => {
      if (t.taskId === targetTaskId) {
        return {
          ...t,
          status: 'completed' as const,
          actualCompletionTime: actualTime,
        };
      }
      return t;
    });
    return { updatedTasks: updated, swapsCreated: [] };
  }

  // We have a swap!
  const swapsCreated: SwapHistoryItem[] = [];
  
  // Update task list:
  // 1. Target task takes the completion time slot (assignedTime becomes actualTime, status = 'completed'), and sets swappedFromTime = originalAssignedTime.
  // 2. Displaced tasks become subtasks of the target task (parentTaskId = targetTaskId, isSubtask = true, status = 'pending', assignedTime stays actualTime so they visually nest underneath).
  const updatedTasks = tasks.map(t => {
    if (t.taskId === targetTaskId) {
      return {
        ...t,
        assignedTime: actualTime,
        status: 'completed' as const,
        actualCompletionTime: actualTime,
        swappedFromTime: originalAssignedTime,
      };
    }
    
    // Check if this task is displaced by the early target task
    const isDisplaced = displacedTasks.some(dt => dt.taskId === t.taskId);
    if (isDisplaced) {
      const dbTask = { ...t };
      
      // Create swap log
      swapsCreated.push({
        swapId: `swap_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        originalTask: { ...targetTask },
        displacedTask: { ...dbTask },
        swapTime: actualTime,
        date: dateStr,
      });

      return {
        ...t,
        isSubtask: true,
        parentTaskId: targetTaskId,
        status: 'pending' as const, // Must be pending as per spec
      };
    }
    
    return t;
  });

  return { updatedTasks, swapsCreated };
}

function parseTimeInMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}
