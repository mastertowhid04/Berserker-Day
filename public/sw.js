/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Service Worker for Berserker Day Scheduler

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Sound / notification event receiver
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'TRIGGER_ALARM') {
    const { title, time, taskId } = event.data;
    
    self.registration.showNotification('⚔️ Berserker Alarm!', {
      body: `Assigned task "${title}" is starting right now at ${time}!`,
      icon: '/assets/icon.png',
      badge: '/assets/icon.png',
      tag: `alarm-${taskId}`,
      requireInteraction: true,
      actions: [
        { action: 'complete', title: '✅ Mark as Done' },
        { action: 'dismiss', title: 'Dismiss' }
      ],
      data: { taskId }
    });
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  if (event.action === 'complete') {
    // Notify clients that the user marked the task as done from the background notification!
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        client.postMessage({
          type: 'NOTIFICATION_TASK_COMPLETE',
          taskId: event.notification.data.taskId
        });
      }
    });
  }
});
