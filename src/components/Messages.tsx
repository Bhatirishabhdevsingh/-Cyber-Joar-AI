import React from 'react';
import { useMapStore } from '../services/mapStore';

/**
 * Messages component - displays error, warning, and info messages.
 * Messages auto-dismiss after 5 seconds but can also be manually dismissed.
 */
export const Messages: React.FC = () => {
  const { messages, dismissMessage } = useMapStore();

  if (messages.length === 0) {
    return null;
  }

  return (
    <div className="messages-container">
      {messages.map((msg) => (
        <div key={msg.id} className={`message message-${msg.type}`}>
          <span className="message-icon">
            {msg.type === 'error' && '❌'}
            {msg.type === 'warning' && '⚠️'}
            {msg.type === 'info' && 'ℹ️'}
          </span>
          <span className="message-text">{msg.message}</span>
          <button
            className="message-dismiss"
            onClick={() => dismissMessage(msg.id)}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
};
