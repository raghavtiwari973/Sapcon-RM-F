import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User as UserIcon, Building, Mail, Phone, Calendar, MessageSquare, Send } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import './LeadDetailsPage.css';

const LeadDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [lead, setLead] = useState(null);
  const [users, setUsers] = useState([]);
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [chatMessages, setChatMessages] = useState([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [replySubject, setReplySubject] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  
  const chatContainerRef = useRef(null);

  useEffect(() => {
    fetchLead();
    fetchUsers();
    fetchMessages();
    const intervalId = setInterval(fetchMessagesBackground, 2000);
    return () => clearInterval(intervalId);
  }, [id]);

  const fetchMessagesBackground = async () => {
    try {
      const res = await api.get(`/quotes/${id}/messages?_t=${Date.now()}`);
      setChatMessages(res.data.data.messages || []);
      
      const leadRes = await api.get(`/quotes/${id}?_t=${Date.now()}`);
      setLead(leadRes.data.data.quote);
    } catch (err) {
      console.error('Failed to auto-refresh chat:', err);
    }
  };

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatMessages, loadingChat]);

  const fetchLead = async () => {
    try {
      const res = await api.get(`/quotes/${id}`);
      const quoteData = res.data.data.quote;
      setLead(quoteData);
      setNotes(quoteData.internalNotes || '');
      setReplySubject(`Re: ${quoteData.recipient?.campaign?.subject || 'Inquiry'}`);
    } catch (err) {
      setError('Failed to load lead details');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data.data.users);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  };

  const fetchMessages = async () => {
    setLoadingChat(true);
    try {
      const res = await api.get(`/quotes/${id}/messages`);
      setChatMessages(res.data.data.messages || []);
    } catch (err) {
      console.error('Failed to load chat history', err);
    } finally {
      setLoadingChat(false);
    }
  };

  const handleAssign = async (userId) => {
    try {
      await api.put(`/quotes/${id}/status`, { assignedToId: userId || null });
      fetchLead();
      toast.success('Assignee updated');
    } catch (err) {
      toast.error('Failed to assign user');
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await api.put(`/quotes/${id}/status`, { internalNotes: notes });
      toast.success('Notes saved successfully');
    } catch (err) {
      toast.error('Failed to save notes');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyMessage.trim()) return;
    setSendingReply(true);
    try {
      await api.post(`/quotes/${id}/reply`, {
        subject: replySubject,
        message: replyMessage
      });
      setReplyMessage('');
      fetchMessages();
      toast.success('Reply sent');
    } catch (err) {
      toast.error('Failed to send reply');
    } finally {
      setSendingReply(false);
    }
  };

  const handleEndChat = async () => {
    if (!window.confirm('Are you sure you want to end this chat? This will close the lead and send a final thank you email to the customer.')) {
      return;
    }
    
    try {
      await api.post(`/quotes/${id}/end-chat`);
      fetchLead();
      fetchMessages();
      toast.success('Chat ended successfully');
    } catch (err) {
      toast.error('Failed to end chat');
    }
  };

  const handleReopenChat = async () => {
    if (!window.confirm('Are you sure you want to reopen this chat?')) {
      return;
    }
    
    try {
      await api.post(`/quotes/${id}/reopen-chat`);
      fetchLead();
      fetchMessages();
      toast.success('Chat reopened');
    } catch (err) {
      toast.error('Failed to reopen chat');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      handleSendReply();
    }
  };

  if (loading) return <div className="p-2">Loading lead details...</div>;
  if (error || !lead) return <div className="p-2 text-danger">{error || 'Lead not found'}</div>;

  return (
    <div className="lead-page-container fade-in">
      <div className="lead-page-header">
        <button className="btn-icon back-btn" onClick={() => navigate('/quotes')}>
          <ArrowLeft size={20} /> Back to Leads
        </button>
        <div className="header-titles">
          <h2>Lead Details: {lead.name}</h2>
          <p className="text-secondary">Manage customer inquiry and communication</p>
        </div>
      </div>

      <div className="lead-page-content">
        <div className="lead-left-column">
          <div className="card mb-2">
            <h3 className="card-title mb-1">Customer Information</h3>
            <div className="info-grid">
              <div className="info-row">
                <UserIcon size={16} className="text-secondary" />
                <span><strong>{lead.name}</strong></span>
              </div>
              <div className="info-row">
                <Building size={16} className="text-secondary" />
                <span>{lead.companyName || lead.recipient?.customer?.companyName || 'N/A'}</span>
              </div>
              <div className="info-row">
                <Mail size={16} className="text-secondary" />
                <span>{lead.email}</span>
              </div>
              <div className="info-row">
                <Phone size={16} className="text-secondary" />
                <span>{lead.phone}</span>
              </div>
              <div className="info-row">
                <Calendar size={16} className="text-secondary" />
                <span>{new Date(lead.createdAt).toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="card mb-2">
            <h3 className="card-title mb-1 flex items-center gap-1"><MessageSquare size={16}/> Initial Inquiry Message</h3>
            <div className="inquiry-message-box">
              {lead.message}
            </div>
          </div>

          <div className="card mb-2">
            <h3 className="card-title mb-1 flex items-center gap-1"><UserIcon size={16}/> Lead Assignment</h3>
            <select 
              className="input w-full" 
              value={lead.assignedToId || ''} 
              onChange={(e) => handleAssign(e.target.value)}
            >
              <option value="">-- Unassigned --</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>

          <div className="card mb-2">
            <h3 className="card-title mb-1">Internal Notes</h3>
            <textarea 
              className="input notes-input w-full"
              placeholder="Leave internal notes for the sales team..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <button 
              className="btn btn-primary mt-1 w-full" 
              onClick={handleSaveNotes}
              disabled={savingNotes}
            >
              {savingNotes ? 'Saving...' : 'Save Notes'}
            </button>
          </div>
        </div>

        <div className="lead-right-column">
          <div className="card chat-card">
            <div className="card-title chat-header flex items-center justify-between">
              <h3>Communication History</h3>
              {lead.status !== 'Closed' && (
                <button 
                  className="btn btn-sm text-red-600 border border-red-200 hover:bg-red-50 bg-white"
                  onClick={handleEndChat}
                >
                  End Chat
                </button>
              )}
            </div>
            
            <div className="chat-messages-container" ref={chatContainerRef}>
              <div className="chat-bubble left">
                <div className="chat-sender">{lead.name} (Customer)</div>
                <div className="chat-body">{lead.message}</div>
                <div className="chat-time">{new Date(lead.createdAt).toLocaleString()}</div>
              </div>

              {loadingChat && <div className="chat-loading">Loading history...</div>}

              {!loadingChat && chatMessages.map((msg, index) => (
                <div key={index} className={`chat-bubble ${msg.senderType === 'Staff' ? 'right' : 'left'}`}>
                  <div className="chat-sender">{msg.senderType === 'Staff' ? (msg.senderName || 'Sales Team') : lead.name}</div>
                  <div className="chat-body" dangerouslySetInnerHTML={{ __html: msg.body }}></div>
                  <div className="chat-time">{new Date(msg.createdAt).toLocaleString()}</div>
                </div>
              ))}
            </div>

            {lead.status === 'Closed' ? (
              <div className="p-4 text-center text-secondary bg-gray-50 border-t border-gray-200">
                <p className="mb-2">This conversation has been closed. No further replies can be sent.</p>
                <button 
                  className="btn btn-sm btn-primary"
                  onClick={handleReopenChat}
                >
                  Reopen Chat
                </button>
              </div>
            ) : (
              <div className="chat-reply-area">
                <input 
                  type="text" 
                  className="input w-full mb-1"
                  placeholder="Subject (e.g. Re: Inquiry)"
                  value={replySubject}
                  onChange={e => setReplySubject(e.target.value)}
                />
                <div className="reply-textarea-wrapper">
                  <textarea 
                    className="input chat-input w-full"
                    value={replyMessage}
                    onChange={e => setReplyMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type your reply to the customer..."
                  />
                  <button 
                    className="btn btn-primary send-reply-btn" 
                    onClick={handleSendReply}
                    disabled={sendingReply}
                  >
                    <Send size={20} className="send-icon" strokeWidth={2.5} />
                  </button>
                </div>
                <div className="text-xs text-secondary mt-1">
                  *Your professional signature will automatically be appended to this email if this is your first response.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeadDetailsPage;
