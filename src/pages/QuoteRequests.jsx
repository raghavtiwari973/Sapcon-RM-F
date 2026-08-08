import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Briefcase, Search, Filter, Phone, Mail, Clock, CheckCircle, 
  HelpCircle, ChevronDown, MessageSquare
} from 'lucide-react';
import './QuoteRequests.css';

const QuoteRequests = () => {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  useEffect(() => {
    fetchQuotes();
  }, []);

  const fetchQuotes = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const res = await axios.get(`${apiBase}/api/v1/quotes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setQuotes(res.data.data.quotes || []);
    } catch (err) {
      alert('Failed to fetch quote requests');
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${apiBase}/api/v1/quotes/${id}/status`, 
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` }}
      );
      setQuotes(quotes.map(q => q.id === id ? { ...q, status: newStatus } : q));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'New': return <span className="badge badge-warning"><HelpCircle size={14} /> New</span>;
      case 'In Progress': return <span className="badge badge-info"><Clock size={14} /> In Progress</span>;
      case 'Closed': return <span className="badge badge-success"><CheckCircle size={14} /> Closed</span>;
      default: return <span className="badge">{status}</span>;
    }
  };

  const filteredQuotes = quotes.filter(q => {
    const matchesSearch = 
      q.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      q.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.recipient?.customer?.companyName?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'All' || q.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="quote-requests-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Leads & Quote Requests</h1>
          <p className="text-secondary">Manage incoming inquiries from email campaigns.</p>
        </div>
      </div>

      <div className="card filters-card">
        <div className="search-box">
          <Search size={18} className="text-secondary" />
          <input 
            type="text" 
            placeholder="Search by name, email, or company..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input"
          />
        </div>
        
        <div className="filter-group">
          <Filter size={18} className="text-secondary" />
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input"
          >
            <option value="All">All Statuses</option>
            <option value="New">New</option>
            <option value="In Progress">In Progress</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="table-loading">
            <div className="spinner"></div>
            <p>Loading leads...</p>
          </div>
        ) : filteredQuotes.length === 0 ? (
          <div className="empty-state" style={{ padding: '3rem', textAlign: 'center' }}>
            <Briefcase size={48} className="text-secondary" style={{ marginBottom: '1rem', opacity: 0.5 }} />
            <h3>No quote requests found</h3>
            <p className="text-secondary">When customers submit the quote form, they will appear here.</p>
          </div>
        ) : (
          <table>
            <thead>
                <tr>
                  <th>Customer Info</th>
                  <th>Contact Details</th>
                  <th>Campaign Source</th>
                  <th>Inquiry Message</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuotes.map(quote => (
                  <tr key={quote.id}>
                    <td>
                      <div className="td-strong">{quote.companyName || quote.recipient?.customer?.companyName || 'Unknown Company'}</div>
                      <div className="text-sm text-secondary">{quote.name}</div>
                    </td>
                    <td>
                      <div className="contact-info-row">
                        <Mail size={14} className="text-secondary" /> {quote.email}
                      </div>
                      <div className="contact-info-row mt-1">
                        <Phone size={14} className="text-secondary" /> {quote.phone}
                      </div>
                    </td>
                    <td>
                      <div className="text-sm font-medium">
                        {quote.source ? (
                          <span className="badge badge-info">{quote.source}</span>
                        ) : (
                          quote.recipient?.campaign?.subject || 'N/A'
                        )}
                      </div>
                    </td>
                    <td className="msg-cell">
                      <MessageSquare size={14} className="text-secondary" />
                      <span className="msg-preview" title={quote.message}>{quote.message}</span>
                    </td>
                    <td>
                      <div className="text-sm">{new Date(quote.createdAt).toLocaleDateString()}</div>
                      <div className="text-xs text-secondary">{new Date(quote.createdAt).toLocaleTimeString()}</div>
                    </td>
                    <td>{getStatusBadge(quote.status)}</td>
                    <td>
                      <div className="status-dropdown">
                        <select 
                          className="input select-sm" 
                          value={quote.status}
                          onChange={(e) => updateStatus(quote.id, e.target.value)}
                        >
                          <option value="New">Mark New</option>
                          <option value="In Progress">Mark In Progress</option>
                          <option value="Closed">Mark Closed</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default QuoteRequests;
