import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import {
  Mail, Send, Eye, X, RefreshCw, Filter, Download,
  CheckCircle, AlertCircle, Clock, MailOpen, ChevronLeft,
  ChevronRight, Plus, Search, ToggleLeft, ToggleRight, FileText,
  Calendar, Laptop, Smartphone, Paperclip, Loader
} from 'lucide-react';
import api from '../services/api';
import './Email.css';

const STATUS_OPTIONS = ['All', 'Scheduled', 'Sent', 'Opened', 'Failed'];

const statusMeta = {
  Scheduled: { cls: 'status-scheduled', icon: <Clock size={12} /> },
  Sent: { cls: 'status-sent', icon: <CheckCircle size={12} /> },
  Opened: { cls: 'status-opened', icon: <MailOpen size={12} /> },
  Failed: { cls: 'status-failed', icon: <AlertCircle size={12} /> },
};

const TEMPLATE_BODIES = {
  proposal: `Hello John,

Please find attached the custom component catalog we generated specifically for your level switch requirements.

We cross-referenced the specifications of the Vibrating Fork Sensor with our HMI panel displays and shielded cabling modules. They offer a 95% compatibility score, reducing installation integration effort.

Let me know when you would like to hop on a short call to review the wiring configuration!`,
  spec: `Dear Engineering Team,

Please find attached the detailed technical specification sheet and catalog generated for your automation project.

Our analysis recommends coupling the point level sensor with standard DIN-rail mounts and 24V DC auxiliary power supplies to match your requirements.

We look forward to receiving your feedback on this setup.`,
  brief: `Dear Client,

We are pleased to submit our industrial solutions catalog prepared by Sapcon Instruments.

This custom overview includes high-durability sensors, digital transmitters, and integration modules customized for chemical and water plant operations.

Please let us know if you require any custom certifications.`
};

