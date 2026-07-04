// TrackWise Chrome Extension Service Worker (MV3)
// Implements resilient active-tab & idle tracking using chrome.storage

const SYNC_ALARM_NAME = 'trackwise-sync-alarm';
const BREAK_ALARM_NAME = 'trackwise-break-alarm';
const API_BASE_URL = 'http://localhost:5000/api';

// Predefined unproductive domains list to trigger notifications
const UNPRODUCTIVE_DOMAINS = [
  'facebook.com', 'instagram.com', 'twitter.com', 'x.com',
  'youtube.com', 'netflix.com', 'reddit.com', 'tiktok.com'
];

// Initialize configurations on installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('TrackWise Time Tracker installed successfully.');

  // Set up sync alarm to run every 1 minute
  chrome.alarms.create(SYNC_ALARM_NAME, { periodInMinutes: 1 });

  // Set up break reminder alarm to run every 60 minutes
  chrome.alarms.create(BREAK_ALARM_NAME, { periodInMinutes: 60 });

  // Set idle detection interval to 60 seconds
  chrome.idle.setDetectionInterval(60);

  // Initialize storage fields if empty
  chrome.storage.local.get(['activitiesQueue', 'activeSession'], (result) => {
    if (!result.activitiesQueue) {
      chrome.storage.local.set({ activitiesQueue: [] });
    }
  });
});

// Alarm Listener
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === SYNC_ALARM_NAME) {
    syncActivitiesWithBackend();
  } else if (alarm.name === BREAK_ALARM_NAME) {
    checkAndSendBreakReminder();
  }
});

// Tab Listeners
chrome.tabs.onActivated.addListener(() => handleTabSwitch());
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url) {
    handleTabSwitch();
  }
});

// Window focus changed listener
chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    // Window lost focus entirely - pause tracking
    endCurrentSession();
  } else {
    handleTabSwitch();
  }
});

// Idle State Changed Listener
chrome.idle.onStateChanged.addListener((newState) => {
  console.log(`Idle state changed to: ${newState}`);
  if (newState === 'idle' || newState === 'locked') {
    endCurrentSession();
  } else if (newState === 'active') {
    handleTabSwitch();
  }
});

// Primary Tab Switching and Time Calculation Logic
async function handleTabSwitch() {
  chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
    if (!tabs || tabs.length === 0) return;
    const activeTab = tabs[0];
    if (!activeTab.url || activeTab.url.startsWith('chrome://') || activeTab.url.startsWith('chrome-extension://')) {
      // Don't track internal browser pages, pause current session
      await endCurrentSession();
      return;
    }

    try {
      const urlObj = new URL(activeTab.url);
      const domain = urlObj.hostname.replace(/^www\./, '');
      const website = activeTab.title || domain;

      chrome.storage.local.get(['activeSession'], async (res) => {
        const currentSession = res.activeSession;
        const now = Date.now();

        // If a session was running and domain matches, do nothing
        if (currentSession && currentSession.domain === domain) {
          return;
        }

        // If domain changed, end previous session first
        if (currentSession) {
          await endCurrentSession();
        }

        // Start new tracking session
        const newSession = {
          website,
          domain,
          url: activeTab.url,
          startTime: now
        };
        chrome.storage.local.set({ activeSession: newSession });
        console.log(`Started tracking: ${domain}`);
      });
    } catch (e) {
      console.error('Error parsing tab URL', e);
    }
  });
}

// End the current active session and push to activitiesQueue
async function endCurrentSession() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['activeSession', 'activitiesQueue'], (res) => {
      const session = res.activeSession;
      if (!session) {
        resolve();
        return;
      }

      const now = Date.now();
      const durationMs = now - session.startTime;
      const durationSeconds = Math.round(durationMs / 1000);

      // Only record visits longer than 1 second to eliminate micro tab switching noise
      if (durationSeconds >= 1) {
        const formattedDate = new Date(session.startTime).toISOString().split('T')[0];

        // Categorize local domains immediately for local storage
        let category = 'neutral';
        if (UNPRODUCTIVE_DOMAINS.includes(session.domain)) {
          category = 'unproductive';
          // Check limits to trigger warning
          triggerUnproductiveNotification(session.domain);
        }

        const newLog = {
          website: session.website,
          domain: session.domain,
          category,
          startTime: new Date(session.startTime).toISOString(),
          endTime: new Date(now).toISOString(),
          duration: durationSeconds,
          date: formattedDate
        };

        const updatedQueue = res.activitiesQueue || [];
        updatedQueue.push(newLog);
        chrome.storage.local.set({ activitiesQueue: updatedQueue }, () => {
          console.log(`Recorded activity: ${session.domain} for ${durationSeconds}s`);
        });
      }

      // Clear activeSession
      chrome.storage.local.set({ activeSession: null }, () => resolve());
    });
  });
}

// Sync local cached activity queue with Node.js REST backend
function syncActivitiesWithBackend() {
  chrome.storage.local.get(['activitiesQueue', 'token'], async (res) => {
    const queue = res.activitiesQueue || [];
    const token = res.token;

    if (queue.length === 0 || !token) {
      console.log('Sync skipped: Queue is empty or user is unauthenticated.');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/activity/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ activities: queue })
      });

      const data = await response.json();
      if (data.success) {
        console.log(`Synced ${queue.length} logs with database.`);
        // Flush queue on success
        chrome.storage.local.set({ activitiesQueue: [] });
      }
    } catch (error) {
      console.error('Failed to sync queue with server. Retrying later.', error);
    }
  });
}

// Show local notification for unproductive domains
function triggerUnproductiveNotification(domain) {
  chrome.storage.local.get(['unproductiveAlertShown'], (res) => {
    const alerts = res.unproductiveAlertShown || {};
    const today = new Date().toISOString().split('T')[0];

    // Trigger only once per domain per day to prevent notification fatigue
    if (!alerts[today] || !alerts[today].includes(domain)) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: 'Productivity Alert',
        message: `You've navigated to ${domain}. Stay focused on your goals!`,
        priority: 1
      });

      const dayAlerts = alerts[today] || [];
      dayAlerts.push(domain);
      alerts[today] = dayAlerts;
      chrome.storage.local.set({ unproductiveAlertShown: alerts });
    }
  });
}

// Check and fire break reminder notifications
function checkAndSendBreakReminder() {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'Break Reminder',
    message: "You've been active for an hour. Time to stretch and rest your eyes!",
    priority: 1
  });
}
