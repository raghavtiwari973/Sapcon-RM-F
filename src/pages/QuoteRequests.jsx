import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
  Briefcase, Search, Filter, Phone, Mail, Clock, CheckCircle, 
  HelpCircle, ChevronDown, MessageSquare, List, Layout, Download
} from 'lucide-react';
import './QuoteRequests.css';

const QuoteRequests = () => {
  const [quotes, setQuotes] = useState([]);
  const [users, setUsers] = useState([]); // Sales reps
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'board'
  
  const navigate = useNavigate();

  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  useEffect(() => {
    fetchQuotes();
    fetchUsers();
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

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${apiBase}/api/v1/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(res.data.data.users || []);
    } catch (err) {
      console.error('Failed to fetch users (might not have permission, which is fine)');
    }
  };

  const handleUpdateQuoteLocal = (id, updates) => {
    setQuotes(quotes.map(q => q.id === id ? { ...q, ...updates } : q));
  };

  const updateStatus = async (id, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${apiBase}/api/v1/quotes/${id}/status`, 
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` }}
      );
      handleUpdateQuoteLocal(id, { status: newStatus });
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  const exportToCSV = () => {
    if (quotes.length === 0) return;
    const headers = ['ID', 'Date', 'Customer Name', 'Company', 'Email', 'Phone', 'Status', 'Assigned To'];
    const csvContent = [
      headers.join(','),
      ...quotes.map(q => [
        q.id,
        new Date(q.createdAt).toLocaleDateString(),
        `"${q.name}"`,
        `"${q.companyName || q.recipient?.customer?.companyName || ''}"`,
        `"${q.email}"`,
        `"${q.phone}"`,
        q.status,
        `"${q.assignedTo?.name || 'Unassigned'}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `leads_export_${new Date().getTime()}.csv`;
    link.click();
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
    const term = searchTerm.toLowerCase();
    const dateStr = new Date(q.createdAt).toLocaleDateString().toLowerCase();

    const matchesSearch = 
      q.name?.toLowerCase().includes(term) || 
      q.email?.toLowerCase().includes(term) ||
      q.phone?.toLowerCase().includes(term) ||
      (q.companyName || q.recipient?.customer?.companyName || '')?.toLowerCase().includes(term) ||
      (q.source || q.recipient?.campaign?.subject || '')?.toLowerCase().includes(term) ||
      (q.assignedTo?.name || 'Unassigned')?.toLowerCase().includes(term) ||
      q.status?.toLowerCase().includes(term) ||
      dateStr.includes(term);
    
    const matchesStatus = statusFilter === 'All' || q.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const newLeads = filteredQuotes.filter(q => q.status === 'New');
  const inProgressLeads = filteredQuotes.filter(q => q.status === 'In Progress');
  const closedLeads = filteredQuotes.filter(q => q.status === 'Closed');

  const KanbanColumn = ({ title, leads, status }) => (
    <div className="kanban-col">
      <div className={`kanban-header kanban-${status.toLowerCase().replace(' ', '-')}`}>
        <h3>{title} <span className="count">{leads.length}</span></h3>
      </div>
      <div className="kanban-cards">
        {leads.map(lead => (
          <div className="kanban-card card" key={lead.id} onClick={() => navigate(`/quotes/${lead.id}`)}>
            <div className="kanban-card-top">
              <span className="text-sm font-medium">{lead.companyName || lead.recipient?.customer?.companyName || 'Unknown Company'}</span>
              <span className="text-xs text-secondary">{new Date(lead.createdAt).toLocaleDateString()}</span>
            </div>
            <h4>{lead.name}</h4>
            <div className="kanban-contact">
              <span title={lead.email}><Mail size={12}/> {lead.email}</span>
            </div>
            {lead.assignedTo && (
              <div className="kanban-assigned mt-1">
                <span className="badge badge-gray" style={{ fontSize: '0.7rem' }}>
                  Assignee: {lead.assignedTo.name}
                </span>
              </div>
            )}
            <div className="kanban-actions mt-1" onClick={e => e.stopPropagation()}>
              <select 
                className="input select-sm w-full" 
                value={lead.status}
                onChange={(e) => updateStatus(lead.id, e.target.value)}
              >
                <option value="New">Move to New</option>
                <option value="In Progress">Move to In Progress</option>
                <option value="Closed">Move to Closed</option>
              </select>
            </div>
          </div>
        ))}
        {leads.length === 0 && <div className="kanban-empty">No leads here</div>}
      </div>
    </div>
  );

  return (
    <div className="quote-requests-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Leads & Quote Requests</h1>
          <p className="text-secondary">Manage incoming inquiries from email campaigns.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={exportToCSV}>
            <Download size={16} /> Export CSV
          </button>
          <div className="view-toggle">
            <button 
              className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="List View"
            ><List size={18} /></button>
            <button 
              className={`toggle-btn ${viewMode === 'board' ? 'active' : ''}`}
              onClick={() => setViewMode('board')}
              title="Board View"
            ><Layout size={18} /></button>
          </div>
        </div>
      </div>

      <div className="card filters-card mb-2">
        <div className="search-box">
          <Search size={18} className="text-secondary" />
          <input 
            type="text" 
            placeholder="Search by name, email, company, source, status, date..." 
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

      {loading ? (
        <div className="table-loading card">
          <div className="spinner"></div>
          <p>Loading leads...</p>
        </div>
      ) : filteredQuotes.length === 0 ? (
        <div className="empty-state card" style={{ padding: '3rem', textAlign: 'center' }}>
          <Briefcase size={48} className="text-secondary" style={{ marginBottom: '1rem', opacity: 0.5 }} />
          <h3>No quote requests found</h3>
          <p className="text-secondary">Try adjusting your search or filter.</p>
        </div>
      ) : viewMode === 'board' ? (
        <div className="kanban-board">
          <KanbanColumn title="New" leads={newLeads} status="New" />
          <KanbanColumn title="In Progress" leads={inProgressLeads} status="In Progress" />
          <KanbanColumn title="Closed" leads={closedLeads} status="Closed" />
        </div>
      ) : (
        <div className="table-container card">
          <table>
            <thead>
                <tr>
                  <th>Customer Info</th>
                  <th>Contact Details</th>
                  <th>Campaign Source</th>
                  <th>Assigned To</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuotes.map(quote => (
                  <tr key={quote.id} onClick={() => navigate(`/quotes/${quote.id}`)} style={{ cursor: 'pointer' }} className="table-row-hover">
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
                    <td>
                      <span className="text-sm">
                        {quote.assignedTo?.name || <span className="text-secondary">Unassigned</span>}
                      </span>
                    </td>
                    <td>
                      <div className="text-sm">{new Date(quote.createdAt).toLocaleDateString()}</div>
                      <div className="text-xs text-secondary">{new Date(quote.createdAt).toLocaleTimeString()}</div>
                    </td>
                    <td>{getStatusBadge(quote.status)}</td>
                    <td onClick={e => e.stopPropagation()}>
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
        </div>
      )}

    </div>
  );
};

export default QuoteRequests;
