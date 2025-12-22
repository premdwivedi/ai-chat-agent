import React, { useState, useEffect, useRef } from 'react';
import { ChatAPI, Message } from './api/chatApi';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { TypingIndicator } from './components/TypingIndicator';
import { HistorySidebar } from './components/HistorySidebar';
import './App.css';

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string | undefined>();
    const [chatName, setChatName] = useState<string>('New Chat');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    const savedSessionId = localStorage.getItem('chatSessionId');
    if (savedSessionId) {
      loadHistory(savedSessionId);
    }
  }, []);

  const loadHistory = async (sid: string) => {
    try {
      const history = await ChatAPI.getHistory(sid);
      setMessages(history.messages);
      setSessionId(sid);
      setChatName(history.chatName || 'Chat');
    } catch (err) {
      // If history load fails, start fresh
      localStorage.removeItem('chatSessionId');
    }
  };

  const handleSelectConversation = async (conversationId: string) => {
    await loadHistory(conversationId);
  };

  const handleSendMessage = async (text: string) => {
    setError(null);
    
    // Add user message immediately
    const userMessage: Message = {
      sender: 'user',
      text,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      // Wait for complete response from API
      const response = await ChatAPI.sendMessage(text, sessionId);
      
      // Save session ID
      if (!sessionId) {
        setSessionId(response.sessionId);
          setChatName(response.chatName || 'Chat');
        localStorage.setItem('chatSessionId', response.sessionId);
      }

      // Add AI response only after complete response received
      const aiMessage: Message = {
        sender: 'ai',
        text: response.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMessage]);

      // Show warning if message was truncated
      if (response.warning) {
        setError(response.warning);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to send message. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setSessionId(undefined);
      setChatName('New Chat');
    setError(null);
    localStorage.removeItem('chatSessionId');
  };

  return (
    <div className="app">
            <HistorySidebar
              onSelectConversation={handleSelectConversation}
              currentSessionId={sessionId}
              isOpen={isHistoryOpen}
              onClose={() => setIsHistoryOpen(false)}
            />

      <div className="chat-container">
        <div className="chat-header">
          <div className="header-left">
            <button
              className="history-button"
              onClick={() => setIsHistoryOpen(!isHistoryOpen)}
              title="Open chat history"
            >
              📋
            </button>
            <div className="header-content">
            <h1>💬 AI Support Chat</h1>
              {sessionId && <p className="chat-name">{chatName}</p>}
              {!sessionId && <p>Ask me anything about our store!</p>}
            </div>
          </div>
          {messages.length > 0 && (
            <button className="new-chat-button" onClick={handleNewChat}>
              New Chat
            </button>
          )}
        </div>

        <div className="messages-container">
          {messages.length === 0 && (
            <div className="welcome-message">
              <h2>👋 Welcome to Support Chat!</h2>
              <p>I'm here to help answer your questions about:</p>
              <ul>
                <li>📦 Shipping policies and delivery times</li>
                <li>↩️ Returns and refunds</li>
                <li>🕒 Support hours and contact info</li>
                <li>💳 Payment methods</li>
                <li>📋 Product information</li>
              </ul>
              <p className="start-prompt">Type a message below to get started!</p>
            </div>
          )}

          {messages.map((msg, index) => (
            <ChatMessage key={index} message={msg} />
          ))}

          {isLoading && <TypingIndicator />}

          {error && (
            <div className="error-message">
              ⚠️ {error}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <ChatInput onSend={handleSendMessage} disabled={isLoading} />
      </div>
    </div>
  );
}

export default App;
