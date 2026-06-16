/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useTaskStore } from '../store/useTaskStore';
import { Task } from '../types';
import { getTimeSlots, formatFriendlyDate, getTodayDateString, parseTimeToMinutes } from '../utils/dateHelpers';
import { triggerNotification, playSynthesizedAlarmSound } from './NotificationManager';
import { Plus, Check, Clock, Trash2, ArrowUpDown, ChevronDown, ChevronUp, Bell, Sparkles, Filter, Calendar } from 'lucide-react';

export default function Timeline() {
  const {
    tasks,
    activeDate,
    setActiveDate,
    addTask,
    editTask,
    deleteTask,
    completeTaskWithSwap,
    settings
  } = useTaskStore();

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [completingTask, setCompletingTask] = useState<Task | null>(null);
  const [customCompleteTime, setCustomCompleteTime] = useState('');
  
  // Quick navigation filter for timeline
  const [activeSegment, setActiveSegment] = useState<'All' | 'Morning' | 'Afternoon' | 'Evening' | 'Night'>('All');
  const [taskFilter, setTaskFilter] = useState<'All' | 'Completed' | 'Pending'>('All');
  
  // Expand-collapse state for nested subtasks
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({});

  const timeSlots = getTimeSlots();

  // Filter slots based on selected visual block
  const filteredSlots = timeSlots.filter(slot => {
    const hour = parseInt(slot.split(':')[0], 10);
    if (activeSegment === 'Morning') return hour >= 5 && hour < 12;
    if (activeSegment === 'Afternoon') return hour >= 12 && hour < 17;
    if (activeSegment === 'Evening') return hour >= 17 && hour < 21;
    if (activeSegment === 'Night') return hour >= 21 || hour < 5;
    return true; // 'All'
  });

  const toggleSubtasks = (parentId: string) => {
    setExpandedParents(prev => ({ ...prev, [parentId]: !prev[parentId] }));
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !selectedSlot) return;

    addTask(newTaskTitle.trim(), newTaskDesc.trim(), selectedSlot);
    
    // Add brief play check sound to verify
    playSynthesizedAlarmSound();
    
    // Reset inputs
    setNewTaskTitle('');
    setNewTaskDesc('');
    setSelectedSlot(null);
  };

  const openCompleteModal = (task: Task) => {
    setCompletingTask(task);
    
    // Default actual completion clock to current real HH:MM
    const now = new Date();
    const curTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setCustomCompleteTime(curTime);
  };

  const submitCompletionWithSwap = () => {
    if (!completingTask) return;
    
    completeTaskWithSwap(completingTask.taskId, customCompleteTime);
    setCompletingTask(null);
    
    // Triggers notification confirmation sound
    playSynthesizedAlarmSound();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="timeline_grid_wrapper">
      {/* Date Header and Control Dashboard */}
      <div className="lg:col-span-12 flex flex-col md:flex-row md:items-center md:justify-between bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-lg gap-4" id="timeline_header">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-600 rounded-lg text-white">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white font-sans">{formatFriendlyDate(activeDate)}</h2>
            <p className="text-sm text-slate-400">Total Activities Scheduled: {tasks.length}</p>
          </div>
        </div>

        {/* Date navigators */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveDate(getTodayDateString(-1))}
            className="px-3 py-1.5 text-xs font-semibold bg-slate-850 hover:bg-slate-800 rounded border border-slate-700 text-slate-300 transition-colors cursor-pointer"
          >
            ← Yesterday
          </button>
          <button
            onClick={() => setActiveDate(getTodayDateString())}
            className="px-4 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 rounded text-white transition-colors cursor-pointer"
          >
            Go Today
          </button>
          <button
            onClick={() => setActiveDate(getTodayDateString(1))}
            className="px-3 py-1.5 text-xs font-semibold bg-slate-850 hover:bg-slate-800 rounded border border-slate-700 text-slate-300 transition-colors cursor-pointer"
          >
            Tomorrow →
          </button>
        </div>
      </div>

      {/* Main timeline visual slots */}
      <div className="lg:col-span-8 flex flex-col gap-4 bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg" id="timeline_main_scroller">
        {/* Navigation Blocks Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
            {(['All', 'Morning', 'Afternoon', 'Evening', 'Night'] as const).map(seg => (
              <button
                key={seg}
                onClick={() => setActiveSegment(seg)}
                className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                  activeSegment === seg
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                {seg === 'Morning' && '🌅 '}
                {seg === 'Afternoon' && '☀️ '}
                {seg === 'Evening' && '🌇 '}
                {seg === 'Night' && '🌃 '}
                {seg}
              </button>
            ))}
          </div>

          {/* Completion filter flags */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-sans flex items-center gap-1"><Filter className="w-3.5 h-3.5" /> Filters:</span>
            <select
              value={taskFilter}
              onChange={(e: any) => setTaskFilter(e.target.value)}
              className="px-2.5 py-1 text-xs font-semibold bg-slate-950 border border-slate-800 text-slate-300 rounded focus:outline-none focus:border-indigo-500"
            >
              <option value="All">All Tasks</option>
              <option value="Pending">Pending Only</option>
              <option value="Completed">Completed Only</option>
            </select>
          </div>
        </div>

        {/* Timetable stack */}
        <div className="flex flex-col max-h-[640px] overflow-y-auto pr-2 divide-y divide-slate-850" id="timestep_scoller_feed">
          {filteredSlots.map(slot => {
            // Find active tasks matching this specific HH:MM slots
            const slotTasks = tasks.filter(t => t.assignedTime === slot && !t.isSubtask);
            
            // Filter task completion flags if specified
            const renderTasks = slotTasks.filter(t => {
              if (taskFilter === 'Completed') return t.status === 'completed';
              if (taskFilter === 'Pending') return t.status === 'pending';
              return true;
            });

            return (
              <div key={slot} className="py-3 flex flex-col md:flex-row gap-4 items-start" id={`slot_${slot.replace(':', '_')}`}>
                {/* Visual Hour slot anchor tag */}
                <div className="w-16 flex flex-col items-start pt-1 shrink-0">
                  <span className="text-sm font-mono font-bold text-indigo-400">{slot}</span>
                  <span className="text-[10px] text-slate-500 font-mono">24h slot</span>
                </div>

                {/* Task cells or Addition template */}
                <div className="flex-1 w-full space-y-2">
                  {renderTasks.length > 0 ? (
                    renderTasks.map(task => {
                      // Lookup nested child subtasks assigned
                      const nestedSubtasks = tasks.filter(st => st.isSubtask && st.parentTaskId === task.taskId);
                      const isExpanded = expandedParents[task.taskId] ?? true;

                      return (
                        <div
                          key={task.taskId}
                          className={`group relative p-4 rounded-xl transition-all border ${
                            task.status === 'completed'
                              ? task.swappedFromTime
                                ? 'bg-amber-950/20 border-amber-800/40' // swapped styling
                                : 'bg-slate-850/60 border-indigo-500/30' // completed normal
                              : task.status === 'skipped'
                              ? 'bg-rose-950/20 border-rose-900/30' // skipped
                              : 'bg-slate-950/90 border-slate-800 hover:border-slate-700 hover:bg-slate-900/90 shadow-md' // standard pending
                          }`}
                          id={`task_card_${task.taskId}`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3">
                              {/* Action Checkbox */}
                              <button
                                onClick={() => {
                                  if (task.status === 'pending') {
                                    openCompleteModal(task);
                                  } else {
                                    // Let users toggle reset if desired
                                    editTask(task.taskId, { status: 'pending', actualCompletionTime: null, swappedFromTime: null });
                                  }
                                }}
                                className={`w-5.5 h-5.5 rounded-md flex items-center justify-center border transition-all cursor-pointer mt-0.5 ${
                                  task.status === 'completed'
                                    ? 'bg-emerald-600 border-emerald-500 text-white'
                                    : task.status === 'skipped'
                                    ? 'bg-slate-800 border-slate-750 text-slate-500 hover:border-slate-600'
                                    : 'bg-slate-950 border-slate-700 hover:border-indigo-500 text-transparent hover:text-indigo-400'
                                }`}
                                aria-label="Toggle task completion"
                              >
                                {task.status === 'completed' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                              </button>

                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className={`text-sm font-bold tracking-wide ${
                                    task.status === 'completed' ? 'line-through text-slate-400' : 'text-slate-100'
                                  }`}>
                                    {task.title}
                                  </h4>
                                  
                                  {/* Badges */}
                                  {task.swappedFromTime && (
                                    <span className="px-1.5 py-0.5 text-[9px] font-bold bg-amber-600/20 border border-amber-500/30 text-amber-350 rounded flex items-center gap-1 animate-pulse">
                                      <ArrowUpDown className="w-2.5 h-2.5" /> Swapped from {task.swappedFromTime}
                                    </span>
                                  )}
                                  
                                  {task.status === 'skipped' && (
                                    <span className="px-1.5 py-0.5 text-[9px] font-bold bg-red-600/20 border border-red-500/30 text-red-400 rounded">
                                      Skipped
                                    </span>
                                  )}
                                </div>
                                
                                {task.description && (
                                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{task.description}</p>
                                )}
                              </div>
                            </div>

                            {/* Options/Deletion actions list */}
                            <div className="flex items-center gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
                              {task.status === 'pending' && (
                                <button
                                  onClick={() => editTask(task.taskId, { status: 'skipped' })}
                                  className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                                  title="Skip activity for today"
                                >
                                  <span className="text-[10px] uppercase font-bold tracking-wider px-1">Skip</span>
                                </button>
                              )}
                              
                              <button
                                onClick={() => deleteTask(task.taskId)}
                                className="p-1 text-slate-400 hover:text-rose-500 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                                title="Delete activity from checklist"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Render Subtasks (Displaced items) */}
                          {nestedSubtasks.length > 0 && (
                            <div className="mt-4 pt-3 border-t border-slate-800/80">
                              <div className="flex items-center justify-between mb-2">
                                <button
                                  onClick={() => toggleSubtasks(task.taskId)}
                                  className="flex items-center gap-1 text-[11px] font-bold tracking-wider text-slate-400 hover:text-slate-200 transition-colors bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-md cursor-pointer"
                                >
                                  <span>{nestedSubtasks.length} Displaced {nestedSubtasks.length === 1 ? 'Subtask' : 'Subtasks'}</span>
                                  {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                </button>
                                <span className="text-[10px] text-indigo-400 font-bold flex items-center gap-0.5">
                                  <Sparkles className="w-2.5 h-2.5" /> Smart Swap Nested
                                </span>
                              </div>

                              {isExpanded && (
                                <div className="space-y-2.5 pl-3 border-l border-indigo-500/25 mt-2">
                                  {nestedSubtasks.map(sub => (
                                    <div
                                      key={sub.taskId}
                                      className="p-2 gap-2.5 bg-slate-950/40 rounded-lg border border-slate-900/80 flex items-center justify-between"
                                    >
                                      <div className="flex items-center gap-2">
                                        <button
                                          onClick={() => {
                                            const nextStatus = sub.status === 'completed' ? 'pending' : 'completed';
                                            editTask(sub.taskId, {
                                              status: nextStatus,
                                              actualCompletionTime: nextStatus === 'completed' ? slot : null
                                            });
                                            playSynthesizedAlarmSound();
                                          }}
                                          className={`w-4 h-4 rounded flex items-center justify-center border transition-all cursor-pointer ${
                                            sub.status === 'completed'
                                              ? 'bg-emerald-600 border-emerald-500 text-white'
                                              : 'bg-slate-900 border-slate-800 text-transparent hover:text-indigo-400'
                                          }`}
                                        >
                                          {sub.status === 'completed' && <Check className="w-2.5 h-2.5" />}
                                        </button>
                                        <span className={`text-xs ${
                                          sub.status === 'completed' ? 'line-through text-slate-500' : 'text-slate-200'
                                        }`}>
                                          {sub.title}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <span className="text-[9px] px-1.5 py-0.5 bg-indigo-950/80 border border-indigo-900 text-indigo-300 font-bold rounded-full">
                                          displaced
                                        </span>
                                        <button
                                          onClick={() => deleteTask(sub.taskId)}
                                          className="p-0.5 hover:text-rose-500 text-slate-500 transition-colors cursor-pointer"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    // Empty single slot spacer
                    <button
                      onClick={() => setSelectedSlot(slot)}
                      className="w-full text-left py-2 px-3 border border-dashed border-slate-850 hover:border-indigo-600/50 rounded-lg transition-colors group relative cursor-pointer"
                    >
                      <span className="text-xs text-slate-500 group-hover:text-indigo-400 flex items-center gap-1.5 transition-colors">
                        <Plus className="w-3.5 h-3.5" /> Plan task at {slot}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Task Creation Form and Actions Panel */}
      <div className="lg:col-span-4 flex flex-col gap-6" id="timeline_right_panel">
        {/* Create Task Form */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg">
          <h3 className="text-md font-bold text-white mb-3 flex items-center gap-2">
            <Plus className="w-5 h-5 text-indigo-500" /> Quick Add Task
          </h3>
          
          <form onSubmit={handleCreateTask} className="space-y-4">
            <div>
              <label htmlFor="p_title" className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5">TASK TITLE</label>
              <input
                id="p_title"
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="e.g. Code Review or Gym Run"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div>
              <label htmlFor="p_desc" className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5">DESCRIPTION (OPTIONAL)</label>
              <textarea
                id="p_desc"
                value={newTaskDesc}
                onChange={(e) => setNewTaskDesc(e.target.value)}
                placeholder="Detailed objectives log..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500 min-h-[72px] resize-none"
              />
            </div>

            <div>
              <label htmlFor="p_time" className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5">ASSIGN TIME SLOT</label>
              <select
                id="p_time"
                value={selectedSlot || ''}
                onChange={(e) => setSelectedSlot(e.target.value || null)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 font-mono font-bold text-indigo-400"
                required
              >
                <option value="">Select Time...</option>
                {timeSlots.map(slot => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-4 rounded-lg text-sm transition-all shadow-md transform active:scale-95 cursor-pointer"
            >
              Add to Action Items
            </button>
          </form>
        </div>

        {/* Local Notification Demo and Instructions widget */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg space-y-4">
          <h3 className="text-md font-bold text-white flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-400" /> Operations Center
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            The integrated Web Notification system keeps you precise on active slots.
            Grant browser permissions below for full operational alarms.
          </p>
          <div className="pt-2 flex flex-col gap-2">
            <button
              onClick={() => {
                triggerNotification('Operational Drill', 'Now', 'test_drill');
              }}
              className="px-4 py-2 bg-slate-950 hover:bg-slate-850 hover:text-indigo-400 border border-slate-800 hover:border-indigo-500/30 text-xs font-bold rounded-lg text-slate-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              ⚡ Fire Test Chime Alarm
            </button>
          </div>
        </div>
      </div>

      {/* Advanced Task Swap Timing Modal */}
      {completingTask && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" id="completion_swap_dialog">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl w-full max-w-md shadow-2xl relative">
            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-2">
              <ArrowUpDown className="w-5.5 h-5.5 text-indigo-400" /> Complete Activity
            </h3>
            <p className="text-xs text-slate-405 leading-relaxed mb-4">
              Marking <strong className="text-slate-105">"{completingTask.title}"</strong> as finished. 
              The task was scheduled for {completingTask.assignedTime}. What was the actual completion time?
            </p>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                  Actual Completion Time (HH:MM)
                </label>
                <div className="flex gap-2">
                  <input
                    type="time"
                    value={customCompleteTime}
                    onChange={(e) => setCustomCompleteTime(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500 font-mono font-bold text-indigo-400"
                    required
                  />
                  <button
                    onClick={() => {
                      const now = new Date();
                      setCustomCompleteTime(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
                    }}
                    className="px-3 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:bg-slate-850 text-xs font-bold rounded-lg text-slate-300 transition-all cursor-pointer"
                    title="Reset to current time"
                  >
                    Reset Clock
                  </button>
                </div>
              </div>

              {/* Realtime Swap preview warning */}
              {parseTimeToMinutes(customCompleteTime) < parseTimeToMinutes(completingTask.assignedTime) && (
                <div className="p-3 bg-amber-950/20 border border-amber-900/40 rounded-lg text-xs space-y-1.5 text-amber-300" id="early_swap_badge">
                  <p className="font-bold flex items-center gap-1 animate-pulse">
                    ⚠️ Early Completion Swap Sequence Detected
                  </p>
                  <p className="text-amber-400/90 leading-relaxed font-sans">
                    You completed this activity early at <strong className="font-mono">{customCompleteTime}</strong>. 
                    Any task originally scheduled at <strong className="font-mono">{customCompleteTime}</strong> will automatically contract, swapping into a sub-checkpoint folder.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                onClick={() => setCompletingTask(null)}
                className="px-4 py-2 bg-slate-950 hover:bg-slate-850 border border-slate-800 rounded-lg text-xs font-bold text-slate-300 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={submitCompletionWithSwap}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors shadow-lg cursor-pointer"
              >
                Confirm Completion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
