/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import { Task } from '../types';
import { formatFriendlyDate } from './dateHelpers';

/**
 * Generate a beautifully stylized, high-contrast vector PDF Daily Briefing Report.
 */
export function generateDailyPDFReport(
  dateStr: string,
  tasks: Task[],
  stats: { total: number; completed: number; missed: number; swapped: number; rate: number }
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // A4 Page is 210mm wide x 297mm high
  const marginX = 20;
  let currentY = 24;

  // Set colors: Deep Indigo Accent (#1e1b4b), Slate Secondary (#475569), Clean Grey Borders (#e2e8f0)
  const cIndigo = [30, 27, 75]; // RGB values
  const cSlate = [71, 85, 105];
  const cGreen = [22, 163, 74];
  const cYellow = [202, 138, 4];
  const cRed = [220, 38, 38];

  // Draw elegant background top banner
  doc.setFillColor(cIndigo[0], cIndigo[1], cIndigo[2]);
  doc.rect(0, 0, 210, 40, 'F');

  // Title text in white
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text('BERSERKER DAY SCHEDULER', marginX, currentY);

  currentY += 8;
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(224, 231, 255);
  doc.text(`Daily Operations Briefing • ${formatFriendlyDate(dateStr)}`, marginX, currentY);

  // Leave space after banner
  currentY = 50;

  // Draw Summary Stats Widgets Box
  doc.setFillColor(248, 250, 252); // soft slate off-white background
  doc.rect(marginX, currentY, 170, 28, 'F');
  doc.setDrawColor(226, 232, 240); // subtle grey border
  doc.rect(marginX, currentY, 170, 28, 'S');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(cSlate[0], cSlate[1], cSlate[2]);
  doc.text('PERFORMANCE SNAPSHOT', marginX + 6, currentY + 6);

  // Values in summary box
  doc.setFontSize(18);
  doc.setTextColor(cIndigo[0], cIndigo[1], cIndigo[2]);
  doc.text(`${stats.rate}%`, marginX + 12, currentY + 18);
  doc.setFontSize(8);
  doc.setTextColor(cSlate[0], cSlate[1], cSlate[2]);
  doc.text('Completion Rate', marginX + 12, currentY + 23);

  doc.setFontSize(18);
  doc.text(`${stats.total}`, marginX + 50, currentY + 18);
  doc.setFontSize(8);
  doc.text('Target Tasks', marginX + 50, currentY + 23);

  doc.setFontSize(18);
  doc.setTextColor(cGreen[0], cGreen[1], cGreen[2]);
  doc.text(`${stats.completed}`, marginX + 85, currentY + 18);
  doc.setFontSize(8);
  doc.setTextColor(cSlate[0], cSlate[1], cSlate[2]);
  doc.text('Completed Done', marginX + 85, currentY + 23);

  doc.setFontSize(18);
  doc.setTextColor(cYellow[0], cYellow[1], cYellow[2]);
  doc.text(`${stats.swapped}`, marginX + 120, currentY + 18);
  doc.setFontSize(8);
  doc.setTextColor(cSlate[0], cSlate[1], cSlate[2]);
  doc.text('Dynamic Swapped', marginX + 120, currentY + 23);

  doc.setFontSize(18);
  doc.setTextColor(cRed[0], cRed[1], cRed[2]);
  doc.text(`${stats.missed}`, marginX + 150, currentY + 18);
  doc.setFontSize(8);
  doc.setTextColor(cSlate[0], cSlate[1], cSlate[2]);
  doc.text('Missed / Skipped', marginX + 150, currentY + 23);

  currentY += 40;

  // Grid Headers for tasks
  doc.setFillColor(30, 27, 75);
  doc.rect(marginX, currentY, 170, 8, 'F');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('#', marginX + 4, currentY + 5.5);
  doc.text('TASK TITLE', marginX + 14, currentY + 5.5);
  doc.text('ASSIGNED', marginX + 90, currentY + 5.5);
  doc.text('ACTUAL DONE', marginX + 115, currentY + 5.5);
  doc.text('STATUS', marginX + 145, currentY + 5.5);

  currentY += 8;

  // Draw task line rows
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);

  let counter = 1;

  if (tasks.length === 0) {
    doc.setFont('Helvetica', 'italic');
    doc.setTextColor(cSlate[0], cSlate[1], cSlate[2]);
    doc.text('No active schedule logs matching this day slot.', marginX + 10, currentY + 10);
    currentY += 15;
  } else {
    // Render parents first
    const primaryTasks = tasks.filter(t => !t.isSubtask);
    
    primaryTasks.forEach(task => {
      // Check for page overflow
      if (currentY > 260) {
        doc.addPage();
        currentY = 20;
        // Redraw table headers on new page
        doc.setFillColor(30, 27, 75);
        doc.rect(marginX, currentY, 170, 8, 'F');
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(255, 255, 255);
        doc.text('#', marginX + 4, currentY + 5.5);
        doc.text('TASK TITLE', marginX + 14, currentY + 5.5);
        doc.text('ASSIGNED', marginX + 90, currentY + 5.5);
        doc.text('ACTUAL DONE', marginX + 115, currentY + 5.5);
        doc.text('STATUS', marginX + 145, currentY + 5.5);
        currentY += 8;
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);
      }

      // Alternating light row backgrounds
      if (counter % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginX, currentY, 170, 9, 'F');
      }

      // Draw horizontal divider rule
      doc.setDrawColor(241, 245, 249);
      doc.line(marginX, currentY + 9, marginX + 170, currentY + 9);

      // Print parent details
      doc.setFont('Helvetica', 'bold');
      doc.text(String(counter), marginX + 4, currentY + 6);
      
      const titleTruncated = task.title.length > 38 ? task.title.substring(0, 36) + '...' : task.title;
      doc.text(titleTruncated, marginX + 14, currentY + 6);

      doc.setFont('Helvetica', 'normal');
      doc.text(task.assignedTime, marginX + 90, currentY + 6);
      doc.text(task.actualCompletionTime || '--:--', marginX + 115, currentY + 6);

      // Status badge and label
      let statusText = 'Pending';
      doc.setTextColor(cSlate[0], cSlate[1], cSlate[2]);
      if (task.status === 'completed') {
        if (task.swappedFromTime) {
          statusText = 'Swapped 🔄';
          doc.setTextColor(cYellow[0], cYellow[1], cYellow[2]);
        } else {
          statusText = 'Done ✅';
          doc.setTextColor(cGreen[0], cGreen[1], cGreen[2]);
        }
      } else if (task.status === 'skipped') {
        statusText = 'Missed ❌';
        doc.setTextColor(cRed[0], cRed[1], cRed[2]);
      }
      doc.setFont('Helvetica', 'bold');
      doc.text(statusText, marginX + 145, currentY + 6);
      
      // Reset color for next rows
      doc.setTextColor(0, 0, 0);
      doc.setFont('Helvetica', 'normal');

      currentY += 9;
      counter++;

      // Now query if this task has subtasks nested underneath
      const nestedSubtasks = tasks.filter(st => st.isSubtask && st.parentTaskId === task.taskId);
      nestedSubtasks.forEach(subtask => {
        // Handle page overflow for nested elements
        if (currentY > 260) {
          doc.addPage();
          currentY = 20;
          doc.setFillColor(30, 27, 75);
          doc.rect(marginX, currentY, 170, 8, 'F');
          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(255, 255, 255);
          doc.text('#', marginX + 4, currentY + 5.5);
          doc.text('TASK TITLE', marginX + 14, currentY + 5.5);
          doc.text('ASSIGNED', marginX + 90, currentY + 5.5);
          doc.text('ACTUAL DONE', marginX + 115, currentY + 5.5);
          doc.text('STATUS', marginX + 145, currentY + 5.5);
          currentY += 8;
          doc.setFont('Helvetica', 'normal');
          doc.setFontSize(9);
          doc.setTextColor(0, 0, 0);
        }

        // Slight indentation background
        doc.setFillColor(254, 254, 254);
        doc.rect(marginX, currentY, 170, 8, 'F');

        // Light dash separator for subtask indent
        doc.setDrawColor(226, 232, 240);
        doc.line(marginX + 14, currentY, marginX + 14, currentY + 8);
        doc.line(marginX, currentY + 8, marginX + 170, currentY + 8);

        // Subtask details (Indented by 20mm total)
        doc.setFont('Helvetica', 'italic');
        doc.setTextColor(cSlate[0], cSlate[1], cSlate[2]);
        
        const subTitleStr = `└─ ${subtask.title}`;
        const subTitleTrunc = subTitleStr.length > 34 ? subTitleStr.substring(0, 32) + '...' : subTitleStr;
        doc.text(subTitleTrunc, marginX + 16, currentY + 5.5);
        
        doc.text(subtask.assignedTime, marginX + 90, currentY + 5.5);
        doc.text(subtask.actualCompletionTime || '--:--', marginX + 115, currentY + 5.5);

        let subStatus = 'Displaced';
        if (subtask.status === 'completed') {
          subStatus = 'Done ✅';
        } else if (subtask.status === 'skipped') {
          subStatus = 'Missed ❌';
        }
        doc.text(subStatus, marginX + 145, currentY + 5.5);

        // Reset
        doc.setTextColor(0, 0, 0);
        doc.setFont('Helvetica', 'normal');
        currentY += 8;
      });
    });
  }

  // Draw Bottom footer on current page
  doc.setFont('Helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(cSlate[0], cSlate[1], cSlate[2]);
  doc.text('Report processed & signed locally with offline secure storage.', marginX, 280);
  doc.text('Generated by Berserker Day Scheduler', 210 - marginX - doc.getTextWidth('Generated by Berserker Day Scheduler'), 280);

  return doc;
}
