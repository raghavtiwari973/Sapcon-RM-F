import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Plus, Search, Filter, MoreHorizontal, MoreVertical,
  Eye, Copy, Edit, Trash2, Send, X, Mail, Sparkles, Wand2,
  BarChart2, Clock, CheckCircle, AlertCircle, LayoutTemplate, Users,
  Pin, PinOff
} from 'lucide-react';
import api from '../services/api';
import HasPermission from '../components/HasPermission';
import './CreateNewCampaign.css';

const EmailTemplatesPage = () => {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);

  const [pinnedTemplates, setPinnedTemplates] = useState(() => {
    const saved = localStorage.getItem('pinnedTemplates');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('pinnedTemplates', JSON.stringify(pinnedTemplates));
  }, [pinnedTemplates]);

  // AI Modal State
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiCommand, setAiCommand] = useState('');
  const [aiCustomerName, setAiCustomerName] = useState('');
  const [aiIndustry, setAiIndustry] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // Modal state
  const [formData, setFormData] = useState({ name: '', type: 'Cross Sell', subject: '' });

  // Search and Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  // Notification Toast (Local)
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  // Quick-Launch: Select Recipients modal
  const [showSendModal, setShowSendModal] = useState(false);
  const [sendTemplate, setSendTemplate] = useState(null);
  const [allCustomers, setAllCustomers] = useState([]);
  const [selectedRecipients, setSelectedRecipients] = useState([]);
  const [recipientSearch, setRecipientSearch] = useState('');
  const [launching, setLaunching] = useState(false);
  const [launchSubject, setLaunchSubject] = useState('');

  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchTemplates();
    fetchCustomers();
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/email-marketing/templates');
      let fetchedTemplates = res.data?.data?.templates || [];

      setTemplates(fetchedTemplates);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load templates from server.');
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const res = await api.get('/customers', { params: { limit: 500, status: 'Active' } });
      setAllCustomers(res.data.data.customers || []);
    } catch (err) {
      console.error('Failed to load customers:', err);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
  };

  // Toggle individual recipient
  const toggleRecipient = (id) => {
    setSelectedRecipients(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  // Toggle all filtered recipients
  const filteredCustomers = allCustomers.filter(c =>
    `${c.companyName} ${c.contactPerson} ${c.email}`.toLowerCase().includes(recipientSearch.toLowerCase())
  );
  const toggleAll = () => {
    const ids = filteredCustomers.map(c => c.id);
    const allSel = ids.every(id => selectedRecipients.includes(id));
    setSelectedRecipients(allSel
      ? selectedRecipients.filter(id => !ids.includes(id))
      : [...new Set([...selectedRecipients, ...ids])]);
  };

  const handleQuickLaunch = async () => {
    if (selectedRecipients.length === 0) { showToast('Please select at least one recipient.', 'error'); return; }
    if (!launchSubject.trim()) { showToast('Please enter a subject line.', 'error'); return; }
    try {
      setLaunching(true);
      await api.post('/email-marketing/campaigns', {
        templateId: String(sendTemplate.id).replace('mock-', ''),
        subject: launchSubject,
        previewText: 'B2B automation campaign',
        fromName: 'SAPCON Instruments',
        replyTo: 'sales@sapconinstruments.com',
        customerIds: selectedRecipients
      });
      showToast(`Campaign launched to ${selectedRecipients.length} recipient(s)!`, 'success');
      setShowSendModal(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to launch campaign', 'error');
    } finally {
      setLaunching(false);
    }
  };

  const handleCreateNew = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    showToast(`Creating template: ${formData.name}`);
    setTimeout(() => {
      navigate('/email-builder/new', { state: { templateName: formData.name } });
    }, 800);
  };

  const handleAIGenerate = async (e) => {
    e.preventDefault();
    if (!aiCommand.trim()) return;

    try {
      setAiLoading(true);
      const res = await api.post('/ai/generate-email', {
        command: aiCommand,
        customerName: aiCustomerName || 'Valued Customer',
        industryName: aiIndustry || 'General Industry',
        templateType: 'Auto'
      });

      const generatedHtml = res.data?.data?.html;
      if (generatedHtml) {
        showToast('AI successfully generated your email template!', 'success');
        setShowAIModal(false);
        setAiCommand('');

        // Pass the generated HTML and suggested products to the builder via router state
        navigate('/email-builder/new', {
          state: {
            templateName: 'AI Generated Template',
            initialHtml: generatedHtml,
            suggestedProductCodes: res.data.data.suggested_product_codes || []
          }
        });
      } else {
        showToast('AI failed to return HTML output.', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || err.message || 'AI generation failed', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleEditTemplate = (id) => navigate(`/email-builder/${id}`);

  const handleAction = async (e, action, id) => {
    e.stopPropagation();
    if (action === 'edit') {
      navigate(`/email-builder/${id}`);
    } else if (action === 'delete') {
      if (window.confirm('Are you sure you want to delete this template?')) {
        try {
          if (String(id).startsWith('mock')) {
            setTemplates(templates.filter(t => t.id !== id));
            showToast('Template deleted successfully');
          } else {
            await api.delete(`/email-marketing/templates/${id}`);
            setTemplates(templates.filter(t => t.id !== id));
            showToast('Template deleted successfully');
          }
        } catch (err) {
          showToast('Failed to delete template', 'error');
        }
      }
    } else if (action === 'send') {
      const template = templates.find(t => t.id === id);
      if (template) {
        setSendTemplate(template);
        setLaunchSubject(`Campaign: ${template.name}`);
        setSelectedRecipients([]);
        setRecipientSearch('');
        setShowSendModal(true);
      }
    } else if (action === 'options') {
      showToast(`Options opened for template ${id}`, 'info');
    } else {
      showToast(`Action "${action}" triggered for template ${id}`, 'info');
    }
  };

  const togglePin = (e, id) => {
    e.stopPropagation();
    setPinnedTemplates(prev => {
      const isPinned = prev.includes(id);
      if (isPinned) {
        showToast('Template unpinned', 'success');
        return prev.filter(tId => tId !== id);
      } else {
        showToast('Template pinned', 'success');
        return [...prev, id];
      }
    });
  };

  const filteredTemplates = templates.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.type && t.type.toLowerCase().includes(searchQuery.toLowerCase()));
    
    let templateStatus = t.status || 'Draft';
    if (templateStatus === 'Published') templateStatus = 'Active'; // Treat published as active for simplicity, or keep separate

    const matchesFilter = filterStatus === 'All' || templateStatus === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  const sortedTemplates = [...filteredTemplates].sort((a, b) => {
    const isPinnedA = pinnedTemplates.includes(a.id);
    const isPinnedB = pinnedTemplates.includes(b.id);
    
    if (isPinnedA && !isPinnedB) return -1;
    if (!isPinnedA && isPinnedB) return 1;
    
    const dateA = new Date(a.updatedAt || a.createdAt || 0);
    const dateB = new Date(b.updatedAt || b.createdAt || 0);
    return dateB - dateA;
  });

  const TemplateCard = ({ template }) => {
    const isPublished = template.status === 'Published' || template.status === 'Active';

    const [showMenu, setShowMenu] = useState(false);

    const toggleMenu = (e) => {
      e.stopPropagation();
      setShowMenu(!showMenu);
    };

    const handleCardClick = (e) => {
      handleEditTemplate(template.id);
    };

    return (
      <article className="template-card-glass" onClick={handleCardClick} tabIndex={0} aria-label={`Template ${template.name}`}>



        <header className="card-header-glass">
          <div className="header-top-row">
            <div className="icon-wrapper">
              <Mail size={18} />
            </div>
            <div className="badges-wrapper">
              {pinnedTemplates.includes(template.id) && (
                <span className="badge badge-glow" style={{ background: '#f59e0b20', color: '#f59e0b' }}>
                  <Pin size={12} style={{ marginRight: '4px' }} /> Pinned
                </span>
              )}
              {template.isGlobal && (
                <span className="badge badge-glow" style={{ background: '#3b82f620', color: '#3b82f6' }}>Pre-built</span>
              )}
              {template.performanceBadge && (
                <span className="badge badge-glow">{template.performanceBadge}</span>
              )}
              <span className={`badge ${isPublished ? 'badge-success' : 'badge-draft'}`}>
                {template.status || 'Draft'}
              </span>

              <HasPermission required="delete_email_campaigns">
                {!(template.isGlobal && currentUser?.role?.name !== 'Super Admin') && (
                  <div className="template-menu-container" style={{ position: 'relative' }}>
                    <button className="template-menu-btn" onClick={toggleMenu} aria-label="More options">
                      <MoreVertical size={16} />
                    </button>
                    {showMenu && (
                      <div className="template-dropdown-menu">
                        <button className="dropdown-item" onClick={(e) => { e.stopPropagation(); setShowMenu(false); togglePin(e, template.id); }}>
                          {pinnedTemplates.includes(template.id) ? <><PinOff size={14} style={{ marginRight: '8px' }}/> Unpin</> : <><Pin size={14} style={{ marginRight: '8px' }}/> Pin</>}
                        </button>
                        <button className="dropdown-item delete-item" onClick={(e) => { e.stopPropagation(); setShowMenu(false); handleAction(e, 'delete', template.id); }}>
                          <Trash2 size={14} style={{ marginRight: '8px' }}/> Delete
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </HasPermission>
            </div>
          </div>
          <h3 className="template-title">{template.name}</h3>
          <p className="template-meta">
            {template.type || 'Custom'} &bull; {template.industry || 'All'} Industry
          </p>
        </header>

        {/* Visual Preview Section */}
        <div className="card-preview-window">
          <div className="preview-chrome">
            <div className="dot close"></div>
            <div className="dot min"></div>
            <div className="dot max"></div>
          </div>
          <div className="preview-content skeleton-pulse">
            <LayoutTemplate size={32} className="preview-placeholder-icon" />
          </div>
        </div>


      </article>
    );
  };

  return (
    <main className="email-templates-pro-page animate-fade-in" aria-label="Email Templates Dashboard">

      {/* Toast Notification */}
      <div className={`toast-notification ${toast.show ? 'show' : ''} ${toast.type}`} role="alert" aria-live="assertive">
        {toast.type === 'success' ? <CheckCircle size={18} /> : (toast.type === 'info' ? <Sparkles size={18} /> : <AlertCircle size={18} />)}
        <span>{toast.message}</span>
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="modal-backdrop-glass" onClick={() => setShowModal(false)} role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="modal-content-glass animate-pop-in" onClick={(e) => e.stopPropagation()}>
            <button className="close-modal-btn" onClick={() => setShowModal(false)} aria-label="Close modal">
              <X size={20} />
            </button>
            <h2 id="modal-title">Create New Template</h2>
            <p className="modal-subtitle">Configure the foundational settings for your new campaign.</p>

            <form className="modal-form-glass" onSubmit={handleCreateNew}>
              <div className="form-group-glass">
                <label htmlFor="templateName">Template Name <span className="req">*</span></label>
                <input
                  type="text"
                  id="templateName"
                  placeholder="e.g. Q4 Holiday Promotion"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  autoFocus
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-glass-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-glass-primary">Continue to Builder</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== AI GENERATION MODAL ===== */}
      {showAIModal && (
        <div className="modal-backdrop-glass" onClick={() => !aiLoading && setShowAIModal(false)} role="dialog" aria-modal="true" aria-labelledby="ai-modal-title">
          <div className="modal-content-glass animate-pop-in" onClick={(e) => e.stopPropagation()}>
            {!aiLoading && (
              <button className="close-modal-btn" onClick={() => setShowAIModal(false)} aria-label="Close modal">
                <X size={20} />
              </button>
            )}

            {aiLoading ? (
              <div className="ai-loading-container">
                <div className="ai-spinner"></div>
                <h3 style={{ color: '#8b5cf6', margin: 0 }}>AI is thinking...</h3>
                <p style={{ margin: 0, fontSize: '0.9rem', textAlign: 'center' }}>Generating the perfect email layout based on your command. This might take a few seconds.</p>
              </div>
            ) : (
              <>
                <h2 id="ai-modal-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#6d28d9' }}>
                  <Wand2 size={24} /> AI Assistant
                </h2>
                <p className="modal-subtitle">Tell the AI what kind of email you want to create.</p>

                <form className="modal-form-glass" onSubmit={handleAIGenerate}>
                  <div className="form-group-glass">
                    <label htmlFor="aiCustomerName">Customer Name (Optional)</label>
                    <input
                      type="text"
                      id="aiCustomerName"
                      className="input"
                      style={{ height: '40px', padding: '10px 15px', borderRadius: '8px', border: '1px solid #d1d5db', background: '#fff', color: '#1f2937', marginBottom: '8px' }}
                      placeholder="e.g. Ram"
                      value={aiCustomerName}
                      onChange={(e) => setAiCustomerName(e.target.value)}
                    />
                  </div>

                  <div className="form-group-glass">
                    <label htmlFor="aiIndustry">Industry (Optional)</label>
                    <input
                      type="text"
                      id="aiIndustry"
                      className="input"
                      style={{ height: '40px', padding: '10px 15px', borderRadius: '8px', border: '1px solid #d1d5db', background: '#fff', color: '#1f2937', marginBottom: '8px' }}
                      placeholder="e.g. Dairy Industry"
                      value={aiIndustry}
                      onChange={(e) => setAiIndustry(e.target.value)}
                    />
                  </div>

                  <div className="form-group-glass">
                    <label htmlFor="aiCommand">What should I design? <span className="req">*</span></label>
                    <textarea
                      id="aiCommand"
                      className="ai-textarea-glass"
                      placeholder="e.g. Design a professional product launch email for the new Orbit Lite level transmitter targeting the cement industry."
                      value={aiCommand}
                      onChange={(e) => setAiCommand(e.target.value)}
                      required
                      autoFocus
                    />
                  </div>

                  <div className="modal-actions">
                    <button type="button" className="btn-glass-secondary" onClick={() => setShowAIModal(false)}>Cancel</button>
                    <button type="submit" className="ai-btn-primary" disabled={!aiCommand.trim()}>
                      <Sparkles size={16} /> Generate Layout
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* ===== QUICK LAUNCH: SELECT RECIPIENTS MODAL ===== */}
      {showSendModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }} onClick={(e) => { if (e.target === e.currentTarget) setShowSendModal(false); }}>
          <div style={{
            background: 'var(--surface, #1e2535)', border: '1px solid var(--border, #2d3748)',
            borderRadius: '14px', width: '100%', maxWidth: '640px',
            maxHeight: '88vh', display: 'flex', flexDirection: 'column',
            boxShadow: '0 30px 70px rgba(0,0,0,0.5)'
          }}>
            {/* Header */}
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border, #2d3748)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary, #f1f5f9)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Users size={18} style={{ color: '#3b82f6' }} /> Select Recipients
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', color: 'var(--text-muted, #64748b)' }}>
                  Template: <strong style={{ color: 'var(--text-secondary, #94a3b8)' }}>{sendTemplate?.name}</strong> &nbsp;·&nbsp; {selectedRecipients.length} of {allCustomers.length} selected
                </p>
              </div>
              <button onClick={() => setShowSendModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted, #64748b)', fontSize: '1.4rem', lineHeight: 1 }}>✕</button>
            </div>

            {/* Subject line */}
            <div style={{ padding: '0.85rem 1.5rem', borderBottom: '1px solid var(--border, #2d3748)' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted, #64748b)', display: 'block', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email Subject Line</label>
              <input
                type="text"
                className="input"
                value={launchSubject}
                onChange={e => setLaunchSubject(e.target.value)}
                placeholder="Enter email subject..."
              />
            </div>

            {/* Search */}
            <div style={{ padding: '0.85rem 1.5rem', borderBottom: '1px solid var(--border, #2d3748)' }}>
              <input type="text" className="input" placeholder="Search by company, contact or email..." value={recipientSearch} onChange={e => setRecipientSearch(e.target.value)} autoFocus />
            </div>

            {/* Select All row */}
            <div style={{ padding: '0.5rem 1.5rem', borderBottom: '1px solid var(--border, #2d3748)', display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(0,0,0,0.15)' }}>
              <input type="checkbox" id="em-select-all" checked={filteredCustomers.length > 0 && filteredCustomers.every(c => selectedRecipients.includes(c.id))} onChange={toggleAll} style={{ width: 15, height: 15, accentColor: '#3b82f6' }} />
              <label htmlFor="em-select-all" style={{ fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer', color: 'var(--text-secondary, #94a3b8)' }}>Select all {filteredCustomers.length} shown</label>
              {selectedRecipients.length > 0 && (
                <button onClick={() => setSelectedRecipients([])} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.78rem', color: '#ef4444', fontWeight: 600 }}>Clear all</button>
              )}
            </div>

            {/* Customer list */}
            <div style={{ overflowY: 'auto', flex: 1 }}>
              {filteredCustomers.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted, #64748b)', fontSize: '0.9rem' }}>No customers found</p>
              ) : filteredCustomers.map(c => {
                const isSel = selectedRecipients.includes(c.id);
                return (
                  <div key={c.id} onClick={() => toggleRecipient(c.id)} style={{
                    display: 'flex', alignItems: 'center', gap: '0.9rem',
                    padding: '0.75rem 1.5rem', cursor: 'pointer',
                    borderBottom: '1px solid var(--border, #2d3748)',
                    background: isSel ? 'rgba(59,130,246,0.09)' : 'transparent',
                    transition: 'background 0.15s'
                  }}>
                    <input type="checkbox" checked={isSel} onChange={() => toggleRecipient(c.id)} onClick={e => e.stopPropagation()} style={{ flexShrink: 0, width: 16, height: 16, accentColor: '#3b82f6' }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary, #f1f5f9)' }}>{c.companyName}</span>
                        <span style={{ fontSize: '0.7rem', padding: '1px 6px', borderRadius: '999px', background: 'rgba(99,102,241,0.15)', color: '#818cf8', fontWeight: 600 }}>{c.industry}</span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', marginTop: '1px' }}>{c.contactPerson} &nbsp;·&nbsp; {c.email}</div>
                    </div>
                    {isSel && <span style={{ color: '#3b82f6', fontSize: '1rem', flexShrink: 0 }}>✓</span>}
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border, #2d3748)', display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #64748b)', marginRight: 'auto' }}>
                {selectedRecipients.length > 0 ? `${selectedRecipients.length} recipient${selectedRecipients.length > 1 ? 's' : ''} selected` : 'No recipients selected'}
              </span>
              <button className="btn btn-secondary" onClick={() => setShowSendModal(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={handleQuickLaunch}
                disabled={selectedRecipients.length === 0 || launching}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <Send size={14} /> {launching ? 'Sending...' : `Launch to ${selectedRecipients.length}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Page Header */}
      <header className="page-header-glass">
        <div className="header-left">
          <button className="back-btn-glass" onClick={() => navigate('/email-marketing')} aria-label="Go back">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1>Email Templates</h1>
            {/* <p>Design, manage, and optimize reusable B2B email marketing layouts.</p> */}
          </div>
        </div>
      </header>

      {/* Controls Bar */}
      <nav className="controls-bar-glass" aria-label="Template Controls">
        <div className="search-box-glass">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search templates"
          />
        </div>
        <div className="filters-glass" style={{ position: 'relative' }}>
          <button className="filter-btn-glass" aria-label="Filter templates" onClick={() => setShowFilterMenu(!showFilterMenu)}>
            <Filter size={16} /> Filter
          </button>
          
          {showFilterMenu && (
            <div className="filter-dropdown-menu" style={{ position: 'absolute', top: '100%', right: 0, marginTop: '0.5rem', background: 'var(--surface, #1e2535)', border: '1px solid var(--border, #2d3748)', borderRadius: '12px', padding: '0.5rem', zIndex: 50, boxShadow: '0 10px 25px rgba(0,0,0,0.5)', minWidth: '160px' }}>
              {['All', 'Active', 'Draft'].map(status => (
                 <button 
                   key={status} 
                   style={{ 
                     display: 'block', width: '100%', textAlign: 'left', padding: '0.6rem 1rem', 
                     background: filterStatus === status ? 'rgba(59,130,246,0.1)' : 'transparent', 
                     color: filterStatus === status ? '#3b82f6' : 'var(--text-secondary, #94a3b8)',
                     border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem',
                     transition: 'all 0.2s'
                   }}
                   onMouseEnter={(e) => { if(filterStatus !== status) { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = 'var(--text-primary, #f1f5f9)'; } }}
                   onMouseLeave={(e) => { if(filterStatus !== status) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-secondary, #94a3b8)'; } }}
                   onClick={() => { setFilterStatus(status); setShowFilterMenu(false); }}
                 >
                   {status === 'All' ? 'All Templates' : `${status} Templates`}
                 </button>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* Error State */}
      {error && (
        <div className="error-banner-glass" role="alert">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      <section className="templates-grid-glass" aria-label="List of email templates">
        {/* Create New Template Card */}
        <HasPermission required="create_email_campaigns">
          <article className="template-card-glass create-new-card" onClick={() => setShowModal(true)} tabIndex={0} aria-label="Create New Template">
            <div className="create-card-content">
              <div className="create-icon-wrapper">
                <Plus size={36} />
              </div>
              <h3>Create New Template</h3>
            </div>
          </article>
        </HasPermission>

        {loading ? (
          [...Array(6)].map((_, i) => (
            <div key={i} className="skeleton-card-glass" aria-hidden="true">
              <div className="skel-header"></div>
              <div className="skel-preview"></div>
              <div className="skel-footer"></div>
            </div>
          ))
        ) : sortedTemplates.length === 0 ? (
          <div className="empty-state-glass">
            <LayoutTemplate size={48} className="empty-icon" />
            <h3>No Templates Found</h3>
            <p>You haven't created any templates matching your search criteria.</p>
            <HasPermission required="create_email_campaigns">
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', justifyContent: 'center' }}>
                <button className="btn-glass-primary" onClick={() => setShowModal(true)}>Create Template</button>
                <button className="ai-btn-primary" onClick={() => setShowAIModal(true)}>
                  <Sparkles size={16} /> Generate with AI
                </button>
              </div>
            </HasPermission>
          </div>
        ) : (
          sortedTemplates.map(t => <TemplateCard key={t.id} template={t} />)
        )}
      </section>
    </main>
  );
};

export default EmailTemplatesPage;