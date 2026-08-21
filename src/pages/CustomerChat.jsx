import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Send, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import './CustomerChat.css';

const CustomerChat = () => {
  const { token } = useParams();
  
  const [quote, setQuote] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [replyMessage, setReplyMessage] = useState('');
  const [sending, setSending] = useState(false);
  
  const chatContainerRef = useRef(null);

  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  const verifyAndLoadChat = React.useCallback(async () => {
    try {
      const res = await axios.get(`${apiBase}/api/v1/customer-chat/verify?token=${token}&_t=${Date.now()}`);
      const data = res.data.data.quote;
      setQuote(data);
      setMessages(data.messages || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired chat link');
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  const fetchMessagesBackground = React.useCallback(async () => {
    try {
      const res = await axios.get(`${apiBase}/api/v1/customer-chat/verify?token=${token}&_t=${Date.now()}`);
      const data = res.data.data.quote;
      setQuote(data);
      setMessages(data.messages || []);
    } catch (err) {
      console.error('Failed to auto-refresh chat:', err);
    }
  }, [apiBase, token]);

  useEffect(() => {
    verifyAndLoadChat();
    const intervalId = setInterval(fetchMessagesBackground, 2000);
    return () => clearInterval(intervalId);
  }, [token, verifyAndLoadChat, fetchMessagesBackground]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, loading]);


  const handleSendMessage = async () => {
    if (!replyMessage.trim()) return;
    setSending(true);
    
    try {
      await axios.post(`${apiBase}/api/v1/customer-chat/send`, {
        token,
        message: replyMessage
      });
      
      // Optimistically add the message to the UI
      setMessages(prev => [...prev, {
        senderType: 'Customer',
        body: replyMessage,
        createdAt: new Date().toISOString()
      }]);
      setReplyMessage('');
      toast.success('Message sent!');
    } catch {
      toast.error('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="customer-chat-container flex-center">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error || !quote) {
    return (
      <div className="customer-chat-container flex-center">
        <div className="error-card">
          <AlertCircle size={48} className="error-icon" />
          <h2>Cannot Load Chat</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="customer-chat-container">
      <div className="chat-header-bar">
        <div className="company-logo">
          <img src="/sapcon_logo.png" alt="Sapcon Logo" style={{ width: '48px', height: '36px', objectFit: 'contain' }} />
          <span style={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}>SAPCON INSTRUMENTS</span>
        </div>
        <div className="header-details">
          Support Chat for <strong>{quote.name}</strong>
          {quote.assignedTo?.name && (
            <span style={{ marginLeft: '12px', paddingLeft: '12px', borderLeft: '1px solid #d1d5db', color: '#6b7280' }}>
              Assigned to: <strong>{quote.assignedTo.name}</strong>
            </span>
          )}
        </div>
      </div>

      <div className="chat-area" ref={chatContainerRef}>
        <div className="chat-container-inner">
          <div className="chat-bubble right">
            <div className="chat-sender">You (Customer)</div>
            <div className="chat-body">{quote.message}</div>
            <div className="chat-time">{new Date(quote.createdAt).toLocaleString()}</div>
          </div>

          {messages.map((msg, index) => (
            <div key={index} className={`chat-bubble ${msg.senderType === 'Customer' ? 'right' : 'left'}`}>
              <div className="chat-sender">
                {msg.senderType === 'Customer' ? 'You' : (msg.senderName || quote.assignedTo?.name || 'Sapcon Team')}
              </div>
              <div className="chat-body" dangerouslySetInnerHTML={{ __html: msg.body }}></div>
              <div className="chat-time">{new Date(msg.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="chat-input-area">
        <div className="input-wrapper">
          <textarea 
            className="chat-input-field"
            placeholder="Type your message here..."
            value={replyMessage}
            onChange={e => setReplyMessage(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
          />
          <button 
            className="send-btn" 
            onClick={handleSendMessage}
            disabled={sending || !replyMessage.trim()}
          >
            <Send size={18} />
          </button>
        </div>
        <p className="input-hint">Press Enter to send, Shift+Enter for new line.</p>
      </div>
    </div>
  );
};

export default CustomerChat;
