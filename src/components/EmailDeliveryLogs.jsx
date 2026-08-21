import React, { useState, useEffect, useCallback } from 'react';
import { Mail, Eye, Download, ChevronLeft, ChevronRight, AlertCircle, MailOpen, Clock, CheckCircle, Search, X } from 'lucide-react';
import api from '../services/api';
import './EmailDeliveryLogs.css';

const STATUS_OPTIONS = ['All', 'Sent', 'Opened', 'Failed'];

const statusMeta = {
  Scheduled: { cls: 'status-scheduled', icon: <Clock size={12} /> },
  Sent: { cls: 'status-sent', icon: <CheckCircle size={12} /> },
  Opened: { cls: 'status-opened', icon: <MailOpen size={12} /> },
  Failed: { cls: 'status-failed', icon: <AlertCircle size={12} /> },
};

const EmailDeliveryLogs = () => {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ Scheduled: 0, Sent: 0, Opened: 0, Failed: 0, Total: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [logsError, setLogsError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Preview drawer
  const [selectedLog, setSelectedLog] = useState(null);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const fetchLogs = useCallback(async () => {
    try {
      setLoadingLogs(true);
      setLogsError('');
      const params = { page: pagination.page, limit: pagination.limit };
      if (statusFilter !== 'All') params.status = statusFilter;
      const res = await api.get('/emails/logs', { params });
      const d = res.data.data;
      setLogs(d.logs || []);
      if (d.stats) setStats(d.stats);
      setPagination(prev => ({ ...prev, ...(d.pagination || {}) }));
    } catch (err) {
      setLogsError(err.response?.data?.message || 'Failed to load email logs');
    } finally {
      setLoadingLogs(false);
    }
  }, [pagination.page, statusFilter, pagination.limit]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const openPreview = async (log) => {
    try {
      setDrawerLoading(true);
      setSelectedLog(log);
      const res = await api.get(`/emails/logs/${log.id}`);
      setSelectedLog(res.data.data.log);
    } catch {
      // basic log data visible
    } finally {
      setDrawerLoading(false);
    }
  };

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
    <div className="logs-tab-content">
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
        {['Sent', 'Opened', 'Failed'].map(s => (
          <div key={s} className={`email-stat-card ${s.toLowerCase()}-stat`}>
            <span className="stat-label">{s}</span>
            <span className="stat-count">{stats[s] || 0}</span>
          </div>
        ))}
        <div className="email-stat-card total-stat">
          <span className="stat-label">Total</span>
          <span className="stat-count">{stats.Total || pagination.total}</span>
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
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailDeliveryLogs;
