/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { useTaskStore } from '../store/useTaskStore';
import { formatFriendlyDate, getWeekDates, getTodayDateString, getDayOfWeekFromDate } from '../utils/dateHelpers';
import { Briefcase, ArrowUpDown, CheckCircle, Clock, AlertCircle, ChevronLeft, ChevronRight, LayoutGrid, CalendarRange, Columns4 } from 'lucide-react';

interface BoardsProps {
  onJumpToTimeline: () => void;
}

export default function Boards({ onJumpToTimeline }: BoardsProps) {
  const {
    tasks,
    activeDate,
    setActiveDate,
    getDailyStatsForDate,
  } = useTaskStore();

  const [activeBoard, setActiveBoard] = useState<'Daily' | 'Weekly' | 'Monthly'>('Daily');

  // Month navigation state
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date());

  const weekDates = getWeekDates(getTodayDateString());

  // Handle jump
  const handleJumpToDay = (dateStr: string) => {
    setActiveDate(dateStr);
    onJumpToTimeline();
  };

  /**
   * Helper to construct days for standard 5x7 or 6x7 Month Grid
   */
  const getDaysInMonthGrid = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth(); // 0-indexed

    const firstDayIndex = new Date(year, month, 1).getDay(); // Sunday=0, Monday=1, ...
    const numDays = new Date(year, month + 1, 0).getDate();

    // Fill offset from prev month
    const totalDays: { dateStr: string; dayNum: number; isMainMonth: boolean }[] = [];
    
    // Find previous month days to pad
    const prevMonthNumDays = new Date(year, month, 0).getDate();
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const prevDay = prevMonthNumDays - i;
      const prevMonth = month === 0 ? 11 : month - 1;
      const prevYear = month === 0 ? year - 1 : year;
      const dateStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(prevDay).padStart(2, '0')}`;
      totalDays.push({ dateStr, dayNum: prevDay, isMainMonth: false });
    }

    // Main calendar days
    for (let d = 1; d <= numDays; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      totalDays.push({ dateStr, dayNum: d, isMainMonth: true });
    }

    // Next month pad to complete multiplier of 7 (up to 42 cells max)
    const paddingNeeded = 42 - totalDays.length;
    for (let n = 1; n <= paddingNeeded; n++) {
      const nextMonth = month === 11 ? 0 : month + 1;
      const nextYear = month === 11 ? year + 1 : year;
      const dateStr = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
      totalDays.push({ dateStr, dayNum: n, isMainMonth: false });
    }

    return totalDays;
  };

  const monthDays = getDaysInMonthGrid(currentMonthDate);

  const prevMonth = () => {
    setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() + 1, 1));
  };

  return (
    <div className="space-y-6" id="boards_matrix_container">
      {/* Board Selector Tabs Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-lg gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 py-2 bg-indigo-600 rounded-lg text-white">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-md font-bold text-white">Execution Board Matrices</h2>
            <p className="text-xs text-slate-400">Assess productivity distribution across multi-day vistas</p>
          </div>
        </div>

        {/* Board visual selectors */}
        <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-850">
          <button
            onClick={() => setActiveBoard('Daily')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeBoard === 'Daily' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Columns4 className="w-3.5 h-3.5" /> Daily Board
          </button>
          <button
            onClick={() => setActiveBoard('Weekly')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeBoard === 'Weekly' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <CalendarRange className="w-3.5 h-3.5" /> Weekly Board
          </button>
          <button
            onClick={() => setActiveBoard('Monthly')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeBoard === 'Monthly' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <CalendarRange className="w-3.5 h-3.5" /> Monthly Calendar
          </button>
        </div>
      </div>

      {/* RENDER ACTIVE BOARD VIEW */}

      {/* 1. DAILY BOARD GRID */}
      {activeBoard === 'Daily' && (
        <div className="space-y-4" id="daily_board_visualizer">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
            <h3 className="text-xs font-extrabold tracking-widest text-slate-400 uppercase">
              TODAY'S KANBAN CLUSTERS • {formatFriendlyDate(activeDate)}
            </h3>
            <span className="text-[10px] text-indigo-400 font-bold">Total Operations: {tasks.length}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* COLUMN 1: PENDING */}
            <div className="bg-slate-900 border border-slate-805 rounded-xl p-4 flex flex-col min-h-[360px] space-y-4 shadow-md">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-400 flex shrink-0" />
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">Pending</span>
                </div>
                <span className="text-[10px] bg-slate-950 font-bold px-1.5 py-0.5 rounded text-slate-400">
                  {tasks.filter(t => t.status === 'pending').length}
                </span>
              </div>
              <div className="space-y-3 overflow-y-auto max-h-[320px] pr-1">
                {tasks.filter(t => t.status === 'pending').length === 0 ? (
                  <p className="text-center text-[11px] text-slate-500 italic py-10">No pending tasks for today.</p>
                ) : (
                  tasks.filter(t => t.status === 'pending').map(t => (
                    <div
                      key={t.taskId}
                      onClick={onJumpToTimeline}
                      className="p-3 bg-slate-955 border border-slate-800 rounded-lg hover:border-slate-700 hover:bg-slate-850 cursor-pointer transition-all space-y-2 group shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono text-indigo-400 font-bold">{t.assignedTime}</span>
                        {t.isSubtask && <span className="text-[8px] bg-indigo-950 text-indigo-400 px-1 rounded-full border border-indigo-900 font-bold">subtask</span>}
                      </div>
                      <h4 className="text-xs font-bold text-slate-200 group-hover:text-indigo-400 transition-colors truncate">{t.title}</h4>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* COLUMN 2: COMPLETED (NORMAL) */}
            <div className="bg-slate-900 border border-slate-805 rounded-xl p-4 flex flex-col min-h-[360px] space-y-4 shadow-md">
              <div className="flex items-center justify-between pb-2 border-b border-emerald-900/30">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">Completed</span>
                </div>
                <span className="text-[10px] bg-emerald-950/45 font-bold px-1.5 py-0.5 rounded text-emerald-400 border border-emerald-900/40">
                  {tasks.filter(t => t.status === 'completed' && !t.swappedFromTime).length}
                </span>
              </div>
              <div className="space-y-3 overflow-y-auto max-h-[320px] pr-1">
                {tasks.filter(t => t.status === 'completed' && !t.swappedFromTime).length === 0 ? (
                  <p className="text-center text-[11px] text-slate-505 italic py-10">No standard done items yet.</p>
                ) : (
                  tasks.filter(t => t.status === 'completed' && !t.swappedFromTime).map(t => (
                    <div
                      key={t.taskId}
                      onClick={onJumpToTimeline}
                      className="p-3 bg-emerald-950/10 border border-emerald-900/30 rounded-lg hover:border-emerald-800/45 hover:bg-emerald-950/15 cursor-pointer transition-all space-y-2 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono text-emerald-400 font-bold">{t.assignedTime}</span>
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      </div>
                      <h4 className="text-xs font-bold text-slate-400 line-through truncate">{t.title}</h4>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* COLUMN 3: SWAPPED */}
            <div className="bg-slate-900 border border-slate-805 rounded-xl p-4 flex flex-col min-h-[360px] space-y-4 shadow-md">
              <div className="flex items-center justify-between pb-2 border-b border-amber-900/40">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0 animation-pulse" />
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-widest font-sans">Swapped</span>
                </div>
                <span className="text-[10px] bg-amber-950/40 font-bold px-1.5 py-0.5 rounded text-amber-300 border border-amber-900/30">
                  {tasks.filter(t => t.status === 'completed' && t.swappedFromTime).length}
                </span>
              </div>
              <div className="space-y-3 overflow-y-auto max-h-[320px] pr-1">
                {tasks.filter(t => t.status === 'completed' && t.swappedFromTime).length === 0 ? (
                  <p className="text-center text-[11px] text-slate-505 italic py-10">No swapped completed tasks.</p>
                ) : (
                  tasks.filter(t => t.status === 'completed' && t.swappedFromTime).map(t => (
                    <div
                      key={t.taskId}
                      onClick={onJumpToTimeline}
                      className="p-3 bg-amber-950/10 border border-amber-900/40 rounded-lg hover:border-amber-800/35 hover:bg-amber-950/15 cursor-pointer transition-all space-y-2 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-mono text-amber-450 font-bold">{t.assignedTime}</span>
                        <ArrowUpDown className="w-3 h-3 text-amber-400" />
                      </div>
                      <h4 className="text-xs font-bold text-slate-305 truncate">{t.title}</h4>
                      <p className="text-[9px] text-amber-500 font-mono">swapped from {t.swappedFromTime}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* COLUMN 4: MISSED / SKIPPED */}
            <div className="bg-slate-900 border border-slate-805 rounded-xl p-4 flex flex-col min-h-[360px] space-y-4 shadow-md">
              <div className="flex items-center justify-between pb-2 border-b border-rose-900/30">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">Missed</span>
                </div>
                <span className="text-[10px] bg-rose-950/45 font-bold px-1.5 py-0.5 rounded text-rose-400 border border-rose-900/40">
                  {tasks.filter(t => t.status === 'skipped').length}
                </span>
              </div>
              <div className="space-y-3 overflow-y-auto max-h-[320px] pr-1">
                {tasks.filter(t => t.status === 'skipped').length === 0 ? (
                  <p className="text-center text-[11px] text-slate-505 italic py-10">No skipped checklist nodes.</p>
                ) : (
                  tasks.filter(t => t.status === 'skipped').map(t => (
                    <div
                      key={t.taskId}
                      onClick={onJumpToTimeline}
                      className="p-3 bg-rose-955/15 border border-rose-902/30 rounded-lg hover:border-rose-900 hover:bg-rose-950/15 cursor-pointer transition-all space-y-2 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono text-rose-400 font-bold">{t.assignedTime}</span>
                        <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      </div>
                      <h4 className="text-xs font-bold text-slate-400 truncate">{t.title}</h4>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. WEEKLY BOARD MATRIX */}
      {activeBoard === 'Weekly' && (
        <div className="space-y-4" id="weekly_grid_board">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <h3 className="text-xs font-extrabold tracking-widest text-slate-400 uppercase">
              7-DAY WEEK DISTRIBUTION INDEX
            </h3>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-7 gap-4">
            {weekDates.map(({ day, date }) => {
              const stats = getDailyStatsForDate(date);
              
              // Gauge dynamic completion background for widget
              let borderClass = 'border-slate-800';
              if (stats.totalTasks > 0) {
                if (stats.completionRate >= 80) borderClass = 'border-emerald-650';
                else if (stats.completionRate >= 50) borderClass = 'border-amber-650';
                else borderClass = 'border-rose-650';
              }

              return (
                <div
                  key={date}
                  onClick={() => handleJumpToDay(date)}
                  className={`bg-slate-900 border ${borderClass} rounded-xl p-4 flex flex-col justify-between hover:bg-slate-850 hover:scale-103 cursor-pointer transition-all min-h-[160px] shadow-sm`}
                >
                  <div className="space-y-1">
                    <p className="text-xs font-extrabold tracking-wide text-indigo-400">{day}</p>
                    <p className="text-[10px] text-slate-500 font-mono">{date}</p>
                  </div>

                  <div className="space-y-2.5 pt-4">
                    <div className="flex items-end justify-between">
                      <span className="text-[10.5px] font-bold text-slate-300">Done Index:</span>
                      <span className="text-sm font-extrabold text-white">{stats.completionRate}%</span>
                    </div>

                    {/* Progress tracking line */}
                    <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-850">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          stats.completionRate >= 80
                            ? 'bg-emerald-500'
                            : stats.completionRate >= 50
                            ? 'bg-amber-500'
                            : stats.totalTasks > 0
                            ? 'bg-rose-500'
                            : 'bg-slate-805'
                        }`}
                        style={{ width: `${stats.completionRate}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[9px] text-slate-500 font-mono">
                      <span>{stats.completedTasks} / {stats.totalTasks} Done</span>
                      {stats.missedTasks > 0 && <span className="text-rose-400 font-sans">{stats.missedTasks} missed</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. MONTHLY CALENDAR GRID */}
      {activeBoard === 'Monthly' && (
        <div className="space-y-4" id="monthly_grid_calendar">
          {/* Calendar Nav Selector */}
          <div className="bg-slate-900 border border-slate-850 p-4 rounded-xl flex items-center justify-between gap-4">
            <button
              onClick={prevMonth}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h3 className="text-md font-extrabold text-white uppercase tracking-wider">
              {currentMonthDate.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
            </h3>
            <button
              onClick={nextMonth}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-805 rounded-xl p-4 shadow-lg">
            {/* Days list helper labels */}
            <div className="grid grid-cols-7 gap-1 text-center py-2 border-b border-slate-800 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <span key={day} className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">
                  {day}
                </span>
              ))}
            </div>

            {/* Grid layout cells */}
            <div className="grid grid-cols-7 gap-1.5">
              {monthDays.map(({ dateStr, dayNum, isMainMonth }) => {
                const stats = getDailyStatsForDate(dateStr);
                const isSelected = dateStr === activeDate;

                // Color-coded dot indicator logic based on completion percentage
                let dotColor = 'bg-slate-800'; // Default gray
                if (stats.totalTasks > 0) {
                  if (stats.completionRate >= 80) dotColor = 'bg-emerald-500';
                  else if (stats.completionRate >= 50) dotColor = 'bg-amber-500';
                  else dotColor = 'bg-rose-500';
                }

                return (
                  <button
                    key={dateStr}
                    onClick={() => handleJumpToDay(dateStr)}
                    className={`p-2.5 rounded-lg border text-left min-h-[72px] transition-all flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-950/40 border-indigo-500'
                        : isMainMonth
                        ? 'bg-slate-950/80 hover:bg-slate-850 hover:border-slate-700 border-slate-850'
                        : 'bg-slate-950/30 text-slate-600 border-slate-950'
                    }`}
                  >
                    <span className={`text-xs font-mono font-bold ${isMainMonth ? 'text-slate-350' : 'text-slate-600'}`}>
                      {dayNum}
                    </span>

                    {stats.totalTasks > 0 && (
                      <div className="flex items-center justify-between w-full mt-1.5 select-none md:mt-0">
                        {/* Status tracker colored signal dot */}
                        <div className="flex items-center gap-1">
                          <span className={`w-2 h-2 rounded-full ring-2 ring-slate-950 shrink-0 ${dotColor}`} />
                          <span className="text-[9px] text-slate-500 hidden md:inline font-mono">
                            {stats.completionRate}%
                          </span>
                        </div>
                        <span className="text-[8.5px] bg-slate-900 border border-slate-805 px-1 rounded text-slate-400 font-mono">
                          {stats.totalTasks}t
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
