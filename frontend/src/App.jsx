import { useEffect, useRef, useState } from "react";
import Sidebar from "./components/Sidebar.jsx";
import ChatMessage from "./components/ChatMessage.jsx";
import ChatInput from "./components/ChatInput.jsx";
import JobMatchView from "./components/JobMatchView.jsx";
import { streamChatResponse } from "./api/chat.js";
import "./App.css";

const STORAGE_KEY = "portfolio_ai_conversations_v1";
const THEME_KEY = "portfolio_ai_theme_v1";

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

const STARTER_PROMPTS = [
  "Tell me about this candidate.",
  "What AI & Cloud projects has Samarth built?",
  "What are his technical skills and certifications?",
  "Tell me about his education and hackathon achievements.",
];

function createConversation() {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    title: "New chat",
    messages: [],
    createdAt: Date.now(),
  };
}

function loadConversations() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [createConversation()];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [createConversation()];
  } catch {
    return [createConversation()];
  }
}

function formatTitle(text) {
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length > 36 ? `${clean.slice(0, 36)}...` : clean;
}

export default function App() {
  const [conversations, setConversations] = useState(loadConversations);
  const [activeId, setActiveId] = useState(() => conversations[0]?.id ?? null);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeMode, setActiveMode] = useState("chat");
  const [theme, setTheme] = useState(loadTheme);
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 768);

  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? conversations[0];

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // Ignore storage quota errors
    }
  }, [conversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: isStreaming ? "auto" : "smooth",
    });
  }, [activeConversation?.messages, isStreaming]);

  const handleNewChat = () => {
    if (isStreaming) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
    }

    setActiveMode("chat");

    if (activeConversation && activeConversation.messages.length === 0) {
      return;
    }

    const fresh = createConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setInput("");
    if (window.innerWidth <= 768) setSidebarOpen(false);
  };

  const handleSelectConversation = (id) => {
    if (isStreaming) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
    }
    setActiveMode("chat");
    setActiveId(id);
    if (window.innerWidth <= 768) setSidebarOpen(false);
  };

  const handleDeleteConversation = (id) => {
    if (id === activeConversation?.id && isStreaming) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
    }

    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fresh = createConversation();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === activeConversation?.id) {
        setActiveId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
  };

  const handleClearChat = () => {
    if (!activeConversation || activeConversation.messages.length === 0) return;
    if (isStreaming) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
    }
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === activeConversation.id
          ? { ...conv, title: "New chat", messages: [] }
          : conv
      )
    );
  };

  const sendMessage = async (promptText) => {
    const question = (promptText ?? input).trim();
    if (!question || isStreaming) return;

    const targetId = activeConversation?.id;
    if (!targetId) return;

    const userMsg = { id: `u-${Date.now()}`, role: "user", content: question };
    const assistantMsgId = `a-${Date.now() + 1}`;
    const assistantMsg = { id: assistantMsgId, role: "assistant", content: "" };

    const historyToSend = [...activeConversation.messages, userMsg]
      .filter((msg) => msg.content.trim() !== "")
      .map(({ role, content }) => ({ role, content }));

    setInput("");
    setIsStreaming(true);

    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== targetId) return conv;
        const isFirstMessage = conv.messages.length === 0;
        return {
          ...conv,
          title: isFirstMessage ? formatTitle(question) : conv.title,
          messages: [...conv.messages, userMsg, assistantMsg],
        };
      })
    );

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamChatResponse(historyToSend, {
        signal: controller.signal,
        onChunk: (chunk) => {
          setConversations((prev) =>
            prev.map((conv) => {
              if (conv.id !== targetId) return conv;
              return {
                ...conv,
                messages: conv.messages.map((msg) =>
                  msg.id === assistantMsgId
                    ? { ...msg, content: msg.content + chunk }
                    : msg
                ),
              };
            })
          );
        },
      });
    } catch (error) {
      if (error.name !== "AbortError") {
        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.id !== targetId) return conv;
            return {
              ...conv,
              messages: conv.messages.map((msg) =>
                msg.id === assistantMsgId
                  ? {
                    ...msg,
                    content:
                      msg.content ||
                      "Sorry, something went wrong while generating a response.",
                  }
                  : msg
              ),
            };
          })
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
  };

  const messages = activeConversation?.messages ?? [];

  return (
    <div className="app-shell">
      <Sidebar
        conversations={conversations}
        activeId={activeConversation?.id}
        isOpen={sidebarOpen}
        onSelect={handleSelectConversation}
        onNewChat={handleNewChat}
        onDelete={handleDeleteConversation}
        onToggle={() => setSidebarOpen((open) => !open)}
      />

      <main className="chat-main">
        <header className="chat-header">
          <div className="header-left">
            {!sidebarOpen && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSidebarOpen(true)}
                title="Open sidebar"
                aria-label="Open sidebar"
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
            )}

            <div className="header-title">
              <span>Samarth Tiwari</span>
              <span className="header-badge">AI Representative</span>
            </div>
          </div>

          <div className="header-actions">
            <div className="mode-toggle" role="tablist" aria-label="Workspace mode">
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === "chat"}
                className={`mode-btn ${activeMode === "chat" ? "active" : ""}`}
                onClick={() => setActiveMode("chat")}
              >
                Chat
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === "jd-match"}
                className={`mode-btn ${activeMode === "jd-match" ? "active" : ""}`}
                onClick={() => setActiveMode("jd-match")}
              >
                JD Match
              </button>
            </div>

            {activeMode === "chat" && (
              <button
                type="button"
                className="header-clear-btn"
                onClick={handleClearChat}
                disabled={messages.length === 0}
                title="Clear current chat"
                aria-label="Clear current chat"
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
                <span className="btn-label">Clear</span>
              </button>
            )}

            <button
              type="button"
              className="header-new-btn"
              onClick={handleNewChat}
              title="Start a new conversation"
              aria-label="Start a new conversation"
            >
              <span>+</span>
              <span className="btn-label"> New chat</span>
            </button>

            <button
              type="button"
              className="icon-btn theme-btn"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              title={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
            >
              {theme === "dark" ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle
                    cx="12"
                    cy="12"
                    r="4"
                    stroke="currentColor"
                    strokeWidth="1.9"
                  />
                  <path
                    d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </div>
        </header>

        {activeMode === "jd-match" ? (
          <JobMatchView />
        ) : (
          <>
            <section className="chat-scroll-area" aria-live="polite">
              {messages.length === 0 ? (
                <div className="welcome-screen">
                  <div className="welcome-badge">AI Portfolio</div>
                  <h1>Ask anything about Samarth Tiwari</h1>
                  <p className="welcome-subtitle">
                    I&apos;m Samarth&apos;s AI representative. Ask about his
                    projects, technical skills, education, certifications, or
                    achievements.
                  </p>

                  <div className="starter-grid">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="starter-card"
                        onClick={() => sendMessage(prompt)}
                      >
                        <span>{prompt}</span>
                        <span className="starter-arrow">→</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="messages-container">
                  {messages.map((msg, idx) => {
                    const isLastAssistant =
                      isStreaming &&
                      idx === messages.length - 1 &&
                      msg.role === "assistant";
                    return (
                      <ChatMessage
                        key={msg.id}
                        message={msg}
                        isStreaming={isLastAssistant}
                      />
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </section>

            <ChatInput
              value={input}
              onChange={setInput}
              onSend={() => sendMessage()}
              onStop={handleStop}
              isStreaming={isStreaming}
            />
          </>
        )}
      </main>
    </div>
  );
}
