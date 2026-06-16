/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Get current date string formatted as YYYY-MM-DD
 */
export function getTodayDateString(offsetDays = 0): string {
  const d = new Date();
  if (offsetDays !== 0) {
    d.setDate(d.getDate() + offsetDays);
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format date nicely (e.g. "Friday, Jun 5, 2026")
 */
export function formatFriendlyDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Get day of the week from a date string (e.g. "Sunday", "Monday", ...)
 */
export function getDayOfWeekFromDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', { weekday: 'long' });
}

/**
 * Get week ID string (YYYY-WNN, e.g. "2026-W23") for a given date
 */
export function getWeekId(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  
  // Set to nearest Thursday: current date + 4 - current day number
  // Make Sunday's day number 7
  const dayNum = d.getDay() || 7;
  d.setDate(d.getDate() + 4 - dayNum);
  
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Get all 7 dates (YYYY-MM-DD) for the current week starting on Sunday
 */
export function getWeekDates(dateStr: string): { day: string; date: string }[] {
  const [year, month, day] = dateStr.split('-').map(Number);
  const current = new Date(year, month - 1, day);
  
  // Backtrack to Sunday
  const currentDay = current.getDay(); // 0 (Sun) to 6 (Sat)
  const sunday = new Date(current);
  sunday.setDate(current.getDate() - currentDay);
  
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    const yStr = d.getFullYear();
    const mStr = String(d.getMonth() + 1).padStart(2, '0');
    const dStr = String(d.getDate()).padStart(2, '0');
    return {
      day: weekdays[i],
      date: `${yStr}-${mStr}-${dStr}`,
    };
  });
}

/**
 * Get list of timeslots from 00:00 to 23:30 (intervals of 30 mins)
 */
export function getTimeSlots(): string[] {
  const slots: string[] = [];
  for (let h = 0; h < 24; h++) {
    const hoursStr = String(h).padStart(2, '0');
    slots.push(`${hoursStr}:00`);
    slots.push(`${hoursStr}:30`);
  }
  return slots;
}

/**
 * Parse time "HH:MM" to seconds index for relative comparison
 */
export function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Format minutes to HH:MM helper
 */
export function formatMinutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Check if a time string is earlier, equal or later
 */
export function isBeforeTime(time1: string, time2: string): boolean {
  return parseTimeToMinutes(time1) < parseTimeToMinutes(time2);
}
