import React, { useState, useEffect } from 'react';
import { ChatAPI, ConversationItem } from '../api/chatApi';
import './HistorySidebar.css';

interface HistorySidebarProps {
  onSelectConversation: (conversationId: string) => void;
  currentSessionId?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  onSelectConversation,
  currentSessionId,
  isOpen,
  onClose,
}) => {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadConversations();
    }
  }, [isOpen]);

  const loadConversations = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await ChatAPI.listConversations();
      setConversations(data.conversations);
    } catch (err: any) {
      setError(err.message || 'Failed to load conversations');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (timestamp: any) => {
    try {
      const date = new Date(timestamp.seconds * 1000);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'Unknown date';
    }
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}

      {/* Sidebar */}
      <div className={`history-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h2>Chat History</h2>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="sidebar-content">
          {isLoading && <div className="loading">Loading conversations...</div>}

          {error && <div className="error">⚠️ {error}</div>}

          {!isLoading && conversations.length === 0 && (
            <div className="empty-state">No conversations yet. Start a new chat!</div>
          )}

          {conversations.map((conv) => (
            <button
              key={conv.id}
              className={`conversation-item ${
                conv.id === currentSessionId ? 'active' : ''
              }`}
              onClick={() => {
                onSelectConversation(conv.id);
                onClose();
              }}
            >
              <div className="conversation-name">{conv.name}</div>
              <div className="conversation-meta">
                {conv.messageCount} messages
              </div>
            </button>
          ))}
        </div>
      </div>
    </>
  );
};
