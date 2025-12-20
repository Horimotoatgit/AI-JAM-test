/**
 * AI Logger - Popup Script
 * Handles settings UI and server communication
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Elements
  const statusEl = document.getElementById('status');
  const statusText = statusEl.querySelector('.status-text');
  const enabledToggle = document.getElementById('enabled');
  const logChatGPT = document.getElementById('logChatGPT');
  const logGemini = document.getElementById('logGemini');
  const logClaude = document.getElementById('logClaude');
  const serverUrl = document.getElementById('serverUrl');
  const queueLength = document.getElementById('queueLength');
  const saveBtn = document.getElementById('saveBtn');
  const testBtn = document.getElementById('testBtn');

  // Load settings
  async function loadSettings() {
    const response = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
    if (response) {
      enabledToggle.checked = response.enabled;
      logChatGPT.checked = response.logChatGPT;
      logGemini.checked = response.logGemini;
      logClaude.checked = response.logClaude;
      serverUrl.value = response.serverUrl || 'http://127.0.0.1:8788';
    }
  }

  // Save settings
  async function saveSettings() {
    const settings = {
      enabled: enabledToggle.checked,
      serverUrl: serverUrl.value.trim() || 'http://127.0.0.1:8788',
      logChatGPT: logChatGPT.checked,
      logGemini: logGemini.checked,
      logClaude: logClaude.checked
    };

    await chrome.runtime.sendMessage({
      type: 'UPDATE_SETTINGS',
      settings: settings
    });

    // Visual feedback
    saveBtn.textContent = '保存しました!';
    saveBtn.style.background = '#22c55e';
    setTimeout(() => {
      saveBtn.textContent = '設定を保存';
      saveBtn.style.background = '';
    }, 1500);
  }

  // Check server health
  async function checkHealth() {
    statusEl.className = 'status checking';
    statusText.textContent = '接続確認中...';

    try {
      const response = await chrome.runtime.sendMessage({ type: 'CHECK_HEALTH' });
      if (response && response.healthy) {
        statusEl.className = 'status connected';
        statusText.textContent = '接続済み';
      } else {
        statusEl.className = 'status disconnected';
        statusText.textContent = '未接続';
      }
    } catch (error) {
      statusEl.className = 'status disconnected';
      statusText.textContent = 'エラー';
    }
  }

  // Update queue length
  async function updateQueueLength() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_QUEUE_LENGTH' });
      if (response) {
        queueLength.textContent = response.queueLength || 0;
      }
    } catch (error) {
      console.error('Failed to get queue length', error);
    }
  }

  // Test connection
  async function testConnection() {
    testBtn.textContent = 'テスト中...';
    testBtn.disabled = true;

    try {
      const url = serverUrl.value.trim() || 'http://127.0.0.1:8788';
      const response = await fetch(`${url}/health`);

      if (response.ok) {
        testBtn.textContent = '接続成功!';
        testBtn.style.background = '#22c55e';
        testBtn.style.color = '#fff';
        await checkHealth();
      } else {
        throw new Error('Server returned error');
      }
    } catch (error) {
      testBtn.textContent = '接続失敗';
      testBtn.style.background = '#ef4444';
      testBtn.style.color = '#fff';
    }

    setTimeout(() => {
      testBtn.textContent = '接続テスト';
      testBtn.style.background = '';
      testBtn.style.color = '';
      testBtn.disabled = false;
    }, 2000);
  }

  // Event listeners
  saveBtn.addEventListener('click', saveSettings);
  testBtn.addEventListener('click', testConnection);

  // Initialize
  await loadSettings();
  await checkHealth();
  await updateQueueLength();

  // Periodic updates
  setInterval(updateQueueLength, 5000);
});
