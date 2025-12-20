/**
 * AI Logger - Claude Content Script
 * Captures input/output from Claude (claude.ai)
 */

(function() {
  'use strict';

  const SERVICE_NAME = 'claude';
  let lastProcessedMessage = null;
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
        console.log('AI Logger: Claude log sent', response);
      }
    });
  }

  // Get conversation ID from URL
  function getConversationId() {
    const match = window.location.pathname.match(/\/chat\/([a-zA-Z0-9-]+)/);
    return match ? match[1] : null;
  }

  // Extract text content from message element
  function extractMessageContent(element) {
    // Claude uses prose class for formatted content
    const prose = element.querySelector('.prose, .markdown-content');
    if (prose) {
      return prose.innerText.trim();
    }

    // Fallback to direct text content
    const textContent = element.querySelector('[data-testid="message-content"], .message-content');
    if (textContent) {
      return textContent.innerText.trim();
    }

    return element.innerText.trim();
  }

  // Detect and log user input
  function setupInputCapture() {
    // Watch for Enter key in input
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        const input = e.target;
        // Claude uses contenteditable div or textarea
        if (input.getAttribute('contenteditable') === 'true' ||
            input.tagName === 'TEXTAREA' ||
            input.classList.contains('ProseMirror')) {
          const value = input.innerText || input.value || input.textContent;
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
      const button = e.target.closest('button[aria-label*="Send"], button[type="submit"], [data-testid="send-button"]');
      if (button) {
        const input = document.querySelector('[contenteditable="true"], textarea, .ProseMirror');
        if (input) {
          const value = input.innerText || input.value || input.textContent;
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
      const input = form.querySelector('[contenteditable="true"], textarea, .ProseMirror');
      if (input) {
        const value = input.innerText || input.value || input.textContent;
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
            // Look for assistant messages
            const assistantMessages = node.querySelectorAll ?
              node.querySelectorAll('[data-testid="assistant-message"], .assistant-message, [data-is-assistant="true"]') :
              [];

            // Check if node itself is an assistant message
            if (node.getAttribute) {
              const isAssistant = node.getAttribute('data-testid') === 'assistant-message' ||
                                  node.classList.contains('assistant-message') ||
                                  node.getAttribute('data-is-assistant') === 'true';
              if (isAssistant) {
                processAssistantMessage(node);
              }
            }

            assistantMessages.forEach(processAssistantMessage);

            // Also look for message containers with role attribute
            const messageContainers = node.querySelectorAll ?
              node.querySelectorAll('[data-message-role="assistant"]') :
              [];
            messageContainers.forEach(processAssistantMessage);
          }
        }

        // Check for text changes in existing messages
        if (mutation.type === 'characterData' || mutation.type === 'childList') {
          const messageContainer = mutation.target.closest ?
            mutation.target.closest('[data-testid="assistant-message"], .assistant-message, [data-is-assistant="true"]') :
            null;
          if (messageContainer) {
            processAssistantMessage(messageContainer);
          }
        }
      }
    };

    observer = new MutationObserver(observerCallback);

    // Start observing
    const startObserving = () => {
      const container = document.querySelector('main, #__next, .chat-container, [data-testid="conversation"]');
      if (container) {
        observer.observe(container, {
          childList: true,
          subtree: true,
          characterData: true
        });
        console.log('AI Logger: Claude observer started');
      } else {
        setTimeout(startObserving, 1000);
      }
    };

    startObserving();
  }

  // Process assistant message
  function processAssistantMessage(element) {
    // Wait for message to complete (no streaming)
    const checkComplete = () => {
      const isStreaming = element.querySelector('.cursor-blink, .typing, [data-streaming="true"]') ||
                          element.classList.contains('streaming');

      if (!isStreaming) {
        const content = extractMessageContent(element);
        const messageHash = hashString(content);

        if (content && content.length > 0 && messageHash !== lastProcessedMessage) {
          lastProcessedMessage = messageHash;
          logEntry('output', content, {
            message_hash: messageHash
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
    console.log('AI Logger: Claude content script loaded');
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
