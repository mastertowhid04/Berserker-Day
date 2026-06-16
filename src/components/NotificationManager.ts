/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// NotificationManager handles sound chime synthesis and Notification API triggers

let swRegistration: ServiceWorkerRegistration | null = null;

// Register the Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((reg) => {
        swRegistration = reg;
        console.log('SW Registered successfully with scope:', reg.scope);
      })
      .catch((err) => {
        console.error('ServiceWorker registration failed: ', err);
      });
  });
}

/**
 * Synthesize a beautiful, clean chimer melody using Web Audio API.
 * This works perfectly offline and doesn't require any remote media files.
 */
export function playSynthesizedAlarmSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    
    const ctx = new AudioContextClass();
    
    // Play a dual-tone positive chime cascade
    const playNote = (freq: number, start: number, duration: number, type: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      
      gain.gain.setValueAtTime(0.2, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(start);
      osc.stop(start + duration);
    };

    const now = ctx.currentTime;
    // Berserker chime cascade: E5, A5, C#6
    playNote(659.25, now, 0.3, 'triangle'); // E5
    playNote(880.00, now + 0.15, 0.3, 'sine'); // A5
    playNote(1109.73, now + 0.3, 0.4, 'sine'); // C#6
    
  } catch (error) {
    console.warn('Audio Context sound synthesis failed or blocked by autoplay restrictions:', error);
  }
}

/**
 * Request permission for web push and local notifications
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.warn('This browser does not support desktop notifications.');
    return false;
  }
  
  if (Notification.permission === 'granted') {
    return true;
  }
  
  try {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  } catch (err) {
    console.error('Error requesting notification permission:', err);
    return false;
  }
}

/**
 * Trigger a live alarm notification (sound + visual push or browser notification)
 */
export function triggerNotification(title: string, time: string, taskId: string) {
  // Play the alarm ringtone
  playSynthesizedAlarmSound();
  
  const bodyMessage = `Sword at the ready! Your task "${title}" is scheduled to begin at ${time}`;
  
  // Try sending it via the registered Service Worker or fall back to standard Notification
  if (Notification.permission === 'granted') {
    if (swRegistration && 'showNotification' in swRegistration) {
      swRegistration.showNotification('⚔️ Berserker Day Scheduler', {
        body: bodyMessage,
        tag: `alarm-${taskId}`,
        requireInteraction: true,
        actions: [
          { action: 'complete', title: '✅ Mark as Done' },
          { action: 'dismiss', title: 'Dismiss' }
        ],
        data: { taskId }
      } as any);
    } else {
      // Fallback
      new Notification('⚔️ Berserker Day Scheduler', {
        body: bodyMessage,
        tag: `alarm-${taskId}`,
        requireInteraction: true
      });
    }
  }
}
