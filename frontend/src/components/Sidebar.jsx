export default function Sidebar({
  conversations,
  activeId,
  isOpen,
  onSelect,
  onNewChat,
  onDelete,
  onToggle,
}) {
  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onToggle} />}

      <aside className={`sidebar ${isOpen ? "open" : "closed"}`}>
        <div className="sidebar-top">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggle}
            title="Close sidebar"
            aria-label="Close sidebar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <rect
                x="3"
                y="4"
                width="18"
                height="16"
                rx="3"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="M9 4v16"
                stroke="currentColor"
                strokeWidth="1.8"
              />
            </svg>
          </button>

          <button
            type="button"
            className="new-chat-btn"
            onClick={onNewChat}
            title="New chat"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span>New chat</span>
          </button>
        </div>

        <div className="sidebar-section-label">Conversations</div>

        <nav className="history-list" aria-label="Conversation history">
          {conversations.length === 0 ? (
            <p className="history-empty">No conversations yet.</p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                className={`history-item ${conv.id === activeId ? "active" : ""}`}
              >
                <button
                  type="button"
                  className="history-select"
                  onClick={() => onSelect(conv.id)}
                  title={conv.title}
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="history-icon"
                  >
                    <path
                      d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className="history-title">{conv.title}</span>
                </button>

                <button
                  type="button"
                  className="history-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(conv.id);
                  }}
                  title="Delete conversation"
                  aria-label={`Delete ${conv.title}`}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M3 6h18M8 6V4h8v2m-9 0v14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V6"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            ))
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="candidate-avatar">ST</div>
          <div className="candidate-meta">
            <div className="candidate-name">Samarth Tiwari</div>
            <div className="candidate-role">AI Portfolio Assistant</div>
          </div>
        </div>
      </aside>
    </>
  );
}
