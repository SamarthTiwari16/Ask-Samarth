import { useEffect, useRef } from "react";

export default function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  isStreaming,
}) {
  const textareaRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && value.trim()) {
        onSend();
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isStreaming) {
      onStop();
    } else if (value.trim()) {
      onSend();
    }
  };

  const canSend = value.trim().length > 0;

  return (
    <div className="composer-wrapper">
      <form className="composer-form" onSubmit={handleSubmit}>
        <textarea
          ref={textareaRef}
          className="composer-textarea"
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about Samarth's projects, skills, education..."
          disabled={isStreaming}
          aria-label="Message input"
        />

        {isStreaming ? (
          <button
            type="submit"
            className="send-btn stop"
            title="Stop generating"
            aria-label="Stop generating"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <rect x="5" y="5" width="14" height="14" rx="2" />
            </svg>
          </button>
        ) : (
          <button
            type="submit"
            className="send-btn"
            disabled={!canSend}
            title="Send message"
            aria-label="Send message"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 19V5M5 12l7-7 7 7"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </form>

      <p className="composer-hint">
        Press <kbd>Enter</kbd> to send &middot; <kbd>Shift+Enter</kbd> for a new
        line &middot; Answers strictly from Samarth&apos;s verified profile.
      </p>
    </div>
  );
}