const Email = () => {
  const location = useLocation();

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState('compose'); // 'compose' | 'logs'

  // Log History State
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [logsError, setLogsError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);

  // Preview drawer
  const [selectedLog, setSelectedLog] = useState(null);
  const [drawerLoading, setDrawerLoading] = useState(false);

  // Compose / Automation State
  const [template, setTemplate] = useState('');
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [recommendationId, setRecommendationId] = useState('');
  const [recommendations, setRecommendations] = useState([]);

  // Custom manual file uploads
  const [localFiles, setLocalFiles] = useState([]);

  // Compose UI control states
  const [previewMode, setPreviewMode] = useState('desktop'); // 'desktop' | 'mobile'
  const [sending, setSending] = useState(false);
  const [composeError, setComposeError] = useState('');
  const [composeSuccess, setComposeSuccess] = useState('');

  // Send Email Modal Popup state
  const [showSendStatusModal, setShowSendStatusModal] = useState(false);
  const [sendStatusState, setSendStatusState] = useState('sending'); // 'sending' | 'success' | 'error'
  const [sendStatusMsg, setSendStatusMsg] = useState('');

  // File size formatter
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    setLocalFiles(prev => [...prev, ...selected]);
  };

  const handleRemoveLocalFile = (index) => {
    setLocalFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Fetch email logs (Delivery Logs)
  const fetchLogs = useCallback(async () => {
    try {
      setLoadingLogs(true);
      setLogsError('');
      const params = { page: pagination.page, limit: pagination.limit };
      if (statusFilter !== 'All') params.status = statusFilter;
      const res = await api.get('/emails/logs', { params });
      const d = res.data.data;
      setLogs(d.logs || []);
      setPagination(prev => ({ ...prev, ...(d.pagination || {}) }));
    } catch (err) {
      setLogsError(err.response?.data?.message || 'Failed to load email logs');
    } finally {
      setLoadingLogs(false);
    }
  }, [pagination.page, statusFilter]);

  // Load active recommendations on mount
  useEffect(() => {
    const fetchRecs = async () => {
      try {
        const res = await api.get('/compatibility', { params: { limit: 100 } });
        setRecommendations(res.data.data.recommendations || []);
      } catch { /* silently ignore */ }
    };
    fetchRecs();
  }, []);

  // Fetch Logs when Delivery Logs tab is selected
  useEffect(() => {
    if (activeTab === 'logs') {
      fetchLogs();
    }
  }, [activeTab, fetchLogs]);

  // Auto-refresh every 30s
  useEffect(() => {
    if (!autoRefresh || activeTab !== 'logs') return;
    const interval = setInterval(fetchLogs, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, activeTab, fetchLogs]);

  // Handle deep-linking redirect from PDF modal
  useEffect(() => {
    if (location.state?.openCompose) {
      setRecommendationId(location.state.recommendationId || '');
      setRecipient(''); // Keep blank as requested!
      setSubject(location.state.subject || '');
      if (location.state.body) {
        setBody(location.state.body);
      }
      setTemplate(location.state.template || 'spec');
      setActiveTab('compose');
    } else {
      // Clear fields if direct manual access occurs
      setRecommendationId('');
      setRecipient('');
      setSubject('');
      setBody('');
      setTemplate('');
    }
  }, [location.state]);

  // Change Template Body
  const handleTemplateChange = (e) => {
    const selected = e.target.value;
    setTemplate(selected);
    setBody(TEMPLATE_BODIES[selected] || '');
  };

  // Preview drawer
  const openPreview = async (log) => {
    try {
      setDrawerLoading(true);
      setSelectedLog(log);
      const res = await api.get(`/emails/logs/${log.id}`);
      setSelectedLog(res.data.data.log);
    } catch {
      // keep basic log data visible
    } finally {
      setDrawerLoading(false);
    }
  };

  // Trigger send catalog API
  const handleSendCompose = async (e) => {
    if (e) e.preventDefault();
    setComposeError('');
    setComposeSuccess('');

    // Open top-layer status modal
    setShowSendStatusModal(true);
    setSendStatusState('sending');
    setSendStatusMsg('Dispatching email campaign via SMTP server...');

    if (!recipient || !recipient.trim()) {
      setSendStatusState('error');
      setSendStatusMsg('Recipient email address is required.');
      setTimeout(() => setShowSendStatusModal(false), 2500);
      return;
    }
    if (!subject || !subject.trim()) {
      setSendStatusState('error');
      setSendStatusMsg('Subject line is required.');
      setTimeout(() => setShowSendStatusModal(false), 2500);
      return;
    }

    try {
      setSending(true);
      const formData = new FormData();
      if (recommendationId) {
        formData.append('recommendationId', recommendationId);
      }
      formData.append('recipient', recipient.trim());
      formData.append('subject', subject.trim());
      formData.append('body', body || '');

      // Append manually attached files
      localFiles.forEach((file) => {
        formData.append('attachments', file);
      });

      await api.post('/emails/send', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setSendStatusState('success');
      setSendStatusMsg('Email dispatched and queued successfully!');
      setLocalFiles([]);
      
      // Auto-redirect & reset after 2.5 seconds on success
      setTimeout(() => {
        setShowSendStatusModal(false);
        setRecipient('');
        setRecommendationId('');
        setSubject('');
        setBody('');
        setTemplate('');
        setComposeSuccess('');
        setActiveTab('logs');
        fetchLogs();
      }, 2500);
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || 'Failed to dispatch email. Please verify SMTP credentials.';
      setSendStatusState('error');
      setSendStatusMsg(errMsg);

      // Auto-redirect & reset after 2.5 seconds even on error
      setTimeout(() => {
        setShowSendStatusModal(false);
        setComposeError('');
        setRecipient('');
        setRecommendationId('');
        setSubject('');
        setBody('');
        setTemplate('');
        setActiveTab('logs');
        fetchLogs();
      }, 2500);
    } finally {
      setSending(false);
    }
  };

  // Download Catalog PDF helper
  const downloadPdf = async (recId) => {
    try {
      const res = await api.get(`/reports/pdf/${recId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Specification_Sheet_${recId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('PDF specifications not available for this catalog run.');
    }
  };

  const filteredLogs = search.trim()
    ? logs.filter(l =>
      l.recipient?.toLowerCase().includes(search.toLowerCase()) ||
      l.subject?.toLowerCase().includes(search.toLowerCase()) ||
      l.recommendation?.customer?.companyName?.toLowerCase().includes(search.toLowerCase())
    )
    : logs;

  return (
    <div className="email-page animate-fade-in">
      {/* Tab Switchers */}
      <div className="email-portal-tabs">
        <button
          className={`portal-tab-btn ${activeTab === 'compose' ? 'active' : ''}`}
          onClick={() => setActiveTab('compose')}
        >
          <Send size={16} /> Compose Email
        </button>
        <button
          className={`portal-tab-btn ${activeTab === 'logs' ? 'active' : ''}`}
          onClick={() => setActiveTab('logs')}
        >
          <Mail size={16} /> Delivery Logs
        </button>
      </div>

      {/* ==========================================================================
         TAB 1: COMPOSE EMAIL (Email Automation Portal - Image 6)
         ========================================================================== */}
      {activeTab === 'compose' && (
        <div className="compose-tab-content">
          <div className="portal-page-header">
            <h1>Email Automation Portal</h1>
            {/* <p>Compose proposal letters, select CRM templates, and preview desktop/mobile layout structures.</p> */}
          </div>

          {composeSuccess && (
            <div className="success-message" style={{ marginBottom: '1.5rem' }}>
              <CheckCircle size={18} /> {composeSuccess}
            </div>
          )}
          {composeError && (
            <div className="error-message" style={{ marginBottom: '1.5rem' }}>
              <AlertCircle size={18} /> {composeError}
            </div>
          )}

          <div className="email-portal-layout">
            {/* Left Pane - New Campaign Message */}
            <form className="compose-left-panel card" onSubmit={handleSendCompose}>
              <div className="panel-title-row">
                <Mail size={16} className="title-icon" />
                <h3>New Campaign Message</h3>
              </div>

              {/* Template dropdown */}
              <div className="form-group-cmp">
                <label>Email Template</label>
                <select className="input" value={template} onChange={handleTemplateChange}>
                  <option value="">— Select Template —</option>
                  <option value="proposal">Product Recommendation Proposal</option>
                  <option value="spec">Sapcon Technical Specification Sheet</option>
                  <option value="brief">FMCG / Food & Beverage Solution Brief</option>
                </select>
              </div>

              {/* Link to Recommendation select */}
              <div className="form-group-cmp">
                <label>Linked Recommendation (optional)</label>
                <select
                  className="input"
                  value={recommendationId}
                  onChange={e => setRecommendationId(e.target.value)}
                >
                  <option value="">— No recommendation linked —</option>
                  {recommendations.map(r => (
                    <option key={r.id} value={r.id}>
                      #{r.id} – {r.customer?.companyName} ({r.status})
                    </option>
                  ))}
                </select>
              </div>

              {/* Recipient Client */}
              <div className="form-group-cmp">
                <label>Recipient Client *</label>
                <input
                  type="text"
                  className="input"
                  placeholder="j.doe@rockwell.com"
                  value={recipient}
                  onChange={e => setRecipient(e.target.value)}
                />
              </div>

              {/* Subject Line */}
              <div className="form-group-cmp">
                <label>Subject Line *</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Subject of the email"
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                />
              </div>

              {/* Email Body */}
              <div className="form-group-cmp">
                <label>Email Body</label>
                <textarea
                  className="input textarea email-body-textarea"
                  rows="10"
                  value={body}
                  onChange={e => setBody(e.target.value)}
                />
              </div>

              {/* Attachments list */}
              <div className="email-attachments-section">
                <div className="attachments-title-row-input" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <label style={{ margin: 0 }}>Email Attachments</label>
                  <label htmlFor="manual-file-input" className="btn btn-secondary add-attachment-trigger-btn" style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Plus size={14} /> Add Attachment
                  </label>
                  <input
                    type="file"
                    id="manual-file-input"
                    multiple
                    onChange={handleFileSelect}
                    style={{ display: 'none' }}
                  />
                </div>
                <div className="attachments-list-pills" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {recommendationId && (
                    <div className="attachment-pill auto-generated" style={{ backgroundColor: 'rgba(59, 130, 246, 0.05)', border: '1px dashed var(--primary)' }}>
                      <FileText size={14} className="attachment-icon" />
                      <span>Sapcon_Catalog_#{recommendationId}.pdf</span>
                      <span className="file-size" style={{ opacity: 0.8 }}>(Auto-Generated)</span>
                    </div>
                  )}
                  {localFiles.map((file, idx) => (
                    <div key={idx} className="attachment-pill" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Paperclip size={14} className="attachment-icon" />
                      <span style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
                      <span className="file-size">({formatFileSize(file.size)})</span>
                      <button
                        type="button"
                        className="remove-attachment-btn"
                        onClick={() => handleRemoveLocalFile(idx)}
                        title="Remove file"
                        style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: 0, display: 'inline-flex', alignItems: 'center' }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  {!recommendationId && localFiles.length === 0 && (
                    <span className="no-files-txt" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No files attached yet.</span>
                  )}
                </div>
              </div>

              {/* Form Buttons */}
              <div className="compose-actions-row">
                <button
                  type="button"
                  className="btn btn-primary send-msg-btn"
                  onClick={handleSendCompose}
                  disabled={sending}
                >
                  {sending ? (
                    <>
                      <Loader size={16} className="spin" /> Sending...
                    </>
                  ) : (
                    <>
                      <Send size={16} /> Send Message Now
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary schedule-btn"
                  onClick={() => alert('Campaign message scheduled for delivery.')}
                >
                  <Calendar size={16} /> Schedule
                </button>
              </div>
            </form>

            {/* Right Pane - Live Render Preview */}
            <div className="preview-right-panel card">
              <div className="preview-header-bar">
                <h3>Live Render Preview</h3>
                <div className="viewport-toggle-btns">
                  <button
                    className={`viewport-btn ${previewMode === 'desktop' ? 'active' : ''}`}
                    onClick={() => setPreviewMode('desktop')}
                    title="Desktop Preview"
                  >
                    <Laptop size={16} />
                  </button>
                  <button
                    className={`viewport-btn ${previewMode === 'mobile' ? 'active' : ''}`}
                    onClick={() => setPreviewMode('mobile')}
                    title="Mobile Preview"
                  >
                    <Smartphone size={16} />
                  </button>
                </div>
              </div>

              {/* Preview Window chrome */}
              <div className={`preview-viewport-container ${previewMode}`}>
                <div className="preview-chrome-envelope">
                  <div className="chrome-meta-header">
                    <div className="meta-row">
                      <span className="meta-lbl">From:</span>
                      <span className="meta-val">relay@autopilot.ai (via smtp.sapcon-instruments.com:587)</span>
                    </div>
                    <div className="meta-row">
                      <span className="meta-lbl">To:</span>
                      <span className="meta-val">{recipient || '(No Recipient Specified)'}</span>
                    </div>
                    <div className="meta-row">
                      <span className="meta-lbl">Subject:</span>
                      <span className="meta-val subject-val">{subject || '(No Subject Specified)'}</span>
                    </div>
                  </div>

                  {/* Email body render */}
                  <div className="chrome-email-content">
                    {body.split('\n').map((line, idx) => (
                      <p key={idx} style={{ minHeight: line.trim() === '' ? '1.2em' : 'auto' }}>
                        {line}
                      </p>
                    ))}
                    <div className="email-signature-block">
                      <p>Best regards,</p>
                      <p><strong>Sapcon Engineering Team</strong></p>
                      <p>Sapcon Instruments Sales Center</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================================================
         TAB 2: DELIVERY LOGS (Original Logs View)
         ========================================================================== */}
      {activeTab === 'logs' && (
        <div className="logs-tab-content">
          <div className="portal-page-header">
            <h1>Delivery Logs</h1>
            {/* <p>Track, preview, and audit historical recommendation emails sent to clients.</p> */}
          </div>

          {/* Filters Row */}
          <div className="email-filters">
            <div className="status-tabs">
              {STATUS_OPTIONS.map(s => (
                <button
                  key={s}
                  className={`status-tab ${statusFilter === s ? 'active' : ''}`}
                  onClick={() => { setStatusFilter(s); setPagination(p => ({ ...p, page: 1 })); }}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="email-search-wrap">
              <Search size={16} />
              <input
                className="input email-search-input"
                placeholder="Search recipient, subject, company…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Stats Bar */}
          <div className="email-stats-row">
            {['Scheduled', 'Sent', 'Opened', 'Failed'].map(s => (
              <div key={s} className={`email-stat-card ${s.toLowerCase()}-stat`}>
                <span className="stat-label">{s}</span>
                <span className="stat-count">{logs.filter(l => l.status === s).length}</span>
              </div>
            ))}
            <div className="email-stat-card total-stat">
              <span className="stat-label">Total</span>
              <span className="stat-count">{pagination.total}</span>
            </div>
          </div>

          {/* Logs Error */}
          {logsError && (
            <div className="error-container">
              <AlertCircle size={18} />
              <p className="error-text">{logsError}</p>
              <button className="btn btn-primary" onClick={fetchLogs}>Retry</button>
            </div>
          )}

          {/* Logs Loading Spinner */}
          {loadingLogs ? (
            <div className="loading-container"><div className="spinner" /><p>Loading delivery logs…</p></div>
          ) : (
            <div className="email-table-wrap">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Recipient</th>
                      <th>Subject</th>
                      <th>Customer</th>
                      <th>Status</th>
                      <th>Opens</th>
                      <th>Sent At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.length === 0 && (
                      <tr>
                        <td colSpan="8" className="empty-row">
                          <div className="empty-state">
                            <Mail size={40} />
                            <h3>No delivery logs found</h3>
                            <p>Dispatch campaigns to populate transmission audits.</p>
                          </div>
                        </td>
                      </tr>
                    )}
                    {filteredLogs.map(log => (
                      <tr key={log.id} className="table-row-hover clickable-row" onClick={() => openPreview(log)}>
                        <td><span className="log-id">#{log.id}</span></td>
                        <td className="recipient-cell">
                          <div className="recipient-avatar">{log.recipient?.charAt(0).toUpperCase()}</div>
                          <span>{log.recipient}</span>
                        </td>
                        <td className="subject-cell">{log.subject}</td>
                        <td>{log.recommendation?.customer?.companyName || <span className="text-muted">—</span>}</td>
                        <td>
                          <span className={`email-status-badge ${statusMeta[log.status]?.cls || 'status-scheduled'}`}>
                            {statusMeta[log.status]?.icon}
                            {log.status}
                          </span>
                        </td>
                        <td>
                          <span className={`open-count ${log.openCount > 0 ? 'has-opens' : ''}`}>
                            {log.openCount > 0 ? <MailOpen size={14} /> : <Mail size={14} />}
                            {log.openCount}
                          </span>
                        </td>
                        <td className="date-cell">
                          {log.sentAt ? new Date(log.sentAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : <span className="text-muted">Not sent</span>}
                        </td>
                        <td>
                          <div className="action-btns" onClick={e => e.stopPropagation()}>
                            <button className="btn-icon" title="Preview Content" onClick={() => openPreview(log)}><Eye size={15} /></button>
                            {log.recommendation?.id && (
                              <button className="btn-icon" title="Download Specification PDF" onClick={() => downloadPdf(log.recommendation.id)}>
                                <Download size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="pagination">
                <span className="pagination-info">
                  Showing {filteredLogs.length} of {pagination.total} (Page {pagination.page} of {pagination.totalPages})
                </span>
                <div className="pagination-btns">
                  <button className="btn-icon" disabled={pagination.page <= 1}
                    onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}>
                    <ChevronLeft size={18} />
                  </button>
                  <button className="btn-icon" disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}>
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* History Preview Drawer */}
      {selectedLog && (
        <div className="email-drawer-overlay" onClick={() => setSelectedLog(null)}>
          <div className="email-drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-header">
              <h2><MailOpen size={20} /> Email Preview</h2>
              <button className="btn-icon" onClick={() => setSelectedLog(null)}><X size={20} /></button>
            </div>
            {drawerLoading ? (
              <div className="loading-container"><div className="spinner" /></div>
            ) : (
              <div className="drawer-body">
                <div className="drawer-status-row">
                  <span className={`email-status-badge lg ${statusMeta[selectedLog.status]?.cls || 'status-scheduled'}`}>
                    {statusMeta[selectedLog.status]?.icon} {selectedLog.status}
                  </span>
                  <span className="drawer-id">Email #{selectedLog.id}</span>
                </div>

                <div className="drawer-section">
                  <label>From</label>
                  <p>{selectedLog.sender || 'system@sapcon-instruments.com'}</p>
                </div>
                <div className="drawer-section">
                  <label>To</label>
                  <p>{selectedLog.recipient}</p>
                </div>
                <div className="drawer-section">
                  <label>Subject</label>
                  <p className="subject-text">{selectedLog.subject}</p>
                </div>

                {selectedLog.recommendation && (
                  <>
                    <div className="drawer-divider" />
                    <div className="drawer-section">
                      <label>Linked Recommendation</label>
                      <p>#{selectedLog.recommendation.id} — {selectedLog.recommendation.customer?.companyName}</p>
                    </div>
                    <div className="drawer-section">
                      <label>Industry / Application</label>
                      <p>{selectedLog.recommendation.industry || '—'} / {selectedLog.recommendation.application || '—'}</p>
                    </div>
                  </>
                )}

                <div className="drawer-divider" />
                <div className="drawer-meta-row">
                  <div className="drawer-meta-item">
                    <label>Scheduled</label>
                    <p>{selectedLog.scheduledAt ? new Date(selectedLog.scheduledAt).toLocaleString('en-IN') : '—'}</p>
                  </div>
                  <div className="drawer-meta-item">
                    <label>Sent At</label>
                    <p>{selectedLog.sentAt ? new Date(selectedLog.sentAt).toLocaleString('en-IN') : 'Not sent'}</p>
                  </div>
                  <div className="drawer-meta-item">
                    <label>Last Opened</label>
                    <p>{selectedLog.lastOpenedAt ? new Date(selectedLog.lastOpenedAt).toLocaleString('en-IN') : 'Not opened'}</p>
                  </div>
                  <div className="drawer-meta-item">
                    <label>Open Count</label>
                    <p className={selectedLog.openCount > 0 ? 'has-opens-text' : ''}>{selectedLog.openCount}</p>
                  </div>
                </div>

                {selectedLog.errorMessage && (
                  <div className="drawer-error-box">
                    <AlertCircle size={16} />
                    <p>{selectedLog.errorMessage}</p>
                  </div>
                )}

                {/* PDF Specifications Downloader */}
                {selectedLog.recommendation?.id && (
                  <div className="drawer-pdf-section">
                    <div className="drawer-divider" />
                    <h4>Attached PDF Catalog</h4>
                    <button
                      className="btn btn-primary pdf-download-btn"
                      onClick={() => downloadPdf(selectedLog.recommendation.id)}
                    >
                      <Download size={16} /> Download PDF Spec
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top-Layer Send Email Status Modal Popup */}
      {showSendStatusModal && createPortal(
        <div className="modal-overlay" onClick={() => { if (sendStatusState !== 'sending') setShowSendStatusModal(false); }}>
          <div className="modal-content card email-status-modal-panel" onClick={(e) => e.stopPropagation()}>
            <button
              className="close-modal-btn"
              onClick={() => setShowSendStatusModal(false)}
              disabled={sendStatusState === 'sending'}
            >
              <X size={18} />
            </button>

            <div className="email-modal-body">
              {sendStatusState === 'sending' && (
                <>
                  <div className="email-status-spinner-ring">
                    <Loader size={38} className="spin" />
                  </div>
                  <h2>Dispatching Email Campaign...</h2>
                  <p>Connecting to SMTP relay server and attaching PDF documents.</p>
                </>
              )}

              {sendStatusState === 'success' && (
                <>
                  <div className="email-status-check-ring">
                    <CheckCircle size={44} />
                  </div>
                  <h2>Email Dispatched Successfully!</h2>
                  <p>{sendStatusMsg || 'The recommendation catalog email has been queued and sent.'}</p>
                  <p className="auto-redirect-hint">Redirecting to delivery logs in 2 seconds...</p>
                </>
              )}

              {sendStatusState === 'error' && (
                <>
                  <div className="email-status-error-ring">
                    <AlertCircle size={44} />
                  </div>
                  <h2>Email Delivery Status</h2>
                  <p className="email-modal-error-text">{sendStatusMsg || 'Failed to dispatch email. Please check SMTP settings.'}</p>
                  <p className="auto-redirect-hint">Redirecting to delivery logs in 2 seconds...</p>
                </>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Email;
