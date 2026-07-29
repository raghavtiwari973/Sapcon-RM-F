import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail, Plus, FileText, Send, Clock, AlertCircle, BarChart3,
  CheckCircle, ArrowRight, Eye, Play, Download, HelpCircle, Sparkles, Trash2, Users, Edit2, MailOpen
} from 'lucide-react';
import api from '../services/api';
import './EmailMarketing.css';

const EmailMarketing = () => {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Media Library state

  // Media Library state
  const [mediaAssets, setMediaAssets] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadFileType, setUploadFileType] = useState('image');
  const [mediaFilterType, setMediaFilterType] = useState('all');



  // Campaign Actions state
  const [viewCampaign, setViewCampaign] = useState(null);
  const [editCampaign, setEditCampaign] = useState(null);
  const [editSubject, setEditSubject] = useState('');
  const [editStatus, setEditStatus] = useState('');


  const [emailLogs, setEmailLogs] = useState([]);

  useEffect(() => {
    fetchDashboardData();
    fetchMediaAssets();
    fetchEmailLogs();
  }, []);

  const fetchEmailLogs = async () => {
    try {
      const res = await api.get('/email-marketing/campaigns/logs', { params: { limit: 10 } });
      setEmailLogs(res.data.data.logs || []);
    } catch (err) {
      console.error('Failed to load email logs', err);
    }
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const [templatesRes, campaignsRes, analyticsRes] = await Promise.all([
        api.get('/email-marketing/templates'),
        api.get('/email-marketing/campaigns'),
        api.get('/email-marketing/analytics')
      ]);

      setTemplates(templatesRes.data.data.templates || []);
      setCampaigns(campaignsRes.data.data.campaigns || []);
      setAnalytics(analyticsRes.data.data.analytics || null);
    } catch (err) {
      console.log(err);
      setError(err.response?.data?.message || 'Failed to load marketing dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const fetchMediaAssets = async () => {
    try {
      const res = await api.get('/email-marketing/media');
      setMediaAssets(res.data.data.assets || []);
    } catch (err) {
      console.error('Failed to load media assets:', err);
    }
  };



  const handleUploadAsset = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileType', uploadFileType);

    try {
      await api.post('/email-marketing/media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert('Media asset uploaded successfully and stored for lifetime usage!');
      fetchMediaAssets();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to upload media file');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAsset = async (id) => {
    if (!confirm('Are you sure you want to delete this media asset? This will delete the file permanently.')) return;
    try {
      await api.delete(`/email-marketing/media/${id}`);
      alert('Media asset deleted successfully.');
      fetchMediaAssets();
    } catch {
      alert('Failed to delete media asset');
    }
  };





  const handleEditTemplate = (templateId) => {
    navigate(`/email-marketing/builder/${templateId}`);
  };

  const getCampaignTypeBadgeClass = (type) => {
    switch (type) {
      case 'Welcome Email': return 'type-welcome';
      case 'Product Recommendation': return 'type-recommendation';
      case 'Cross Sell': return 'type-cross-sell';
      case 'Upsell': return 'type-upsell';
      case 'New Product Launch': return 'type-launch';
      default: return 'type-custom';
    }
  };

  // Campaign Handlers
  const handleDeleteCampaign = async (id) => {
    if (!window.confirm('Are you sure you want to delete this campaign? This action cannot be undone.')) return;
    try {
      await api.delete(`/email-marketing/campaigns/${id}`);
      setCampaigns(prev => prev.filter(c => c.id !== id));
      fetchDashboardData(); // Refresh analytics
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete campaign');
    }
  };

  const handleViewCampaign = (campaign) => {
    setViewCampaign(campaign);
  };

  const openEditCampaign = (campaign) => {
    if (campaign.status === 'Sent') {
      alert('Sent campaigns cannot be edited.');
      return;
    }
    setEditCampaign(campaign);
    setEditSubject(campaign.subject);
    setEditStatus(campaign.status);
  };

  const submitEditCampaign = async () => {
    if (!editSubject.trim()) {
      alert('Subject cannot be empty');
      return;
    }
    try {
      const res = await api.put(`/email-marketing/campaigns/${editCampaign.id}`, {
        subject: editSubject,
        status: editStatus
      });
      setCampaigns(prev => prev.map(c => c.id === editCampaign.id ? res.data.data.campaign : c));
      setEditCampaign(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update campaign');
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading Email Marketing Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="email-marketing-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1><Mail size={24} style={{ marginRight: '0.5rem', color: 'var(--primary)' }} /> Email Marketing</h1>
          {/* <p>Optimized B2B automation campaigns for industrial clients</p> */}
        </div>
        <button className="btn btn-primary add-btn" onClick={() => navigate('/create-new-campaign')}>
          <Plus size={18} /> Create Email Campaign
        </button>
      </div>

      {error && (
        <div className="error-message" style={{ marginBottom: '1.5rem' }}>
          <AlertCircle size={18} /> {error}
        </div>
      )}

      {/* Analytics Summary Bar */}
      {analytics && (
        <section className="analytics-summary-grid">
          <div className="analytics-card card">
            <span className="card-label">Emails Sent</span>
            <div className="card-value-group">
              <span className="card-value">{analytics.sent}</span>
              <span className="card-badge success">100% Deliverability</span>
            </div>
          </div>
          <div className="analytics-card card">
            <span className="card-label">Open Rate</span>
            <div className="card-value-group">
              <span className="card-value">{analytics.openRate}%</span>
              <span className="card-badge info">Avg. 45% Industry</span>
            </div>
          </div>
          <div className="analytics-card card">
            <span className="card-label">Click-Through (CTR)</span>
            <div className="card-value-group">
              <span className="card-value">{analytics.clickRate}%</span>
              <span className="card-badge accent">Avg. 12% Industry</span>
            </div>
          </div>
          <div className="analytics-card card">
            <span className="card-label">Quotes Requested</span>
            <div className="card-value-group">
              <span className="card-value">{analytics.quoteRequested}</span>
              <span className="card-badge success">High Engagement</span>
            </div>
          </div>
        </section>
      )}

      {/* Main Content Layout */}
      <div className="dashboard-sections-full">
        {/* Full-width Panel: Media Library / Templates / Drafts */}
        <section className="dashboard-full-panel card">
          <div className="panel-section card media-library-panel">
            <h3>Media Library Manager</h3>
            {/* <p className="panel-subtitle">Upload and store assets permanently for drag-and-drop B2B newsletters</p> */}

            {/* Upload area */}
            <div className="media-upload-area">
              <div className="upload-controls-row">
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Asset Type</label>
                  <select
                    className="input"
                    value={uploadFileType}
                    onChange={(e) => setUploadFileType(e.target.value)}
                    style={{ height: '42px', minWidth: '150px' }}
                  >
                    <option value="image">Product Image</option>
                    <option value="logo">Company Logo</option>
                    <option value="banner">Campaign Banner</option>
                    <option value="pdf">Attached PDF Catalog</option>
                    <option value="video">Product Video</option>
                  </select>
                </div>
                <div className="form-group select-file-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Choose File</label>
                  <div className="file-input-wrapper">
                    <input
                      type="file"
                      id="media-file-input"
                      className="file-input"
                      onChange={handleUploadAsset}
                      disabled={uploading}
                    />
                    <label htmlFor="media-file-input" className="upload-label-btn">
                      {uploading ? 'Uploading File...' : '📁 Upload Local Asset'}
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Filter controls */}
            <div className="media-filter-bar">
              {['all', 'image', 'logo', 'banner', 'pdf', 'video'].map(t => (
                <button
                  key={t}
                  type="button"
                  className={`filter-btn ${mediaFilterType === t ? 'active' : ''}`}
                  onClick={() => setMediaFilterType(t)}
                >
                  {t === 'all' ? 'All Assets' : `${t.toUpperCase()}s`}
                </button>
              ))}
            </div>

            {/* Asset grid */}
            <div className="media-assets-grid">
              {mediaAssets.filter(a => mediaFilterType === 'all' || a.fileType === mediaFilterType).length === 0 ? (
                <p className="no-drafts-text" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '2rem 0' }}>
                  No media assets uploaded yet for this filter.
                </p>
              ) : (
                mediaAssets.filter(a => mediaFilterType === 'all' || a.fileType === mediaFilterType).map(asset => {
                  const fileUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/${asset.filePath}`;
                  return (
                    <div key={asset.id} className="media-asset-card">
                      {['image', 'logo', 'banner'].includes(asset.fileType) ? (
                        <div className="media-asset-preview-img" style={{ backgroundImage: `url('${fileUrl}')` }} />
                      ) : (
                        <div className="media-asset-preview-icon">
                          {asset.fileType === 'pdf' ? (
                            <FileText size={32} style={{ color: '#ef4444' }} />
                          ) : (
                            <Play size={32} style={{ color: '#3b82f6' }} />
                          )}
                        </div>
                      )}
                      <div className="media-asset-info">
                        <span className="media-asset-name" title={asset.filename}>{asset.filename}</span>
                        <span className="media-asset-type-badge">{asset.fileType}</span>
                      </div>
                      <div className="media-asset-actions">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => {
                            navigator.clipboard.writeText(fileUrl);
                            alert('Asset direct URL path copied to clipboard!');
                          }}
                        >
                          Copy URL
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => handleDeleteAsset(asset.id)}
                          style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      </div>



      {/* ===== VIEW CAMPAIGN MODAL ===== */}
      {viewCampaign && (
        <div className="campaign-modal-overlay" onClick={() => setViewCampaign(null)}>
          <div className="campaign-modal-content" onClick={e => e.stopPropagation()}>
            <div className="campaign-modal-header">
              <h3>Campaign Details</h3>
              <button className="close-btn" onClick={() => setViewCampaign(null)}>✕</button>
            </div>
            <div className="campaign-modal-body">
              <div className="campaign-detail-grid">
                <div className="detail-item">
                  <span className="label">Subject</span>
                  <span className="value">{viewCampaign.subject}</span>
                </div>
                <div className="detail-item">
                  <span className="label">Status</span>
                  <span className={`status-badge ${viewCampaign.status === 'Sent' ? 'active' : 'inactive'}`}>{viewCampaign.status}</span>
                </div>
                <div className="detail-item">
                  <span className="label">Template</span>
                  <span className="value">{viewCampaign.template?.name || 'Custom'}</span>
                </div>
                <div className="detail-item">
                  <span className="label">Send Date</span>
                  <span className="value">{new Date(viewCampaign.sendDate).toLocaleString()}</span>
                </div>
              </div>
              <div className="campaign-metrics-summary">
                <h4>Performance Metrics</h4>
                <div className="metrics-row">
                  <div className="metric-box">
                    <div className="val">{viewCampaign.metrics?.sent || 0}</div>
                    <div className="lbl">Sent</div>
                  </div>
                  <div className="metric-box">
                    <div className="val">{viewCampaign.metrics?.opened || 0}</div>
                    <div className="lbl">Opened ({viewCampaign.metrics?.openRate || 0}%)</div>
                  </div>
                  <div className="metric-box">
                    <div className="val">{viewCampaign.metrics?.clicked || 0}</div>
                    <div className="lbl">Clicked ({viewCampaign.metrics?.clickRate || 0}%)</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== EDIT CAMPAIGN MODAL ===== */}
      {editCampaign && (
        <div className="campaign-modal-overlay" onClick={() => setEditCampaign(null)}>
          <div className="campaign-modal-content" onClick={e => e.stopPropagation()}>
            <div className="campaign-modal-header">
              <h3>Edit Campaign</h3>
              <button className="close-btn" onClick={() => setEditCampaign(null)}>✕</button>
            </div>
            <div className="campaign-modal-body">
              <div className="form-group">
                <label>Campaign Subject</label>
                <input
                  type="text"
                  className="input"
                  value={editSubject}
                  onChange={e => setEditSubject(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select
                  className="input"
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value)}
                >
                  <option value="Draft">Draft</option>
                  <option value="Scheduled">Scheduled</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                <button className="btn btn-secondary" onClick={() => setEditCampaign(null)}>Cancel</button>
                <button className="btn btn-primary" onClick={submitEditCampaign}>Save Changes</button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default EmailMarketing;
