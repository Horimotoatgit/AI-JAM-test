/**
 * AI Logger - Gemini Content Script
 * Captures input/output from Google Gemini (gemini.google.com)
 */

(function() {
  'use strict';

  const SERVICE_NAME = 'gemini';
  let lastProcessedResponse = null;
  let observer = null;

  // Log entry to background script
  function logEntry(type, content, metadata = {}) {
    const entry = {
      service: SERVICE_NAME,
      type: type,
      content: content,
      url: window.location.href,
      conversation_id: getConversationId(),
      timestamp: new Date().toISOString(),
      metadata: metadata
    };

    chrome.runtime.sendMessage({
      type: 'LOG_ENTRY',
      entry: entry
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.log('AI Logger: Error sending log', chrome.runtime.lastError);
      } else {
        console.log('AI Logger: Gemini log sent', response);
      }
    });
  }

  // Get conversation ID from URL
  function getConversationId() {
    const match = window.location.pathname.match(/\/c\/([a-zA-Z0-9-]+)/);
    return match ? match[1] : null;
  }

  // Extract text content from response element
  function extractResponseContent(element) {
    // Gemini uses message-content class
    const contentDiv = element.querySelector('.message-content, .response-content, .model-response-text');
    if (contentDiv) {
      return contentDiv.innerText.trim();
    }
    return element.innerText.trim();
  }

  // Detect and log user input
  function setupInputCapture() {
    // Watch for Enter key in input areas
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        const input = e.target;
        // Gemini uses rich-textarea or contenteditable
        if (input.classList.contains('ql-editor') ||
            input.getAttribute('contenteditable') === 'true' ||
            input.tagName === 'TEXTAREA') {
          const value = input.innerText || input.value;
          if (value && value.trim()) {
            logEntry('input', value.trim(), {
              source: 'enter_key'
            });
          }
        }
      }
    }, true);

    // Watch for send button clicks
    document.addEventListener('click', (e) => {
      const button = e.target.closest('button[aria-label*="Send"], button.send-button, [data-test-id="send-button"]');
      if (button) {
        const input = document.querySelector('.ql-editor, [contenteditable="true"], textarea');
        if (input) {
          const value = input.innerText || input.value;
          if (value && value.trim()) {
            logEntry('input', value.trim(), {
              source: 'send_button'
            });
          }
        }
      }
    }, true);

    // Watch for form submissions
    document.addEventListener('submit', (e) => {
      const form = e.target;
      const input = form.querySelector('.ql-editor, [contenteditable="true"], textarea');
      if (input) {
        const value = input.innerText || input.value;
        if (value && value.trim()) {
          logEntry('input', value.trim(), {
            source: 'form_submit'
          });
        }
      }
    }, true);
  }

  // Detect and log AI output
  function setupOutputCapture() {
    const observerCallback = (mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // Look for model response containers
            const responses = node.querySelectorAll ?
              node.querySelectorAll('.model-response, [data-testid="model-response"], .response-container') :
              [];

            // Check if node itself is a response
            if (node.classList && (
                node.classList.contains('model-response') ||
                node.classList.contains('response-container'))) {
              processModelResponse(node);
            }

            responses.forEach(processModelResponse);
          }
        }

        // Also check for text changes in existing responses
        if (mutation.type === 'characterData' || mutation.type === 'childList') {
          const responseContainer = mutation.target.closest ?
            mutation.target.closest('.model-response, .response-container') :
            null;
          if (responseContainer) {
            processModelResponse(responseContainer);
          }
        }
      }
    };

    observer = new MutationObserver(observerCallback);

    // Start observing
    const startObserving = () => {
      const container = document.querySelector('main, #app, .chat-container');
      if (container) {
        observer.observe(container, {
          childList: true,
          subtree: true,
          characterData: true
        });
        console.log('AI Logger: Gemini observer started');
      } else {
        setTimeout(startObserving, 1000);
      }
    };

    startObserving();
  }

  // Process model response
  function processModelResponse(element) {
    // Wait for response to complete
    const checkComplete = () => {
      const isLoading = element.querySelector('.loading, .typing-indicator, [data-loading="true"]');

      if (!isLoading) {
        const content = extractResponseContent(element);
        const responseHash = hashString(content);

        if (content && responseHash !== lastProcessedResponse) {
          lastProcessedResponse = responseHash;
          logEntry('output', content, {
            response_hash: responseHash
          });
        }
      } else {
        setTimeout(checkComplete, 500);
      }
    };

    setTimeout(checkComplete, 100);
  }

  // Simple hash function for deduplication
  function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString();
  }

  // Initialize
  function init() {
    console.log('AI Logger: Gemini content script loaded');
    setupInputCapture();
    setupOutputCapture();
  }

  // Wait for page to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
