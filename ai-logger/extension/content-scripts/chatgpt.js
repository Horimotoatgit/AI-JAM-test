/**
 * AI Logger - ChatGPT Content Script
 * Captures input/output from ChatGPT (chat.openai.com, chatgpt.com)
 */

(function() {
  'use strict';

  const SERVICE_NAME = 'chatgpt';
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
        console.log('AI Logger: ChatGPT log sent', response);
      }
    });
  }

  // Get conversation ID from URL
  function getConversationId() {
    const match = window.location.pathname.match(/\/c\/([a-zA-Z0-9-]+)/);
    return match ? match[1] : null;
  }

  // Extract text content from message element
  function extractMessageContent(element) {
    // Try to get markdown content first
    const markdown = element.querySelector('.markdown');
    if (markdown) {
      return markdown.innerText.trim();
    }
    return element.innerText.trim();
  }

  // Detect and log user input
  function setupInputCapture() {
    // Watch for form submissions
    document.addEventListener('submit', (e) => {
      const form = e.target;
      const textarea = form.querySelector('textarea');
      if (textarea && textarea.value.trim()) {
        logEntry('input', textarea.value.trim(), {
          source: 'form_submit'
        });
      }
    }, true);

    // Watch for Enter key in textarea
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        const textarea = e.target;
        if (textarea.tagName === 'TEXTAREA' && textarea.value.trim()) {
          // Small delay to capture before clear
          setTimeout(() => {
            const value = textarea.value.trim();
            if (value) {
              logEntry('input', value, {
                source: 'enter_key'
              });
            }
          }, 50);
        }
      }
    }, true);

    // Watch for send button clicks
    document.addEventListener('click', (e) => {
      const button = e.target.closest('button[data-testid="send-button"]');
      if (button) {
        const textarea = document.querySelector('textarea');
        if (textarea && textarea.value.trim()) {
          logEntry('input', textarea.value.trim(), {
            source: 'send_button'
          });
        }
      }
    }, true);
  }

  // Detect and log AI output
  function setupOutputCapture() {
    // Watch for new messages in the conversation
    const observerCallback = (mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // Look for assistant messages
            const assistantMessages = node.querySelectorAll ?
              node.querySelectorAll('[data-message-author-role="assistant"]') :
              [];

            // Also check if the node itself is an assistant message
            if (node.getAttribute && node.getAttribute('data-message-author-role') === 'assistant') {
              processAssistantMessage(node);
            }

            assistantMessages.forEach(processAssistantMessage);
          }
        }
      }
    };

    observer = new MutationObserver(observerCallback);

    // Start observing
    const startObserving = () => {
      const chatContainer = document.querySelector('main');
      if (chatContainer) {
        observer.observe(chatContainer, {
          childList: true,
          subtree: true
        });
        console.log('AI Logger: ChatGPT observer started');
      } else {
        // Retry if container not found
        setTimeout(startObserving, 1000);
      }
    };

    startObserving();
  }

  // Process assistant message
  function processAssistantMessage(element) {
    // Wait for message to complete (no streaming indicator)
    const checkComplete = () => {
      const isStreaming = element.querySelector('[data-testid="stop-button"]') ||
                          element.closest('[data-testid*="streaming"]');

      if (!isStreaming) {
        const content = extractMessageContent(element);
        const messageId = element.getAttribute('data-message-id') || content.substring(0, 50);

        if (content && messageId !== lastProcessedMessage) {
          lastProcessedMessage = messageId;
          logEntry('output', content, {
            message_id: messageId
          });
        }
      } else {
        // Still streaming, check again
        setTimeout(checkComplete, 500);
      }
    };

    setTimeout(checkComplete, 100);
  }

  // Initialize
  function init() {
    console.log('AI Logger: ChatGPT content script loaded');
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
