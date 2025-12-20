/**
 * AI Logger - Background Service Worker
 * Handles communication between content scripts and the local server
 */

const SERVER_URL = 'http://127.0.0.1:8788';
const LOG_QUEUE = [];
let isProcessingQueue = false;

// Default settings
const DEFAULT_SETTINGS = {
  enabled: true,
  serverUrl: SERVER_URL,
  logChatGPT: true,
  logGemini: true,
  logClaude: true
};

// Initialize settings on install
chrome.runtime.onInstalled.addListener(async () => {
  const settings = await chrome.storage.local.get('settings');
  if (!settings.settings) {
    await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
  }
  console.log('AI Logger: Extension installed');
});

// Get current settings
async function getSettings() {
  const result = await chrome.storage.local.get('settings');
  return result.settings || DEFAULT_SETTINGS;
}

// Send log to server
async function sendLog(entry) {
  const settings = await getSettings();

  if (!settings.enabled) {
    console.log('AI Logger: Logging disabled');
    return { success: false, message: 'Logging disabled' };
  }

  try {
    const response = await fetch(`${settings.serverUrl}/log`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(entry)
    });

    if (!response.ok) {
      throw new Error(`Server responded with ${response.status}`);
    }

    const result = await response.json();
    console.log('AI Logger: Logged successfully', result);
    return result;
  } catch (error) {
    console.error('AI Logger: Failed to send log', error);
    // Add to queue for retry
    LOG_QUEUE.push(entry);
    return { success: false, message: error.message };
  }
}

// Process queued logs
async function processQueue() {
  if (isProcessingQueue || LOG_QUEUE.length === 0) {
    return;
  }

  isProcessingQueue = true;
  const settings = await getSettings();

  while (LOG_QUEUE.length > 0) {
    const entry = LOG_QUEUE[0];
    try {
      const response = await fetch(`${settings.serverUrl}/log`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(entry)
      });

      if (response.ok) {
        LOG_QUEUE.shift(); // Remove from queue on success
      } else {
        break; // Stop processing if server is still down
      }
    } catch (error) {
      break; // Stop processing on error
    }
  }

  isProcessingQueue = false;
}

// Check server health
async function checkServerHealth() {
  const settings = await getSettings();

  try {
    const response = await fetch(`${settings.serverUrl}/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (response.ok) {
      // Server is back, process queue
      processQueue();
      return { healthy: true };
    }
    return { healthy: false };
  } catch (error) {
    return { healthy: false, error: error.message };
  }
}

// Message handler for content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    switch (message.type) {
      case 'LOG_ENTRY':
        const result = await sendLog(message.entry);
        sendResponse(result);
        break;

      case 'GET_SETTINGS':
        const settings = await getSettings();
        sendResponse(settings);
        break;

      case 'UPDATE_SETTINGS':
        await chrome.storage.local.set({ settings: message.settings });
        sendResponse({ success: true });
        break;

      case 'CHECK_HEALTH':
        const health = await checkServerHealth();
        sendResponse(health);
        break;

      case 'GET_QUEUE_LENGTH':
        sendResponse({ queueLength: LOG_QUEUE.length });
        break;

      default:
        sendResponse({ error: 'Unknown message type' });
    }
  })();

  return true; // Keep channel open for async response
});

// Periodic health check and queue processing
setInterval(() => {
  checkServerHealth();
}, 30000); // Check every 30 seconds

console.log('AI Logger: Background service worker started');
