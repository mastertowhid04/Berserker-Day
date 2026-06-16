/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useTaskStore } from '../store/useTaskStore';
import { getWeekId, getTodayDateString, getTimeSlots } from '../utils/dateHelpers';
import { Calendar, Plus, Trash2, Copy, Sparkles, AlertTriangle, Play, ChevronRight } from 'lucide-react';

export default function WeeklyPlanner() {
  const {
    weeklyPlans,
    addWeeklyTask,
    deleteWeeklyTask,
    copyPreviousWeekPlan,
    createFreshWeek,
    activeDate,
  } = useTaskStore();

  const currentWeekId = getWeekId(activeDate);
  const [selectedWeekId, setSelectedWeekId] = useState(currentWeekId);
  const [activeDay, setActiveDay] = useState<'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'>('Sunday');

  // Input states
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskTime, setTaskTime] = useState('09:00');

  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
  const timeSlots = getTimeSlots();

  const activeWeekPlan = weeklyPlans[selectedWeekId];
  const hasPlan = activeWeekPlan && Object.values(activeWeekPlan.days || {}).some((tasks: any) => tasks.length > 0);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    addWeeklyTask(selectedWeekId, activeDay, taskTitle.trim(), taskDesc.trim(), taskTime);
    setTaskTitle('');
    setTaskDesc('');
  };

  const handleCopyPrev = () => {
    copyPreviousWeekPlan(selectedWeekId);
  };

  const handleCreateNew = () => {
    createFreshWeek(selectedWeekId);
  };

  // Switch to next week toggle helper
  const handleNextWeekToggle = () => {
    // Generate next week ID
    const curWeekNumber = parseInt(selectedWeekId.split('W')[1], 10);
    const year = selectedWeekId.split('-')[0];
    const nextWeekNo = curWeekNumber + 1;
    setSelectedWeekId(`${year}-W${String(nextWeekNo).padStart(2, '0')}`);
  };

  const handlePrevWeekToggle = () => {
    const curWeekNumber = parseInt(selectedWeekId.split('W')[1], 10);
    const year = selectedWeekId.split('-')[0];
    const prevWeekNo = Math.max(1, curWeekNumber - 1);
    setSelectedWeekId(`${year}-W${String(prevWeekNo).padStart(2, '0')}`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="planner_grid_layout">
      {/* Week Selector Control Header */}
      <div className="lg:col-span-12 bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-600 rounded-lg text-white">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Weekly Strategy Planner</h2>
            <p className="text-xs text-slate-400">Establish and distribute checklists across the week timeline</p>
          </div>
        </div>

        {/* Change selected week target */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded border border-slate-805 text-xs text-slate-300">
            <span className="font-mono text-indigo-400 font-bold">Planned Week:</span>
            <span className="font-mono font-bold font-sans">{selectedWeekId}</span>
          </div>
          
          <div className="flex items-center gap-1">
            <button
              onClick={handlePrevWeekToggle}
              className="px-2.5 py-1 text-xs font-semibold bg-slate-850 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded cursor-pointer"
            >
              ◀ Prev Week
            </button>
            <button
              onClick={() => setSelectedWeekId(currentWeekId)}
              className="px-2 py-1 text-xs font-bold bg-slate-950 text-slate-400 rounded cursor-pointer hover:text-slate-200"
            >
              This Week
            </button>
            <button
              onClick={handleNextWeekToggle}
              className="px-2.5 py-1 text-xs font-semibold bg-slate-850 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded cursor-pointer"
            >
              Next Week ▶
            </button>
          </div>
        </div>
      </div>

      {/* Check plan status. If empty, prompt New Week dialog explicitly */}
      {!hasPlan ? (
        <div className="lg:col-span-12 bg-indigo-950/20 border border-indigo-900 p-8 rounded-xl text-center space-y-6 flex flex-col items-center justify-center shadow-lg" id="new_week_prompt">
          <div className="p-4 bg-indigo-600/10 border border-indigo-500/30 text-indigo-400 rounded-full animate-bounce">
            <AlertTriangle className="w-10 h-10" />
          </div>
          <div className="max-w-md space-y-2">
            <h3 className="text-lg font-extrabold text-white">Initialize Schedule Week!</h3>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              A new week is commencing! Would you like to use your previous week's plan to save time, or create a fresh one from scratch?
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3.5">
            <button
              onClick={handleCopyPrev}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg shadow-lg flex items-center gap-2 transform active:scale-95 transition-all cursor-pointer"
            >
              <Copy className="w-4 h-4" /> Option A: Copy Previous Week's Plan
            </button>
            
            <button
              onClick={handleCreateNew}
              className="px-6 py-3 bg-slate-950 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 text-xs font-bold rounded-lg shadow flex items-center gap-2 transform active:scale-95 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-indigo-400" /> Option B: Create Fresh Week Plan
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Main Planner Workspace */}
          <div className="lg:col-span-8 bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg space-y-6" id="planner_day_content">
            {/* Days Tabs Layout */}
            <div className="border-b border-slate-800 pb-4">
              <nav className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950 rounded-lg border border-slate-850">
                {weekdays.map(day => {
                  const dayTasks = activeWeekPlan?.days[day] || [];
                  const isCurTab = activeDay === day;
                  return (
                    <button
                      key={day}
                      onClick={() => setActiveDay(day)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex-1 text-center flex items-center justify-center gap-1.5 ${
                        isCurTab
                          ? 'bg-indigo-600 text-white shadow-sm font-sans'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                      }`}
                    >
                      <span>{day.substring(0, 3)}</span>
                      {dayTasks.length > 0 && (
                        <span className={`text-[9px] px-1.5 rounded-full font-bold ${
                          isCurTab ? 'bg-indigo-850 text-white' : 'bg-slate-800 text-indigo-300'
                        }`}>
                          {dayTasks.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* List of planned tasks for selected day */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white tracking-wide uppercase flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5 text-indigo-505" /> Scheduled for {activeDay}
                </h3>
                <span className="text-[10px] bg-slate-950 text-slate-400 border border-slate-800 px-2 py-0.5 rounded font-bold font-mono">
                  {(activeWeekPlan?.days[activeDay] || []).length} items
                </span>
              </div>

              <div className="divide-y divide-slate-850 max-h-[360px] overflow-y-auto pr-2">
                {(activeWeekPlan?.days[activeDay] || []).length === 0 ? (
                  <div className="text-center py-10 space-y-1.5">
                    <p className="text-xs text-slate-400 font-sans italic">No tasks planned for {activeDay} yet.</p>
                    <p className="text-[10px] text-slate-500 font-sans">Use the quick allocation panel on the right to append tasks.</p>
                  </div>
                ) : (
                  (activeWeekPlan?.days[activeDay] || []).map((task) => (
                    <div key={task.taskId} className="py-3 flex items-center justify-between group">
                      <div className="flex items-start gap-3">
                        <div className="w-12 pt-0.5 shrink-0">
                          <span className="text-xs font-mono font-bold text-indigo-400">{task.assignedTime}</span>
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-205">{task.title}</h4>
                          {task.description && (
                            <p className="text-xs text-slate-450 line-clamp-1">{task.description}</p>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => deleteWeeklyTask(selectedWeekId, activeDay, task.taskId)}
                        className="p-1.5 text-slate-500 hover:text-rose-500 hover:bg-slate-800 rounded transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                        title="Delete from weekly strategy"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Quick Task Allocation Form */}
          <div className="lg:col-span-4 bg-slate-900 border border-slate-805 p-6 rounded-xl shadow-lg space-y-4" id="planner_right_sidebar">
            <h3 className="text-md font-bold text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-indigo-500" /> Plan for {activeDay}
            </h3>

            <form onSubmit={handleAddTask} className="space-y-4">
              <div>
                <label htmlFor="plan_title" className="block text-xs font-bold text-slate-404 uppercase tracking-widest mb-1.5">TASK TITLE</label>
                <input
                  id="plan_title"
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Gym Session or Study Block"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-700 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="plan_desc" className="block text-xs font-bold text-slate-404 uppercase tracking-widest mb-1.5">DESCRIPTION</label>
                <textarea
                  id="plan_desc"
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Goals logger..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-700 focus:outline-none focus:border-indigo-500 min-h-[64px] resize-none"
                />
              </div>

              <div>
                <label htmlFor="plan_time" className="block text-xs font-bold text-slate-404 uppercase tracking-widest mb-1.5">TIME SLOT</label>
                <select
                  id="plan_time"
                  value={taskTime}
                  onChange={(e) => setTaskTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 font-mono font-bold text-indigo-400"
                  required
                >
                  {timeSlots.map(slot => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg tracking-wide uppercase transition-all shadow cursor-pointer transform active:scale-95"
              >
                Append Planned Slot
              </button>
            </form>

            <div className="p-3 bg-indigo-950/20 border border-indigo-900 text-indigo-300 rounded-lg text-xs flex items-start gap-2 leading-relaxed">
              <ChevronRight className="w-4 h-4 shrink-0 text-indigo-500 mt-0.5" />
              <span>
                Adding tasks here logs them into your blueprint strategy for selected slot weeks! These plans automatically seed your live daily workspace each morning.
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
