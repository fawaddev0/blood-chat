"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Message {
    role: "user" | "assistant";
    content: string;
}

interface GeminiFileRef {
    name: string;
    uri: string;
    mimeType: string;
}

export default function ChatPanel({ id, isActive = true }: { id: string, isActive?: boolean }) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [geminiFiles, setGeminiFiles] = useState<GeminiFileRef[]>([]);
    const [agents, setAgents] = useState<string[]>([]);
    const [initStatus, setInitStatus] = useState<"loading" | "ready" | "error">("loading");
    const [initError, setInitError] = useState("");
    const [showAllFiles, setShowAllFiles] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, []);

    useEffect(() => {
        if (isActive) {
            scrollToBottom();
            setTimeout(() => inputRef.current?.focus(), 50);
        }
    }, [messages, scrollToBottom, isActive]);

    // Upload files to Gemini on component mount
    useEffect(() => {
        async function initFiles() {
            try {
                setInitStatus("loading");
                const res = await fetch("/api/chat/init", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id }),
                });
                const data = await res.json();
                if (data.error) {
                    setInitError(data.error);
                    setInitStatus("error");
                } else {
                    setGeminiFiles(data.files || []);
                    setAgents(data.agents || []);
                    setInitStatus("ready");
                }
            } catch {
                setInitError("Failed to initialize files");
                setInitStatus("error");
            }
        }
        if (id) initFiles();
    }, [id]);

    const sendMessage = async () => {
        const trimmed = input.trim();
        if (!trimmed || isLoading || initStatus !== "ready") return;

        const userMessage: Message = { role: "user", content: trimmed };
        const newMessages = [...messages, userMessage];
        setMessages(newMessages);
        setInput("");
        setIsLoading(true);

        // Add placeholder assistant message
        setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: newMessages,
                    geminiFiles,
                    agents,
                }),
            });

            if (!res.ok) {
                const errBody = await res.json().catch(() => null);
                throw new Error(errBody?.error || "Failed to get response");
            }

            const reader = res.body?.getReader();
            const decoder = new TextDecoder();
            if (!reader) throw new Error("No reader available");

            let accumulated = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split("\n");

                for (const line of lines) {
                    if (line.startsWith("data: ")) {
                        const data = line.slice(6);
                        if (data === "[DONE]") break;
                        try {
                            const parsed = JSON.parse(data);
                            if (parsed.text) {
                                accumulated += parsed.text;
                                setMessages((prev) => {
                                    const updated = [...prev];
                                    updated[updated.length - 1] = {
                                        role: "assistant",
                                        content: accumulated,
                                    };
                                    return updated;
                                });
                            }
                        } catch {
                            // ignore incomplete chunks
                        }
                    }
                }
            }
        } catch (error) {
            const msg = error instanceof Error ? error.message : "Something went wrong. Please try again.";
            console.error("Send error:", error);
            setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = {
                    role: "assistant",
                    content: msg,
                };
                return updated;
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    // Auto-resize textarea
    useEffect(() => {
        if (inputRef.current) {
            inputRef.current.style.height = "auto";
            inputRef.current.style.height =
                Math.min(inputRef.current.scrollHeight, 160) + "px";
        }
    }, [input]);

    const statusText = () => {
        if (initStatus === "loading") return "Uploading files to AI...";
        if (initStatus === "error") return initError;
        return `${geminiFiles.length} file${geminiFiles.length !== 1 ? "s" : ""} ready`;
    };

    return (
        <div className="chat-container">
            {/* Header */}
            <header className="chat-header">
                <div className="header-content">
                    <div className="header-left">
                        <div className="header-icon">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="header-title">Report Assistant</h1>
                            <p className="header-subtitle">{statusText()}</p>
                        </div>
                    </div>
                    {geminiFiles.length > 0 && (
                        <div>
                            <div className="file-badges" style={!showAllFiles ? { maxHeight: 84, overflow: "hidden" } : undefined}>
                                {geminiFiles.map((file) => (
                                    <span key={file.name} className="file-badge">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                            <polyline points="14 2 14 8 20 8" />
                                        </svg>
                                        {file.name}
                                    </span>
                                ))}
                            </div>
                            {geminiFiles.length > 6 && (
                                <button
                                    className="show-more-btn"
                                    onClick={() => setShowAllFiles(!showAllFiles)}
                                >
                                    {showAllFiles ? "See less" : `See all ${geminiFiles.length} files`}
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </header>

            {/* Messages Area */}
            <main className="messages-area">
                {messages.length === 0 && initStatus !== "loading" && (
                    <div className="empty-state">
                        <div className="empty-icon">
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                                <line x1="12" y1="17" x2="12.01" y2="17" />
                            </svg>
                        </div>
                        <h2 className="empty-title">Ask about your reports</h2>
                        <p className="empty-subtitle">
                            {geminiFiles.length > 0
                                ? `${geminiFiles.length} file${geminiFiles.length !== 1 ? "s" : ""} loaded. Ask me anything about your health reports.`
                                : "No reports found for this session."}
                        </p>
                        {geminiFiles.length > 0 && (
                            <div className="suggestion-chips">
                                <button onClick={() => setInput("Summarize all the reports")} className="chip">
                                    Summarize reports
                                </button>
                                <button onClick={() => setInput("What are the key health findings?")} className="chip">
                                    Key findings
                                </button>
                                <button onClick={() => setInput("Are there any areas of concern?")} className="chip">
                                    Areas of concern
                                </button>
                                <button onClick={() => setInput("What lifestyle changes are recommended?")} className="chip">
                                    Recommendations
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {initStatus === "loading" && messages.length === 0 && (
                    <div className="empty-state">
                        <div className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} />
                        <p className="empty-subtitle" style={{ marginTop: 16 }}>
                            Uploading files to AI — this may take a moment...
                        </p>
                    </div>
                )}

                {messages.map((msg, i) => (
                    <div
                        key={i}
                        className={`message-row ${msg.role === "user" ? "user-row" : "assistant-row"}`}
                    >
                        {msg.role === "assistant" && (
                            <div className="avatar assistant-avatar">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                                </svg>
                            </div>
                        )}
                        <div
                            className={`message-bubble ${msg.role === "user" ? "user-bubble" : "assistant-bubble"
                                }`}
                        >
                            {msg.role === "assistant" && msg.content === "" && isLoading ? (
                                <div className="typing-indicator">
                                    <span></span>
                                    <span></span>
                                    <span></span>
                                </div>
                            ) : (
                                <div className="message-content" dangerouslySetInnerHTML={{ __html: formatMarkdown(msg.content) }} />
                            )}
                        </div>
                        {msg.role === "user" && (
                            <div className="avatar user-avatar">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                    <circle cx="12" cy="7" r="4" />
                                </svg>
                            </div>
                        )}
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </main>

            {/* Input Area */}
            <footer className="input-area">
                <div className="input-container">
                    <textarea
                        ref={inputRef}
                        className="chat-input"
                        placeholder={initStatus === "ready" ? "Ask a question about your reports..." : "Waiting for files to upload..."}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        rows={1}
                        disabled={isLoading || initStatus !== "ready"}
                    />
                    <button
                        className="send-button"
                        onClick={sendMessage}
                        disabled={!input.trim() || isLoading || initStatus !== "ready"}
                        aria-label="Send message"
                    >
                        {isLoading ? (
                            <div className="spinner" />
                        ) : (
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="22" y1="2" x2="11" y2="13" />
                                <polygon points="22 2 15 22 11 13 2 9 22 2" />
                            </svg>
                        )}
                    </button>
                </div>
                <p className="input-hint">
                    Press Enter to send, Shift+Enter for new line
                </p>
            </footer>
        </div>
    );
}

// Simple markdown formatter
function formatMarkdown(text: string): string {
    if (!text) return "";

    return text
        // Code blocks
        .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre class="code-block"><code>$2</code></pre>')
        // Inline code
        .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
        // Bold
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        // Italic
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        // Headings
        .replace(/^### (.+)$/gm, '<h3 class="md-h3">$1</h3>')
        .replace(/^## (.+)$/gm, '<h2 class="md-h2">$1</h2>')
        .replace(/^# (.+)$/gm, '<h1 class="md-h1">$1</h1>')
        // Lists
        .replace(/^- (.+)$/gm, '<li class="md-li">$1</li>')
        .replace(/(<li.*<\/li>\n?)+/g, '<ul class="md-ul">$&</ul>')
        // Numbered lists
        .replace(/^\d+\. (.+)$/gm, '<li class="md-li">$1</li>')
        // Line breaks
        .replace(/\n\n/g, "<br /><br />")
        .replace(/\n/g, "<br />");
}
