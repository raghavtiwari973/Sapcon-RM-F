import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, Bot, User, Sparkles, Trash2, Edit, Loader2 } from 'lucide-react';
import api from '../services/api';
import './Chat.css';

const Chat = () => {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState(() => {
    const saved = localStorage.getItem('sapcon_chat_sessions');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse chat sessions", e);
      }
    }

    // Migrate old single history if it exists
    const oldSaved = localStorage.getItem('sapcon_chat_history');
    if (oldSaved) {
      try {
        const oldMessages = JSON.parse(oldSaved);
        if (oldMessages.length > 1) {
          return [{
            id: Date.now().toString(),
            title: oldMessages[1].content.substring(0, 30) + '...',
            messages: oldMessages,
            updatedAt: Date.now()
          }];
        }
      } catch (e) { }
    }
    return [];
  });

  const [currentSessionId, setCurrentSessionId] = useState(
    sessions.length > 0 ? sessions[0].id : null
  );

  const [input, setInput] = useState('');
  const [loadingSessions, setLoadingSessions] = useState(new Set());
  const messagesEndRef = useRef(null);

  const currentSession = sessions.find(s => s.id === currentSessionId);
  const messages = currentSession ? currentSession.messages : [
    { role: 'assistant', content: 'Hello! I am the SAPCON AI Assistant. Ask me anything about our products, specifications, or applications.' }
  ];

  const isLoading = currentSessionId ? loadingSessions.has(currentSessionId) : false;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    localStorage.setItem('sapcon_chat_sessions', JSON.stringify(sessions));
    scrollToBottom();
  }, [sessions, currentSessionId]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = { role: 'user', content: input.trim() };
    const newMessages = [...messages, userMessage];

    let activeId = currentSessionId;
    let newSessions = [...sessions];

    if (!activeId) {
      activeId = Date.now().toString();
      const newSession = {
        id: activeId,
        title: input.trim().substring(0, 35) + (input.length > 35 ? '...' : ''),
        messages: newMessages,
        updatedAt: Date.now()
      };
      newSessions = [newSession, ...newSessions];
      setCurrentSessionId(activeId);
    } else {
      const sessionIndex = newSessions.findIndex(s => s.id === activeId);
      if (sessionIndex > -1) {
        newSessions[sessionIndex] = {
          ...newSessions[sessionIndex],
          messages: newMessages,
          updatedAt: Date.now()
        };
      }
    }

    setSessions(newSessions);
    setInput('');
    setLoadingSessions(prev => new Set(prev).add(activeId));

    try {
      const res = await api.post('/ai/chat', { messages: newMessages });

      setSessions(prev => prev.map(s => {
        if (s.id === activeId) {
          return {
            ...s,
            messages: [...newMessages, { role: 'assistant', content: res.data.success ? res.data.response : 'Sorry, I encountered an error. Please try again.' }],
            updatedAt: Date.now()
          };
        }
        return s;
      }));
    } catch (error) {
      setSessions(prev => prev.map(s => {
        if (s.id === activeId) {
          return {
            ...s,
            messages: [...newMessages, { role: 'assistant', content: 'Connection error. Make sure the backend server is running.' }],
            updatedAt: Date.now()
          };
        }
        return s;
      }));
    } finally {
      setLoadingSessions(prev => {
        const next = new Set(prev);
        next.delete(activeId);
        return next;
      });
    }
  };

  const deleteSession = (e, id) => {
    e.stopPropagation();
    const updated = sessions.filter(s => s.id !== id);
    setSessions(updated);
    if (currentSessionId === id) {
      setCurrentSessionId(updated.length > 0 ? updated[0].id : null);
    }
  };

  return (
    <div className="chat-page animate-fade-in">
      <div className="chat-history-sidebar">
        <button className="new-chat-btn" onClick={() => setCurrentSessionId(null)}>
          <Edit size={16} /> New chat
        </button>
        <div className="chat-history-list">
          <div className="chat-history-title">Recents</div>
          {sessions.map(s => (
            <div
              key={s.id}
              className={`history-item ${s.id === currentSessionId ? 'active' : ''}`}
              onClick={() => setCurrentSessionId(s.id)}
            >
              <span>{s.title}</span>
              {loadingSessions.has(s.id) && <Loader2 size={14} className="sidebar-spinner" />}
              <Trash2 size={25} className="history-item-delete" onClick={(e) => deleteSession(e, s.id)} />
            </div>
          ))}
        </div>
      </div>

      <div className="chat-container">
        <div className="chat-messages">
          <div className="chat-thread">
            {messages.length === 1 && (
              <div className="chat-empty-state">
                <h1>SAPCON AI Assistant</h1>
                <p>What can I help with?</p>
              </div>
            )}

            {messages.length > 1 && messages.map((msg, idx) => {
              if (idx === 0) return null;
              return (
                <div key={idx} className={`chat-message-row ${msg.role}`}>
                  <div className="chat-message-content">
                    <div className="chat-avatar">
                      {msg.role === 'assistant' ? <Bot size={20} /> : <User size={20} />}
                    </div>
                    <div className="chat-text">
                      {msg.content.split('\n').map((line, i) => {
                        // Check if line contains a product code tag
                        const codeMatch = line.match(/\[PRODUCT_CODE:\s*([^\]]+)\]/);
                        if (codeMatch) {
                          const productCode = codeMatch[1];
                          const cleanLine = line.replace(codeMatch[0], '').trim();
                          return (
                            <span key={i}>
                              {cleanLine}
                              <br/>
                              <button 
                                className="chat-quick-action-btn"
                                onClick={() => navigate('/products', { state: { search: productCode } })}
                              >
                                View {productCode} Details &rarr;
                              </button>
                              <br/>
                            </span>
                          );
                        }
                        return <span key={i}>{line}<br/></span>;
                      })}
                    </div>
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="chat-message-row assistant">
                <div className="chat-message-content">
                  <div className="chat-avatar"><Bot size={20} /></div>
                  <div className="chat-text loading-text">
                    <span className="dot"></span>
                    <span className="dot"></span>
                    <span className="dot"></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} className="scroll-anchor" />
          </div>
        </div>

        <div className="chat-input-wrapper">
          <form className="chat-input-area" onSubmit={handleSend}>
            <div className="chat-input-top">
              <input
                type="text"
                placeholder="Ask about Level Transmitters, Cement industry applications..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isLoading}
              />
              <button type="submit" disabled={!input.trim() || isLoading} className="chat-send-btn">
                <Send size={18} />
              </button>
            </div>
            <div className="chat-input-bottom">
              <div className="chat-input-tool">
                <Sparkles size={14} /> Pro Search
              </div>
              <div className="chat-input-tool">
                Product Catalog
              </div>
            </div>
          </form>
          <div className="chat-footer">SAPCON AI can make mistakes. Verify important information.</div>
        </div>
      </div>
    </div>
  );
};

export default Chat;
