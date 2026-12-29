import { useState } from 'react';

const QUICK_SUGGESTIONS = [
  'Make it shorter and punchier',
  'Change the tone to be more formal',
  'Add a stronger call-to-action',
  'Include more Kenyan context and examples',
];

function ChatPanel({ onSendMessage, isLoading }) {
  const [message, setMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);

  const submitMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    setMessage('');
    setChatHistory((prev) => [...prev, { role: 'user', content: trimmed }]);

    try {
      const response = await onSendMessage(trimmed);
      if (response) {
        setChatHistory((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: `Content updated (${response.usage?.total ?? 0} tokens used).`,
          },
        ]);
      }
    } catch {
      setChatHistory((prev) => [
        ...prev,
        {
          role: 'error',
          content: 'Failed to process your message. Please try again.',
        },
      ]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitMessage(message);
  };

  return (
    <div className="card chat-panel">
      <h3>Refine Your Content</h3>
      <p className="muted chat-hint">
        Send follow-up instructions to iterate on the current draft. The full
        conversation history is preserved.
      </p>

      <div className="suggestion-chips">
        {QUICK_SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            className="chip"
            disabled={isLoading}
            onClick={() => submitMessage(suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>

      {chatHistory.length > 0 && (
        <div className="chat-history">
          {chatHistory.map((msg, i) => (
            <div key={i} className={`chat-message ${msg.role}`}>
              <strong>{msg.role === 'user' ? 'You' : 'AI'}:</strong>{' '}
              <span>{msg.content}</span>
            </div>
          ))}
        </div>
      )}

      <form className="chat-input" onSubmit={handleSubmit}>
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="e.g., Add a section about pricing in KES"
          disabled={isLoading}
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isLoading || !message.trim()}
        >
          Send
        </button>
      </form>
    </div>
  );
}

export default ChatPanel;
