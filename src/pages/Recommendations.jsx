import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  FileText, ChevronLeft, ChevronRight, Eye, X, Star, User, Package, Download, Mail,
  Send, MailOpen, Clock, CheckCircle, AlertCircle, Sparkles, Check, ArrowRight, Loader,
  Plus, Trash2, Edit3, Search, Filter, RefreshCw
} from 'lucide-react';
import api from '../services/api';
import './Recommendations.css';

const Recommendations = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Tab State
  const [activeTab, setActiveTab] = useState('engine'); // 'engine' | 'history'

  // History State
  const [recommendations, setRecommendations] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [selectedRec, setSelectedRec] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // History Filters
  const [historySearch, setHistorySearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Engine State
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [generating, setGenerating] = useState(false);
  const [engineError, setEngineError] = useState('');

  // Generated Recommendation Results
  const [generatedRec, setGeneratedRec] = useState(null);
  const [accessories, setAccessories] = useState([]);
  const [selectedAccessoryIds, setSelectedAccessoryIds] = useState(new Set());

  // Manual Product Modal State
  const [showAddManualModal, setShowAddManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    productId: '',
    type: 'Accessory',
    score: 95,
    reason: ''
  });

  // Edit Detail Modal State
  const [editingDetailId, setEditingDetailId] = useState(null);
  const [editDetailForm, setEditDetailForm] = useState({
    type: 'Accessory',
    score: 95,
    reason: ''
  });

  // Create Custom Recommendation Log Modal
  const [showCreateRecModal, setShowCreateRecModal] = useState(false);
  const [createRecForm, setCreateRecForm] = useState({
    customerId: '',
    purchasedProductId: '',
    application: '',
    notes: ''
  });
  const [createRecLoading, setCreateRecLoading] = useState(false);

  // Delete Confirmation State
  const [deleteConfirmRecId, setDeleteConfirmRecId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Email Modal State
  const [showSendEmailModal, setShowSendEmailModal] = useState(false);
  const [emailForm, setEmailForm] = useState({ recipient: '', subject: '' });
  const [emailSending, setEmailSending] = useState(false);
  const [emailSendMsg, setEmailSendMsg] = useState({ type: '', text: '' });

  // Load dropdown data for Recommendation Engine
  useEffect(() => {
    fetchDropdowns();
  }, []);

  // Fetch History on Tab Change or Filter Change
  useEffect(() => {
    if (activeTab === 'history') {
      fetchRecommendations();
    }
  }, [activeTab, pagination.page, statusFilter]);

  // Handle location state redirect from Product Detail page
  useEffect(() => {
    if (location.state?.productId) {
      setSelectedProductId(location.state.productId.toString());
      if (location.state.customerId) {
        setSelectedCustomerId(location.state.customerId.toString());
      }
      setActiveTab('engine');
    }
  }, [location.state]);

  const fetchDropdowns = async () => {
    try {
      const [custRes, prodRes] = await Promise.all([
        api.get('/customers', { params: { limit: 200 } }),
        api.get('/products', { params: { limit: 200 } })
      ]);
      setCustomers(custRes.data.data.customers || []);
      setProducts(prodRes.data.data.products || []);
    } catch {
      setEngineError('Failed to load customers or products dropdown lists.');
    }
  };

  const fetchRecommendations = async () => {
    try {
      setLoadingHistory(true);
      setHistoryError('');
      const params = {
        page: pagination.page,
        limit: pagination.limit
      };
      if (statusFilter !== 'All') {
        params.status = statusFilter;
      }
      const res = await api.get('/compatibility', { params });
      const d = res.data.data;
      setRecommendations(d.recommendations || []);
      setPagination(d.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (err) {
      setHistoryError(err.response?.data?.message || 'Failed to load recommendations log.');
    } finally {
      setLoadingHistory(false);
    }
  };

  const viewRecommendation = async (id) => {
    try {
      setDetailLoading(true);
      const res = await api.get(`/compatibility/${id}`);
      setSelectedRec(res.data.data.recommendation);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to load recommendation details');
    } finally {
      setDetailLoading(false);
    }
  };

  // Generate Compatibility Recommendations
  const handleGenerateSuggestions = async () => {
    if (!selectedCustomerId) {
      setEngineError('Please select a target customer.');
      return;
    }
    if (!selectedProductId) {
      setEngineError('Please select a target purchased product.');
      return;
    }

    try {
      setGenerating(true);
      setEngineError('');
      setGeneratedRec(null);
      setAccessories([]);
      setSelectedAccessoryIds(new Set());

      const triggerProduct = products.find(p => p.id === parseInt(selectedProductId));

      const res = await api.post('/compatibility/generate', {
        customerId: parseInt(selectedCustomerId),
        purchasedProductId: parseInt(selectedProductId),
        notes: `Recommendation engine run for ${triggerProduct?.productName || 'product'}`
      });

      const rec = res.data.data.recommendation;
      setGeneratedRec(rec);
      setAccessories(rec.details || []);

      const allIds = new Set((rec.details || []).map(d => d.id));
      setSelectedAccessoryIds(allIds);
    } catch (err) {
      setEngineError(err.response?.data?.message || 'AI recommendation generation failed. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const [aiLoading, setAiLoading] = useState(false);
  const handleAISmartSuggest = async () => {
    if (!selectedCustomerId) {
      setEngineError('Please select a target customer.');
      return;
    }
    
    // Find customer purchase history (mocked by extracting from current DB state or just passing customer info)
    const activeCust = customers.find(c => c.id === parseInt(selectedCustomerId));
    
    try {
      setAiLoading(true);
      const res = await api.post('/ai/recommend', {
        customerId: activeCust.id.toString(),
        purchaseHistory: [activeCust.industry || 'Unknown'] // Sending industry as array for demo
      });
      
      const recommendedProducts = res.data.data.recommended_products;
      
      // Map AI product codes to real DB products
      recommendedProducts.forEach((rec, idx) => {
        let prod = products.find(p => p.sku.toLowerCase() === rec.code.toLowerCase() || p.productName.toLowerCase().includes(rec.code.toLowerCase()));
        
        // If the AI suggests a product that doesn't exactly match our DB, show a temporary ghost product so the user can still see the AI's idea
        if (!prod) {
           prod = {
             id: `mock_${idx}_${Date.now()}`,
             productName: rec.code || 'Unknown Model',
             sku: rec.code || 'N/A',
             description: rec.reasoning || 'Recommended by AI',
             category: { name: 'AI Suggestion' }
           };
        }
        
        const newDetailId = `ai_${Date.now()}_${prod.id}`;
        const newDetail = {
          id: newDetailId,
          productId: prod.id,
          product: prod,
          type: 'AI Recommended',
          score: 99,
          reason: rec.reasoning || 'AI Recommended based on history'
        };
        setAccessories(prev => [newDetail, ...prev]);
        setSelectedAccessoryIds(prev => new Set([...prev, newDetailId]));
      });
      
      if (!generatedRec) {
        setGeneratedRec({ id: 'ai_rec_' + Date.now(), status: 'Pending' });
      }
    } catch(err) {
      setEngineError('Failed to get AI suggestions.');
    } finally {
      setAiLoading(false);
    }
  };


  // Manual Product Addition to Current Suggestions
  const handleAddManualProduct = (e) => {
    e.preventDefault();
    if (!manualForm.productId) {
      alert('Please select a product from the list.');
      return;
    }

    const prodObj = products.find(p => p.id === parseInt(manualForm.productId));
    if (!prodObj) return;

    const newDetailId = `manual_${Date.now()}`;
    const newDetail = {
      id: newDetailId,
      productId: prodObj.id,
      product: prodObj,
      type: manualForm.type,
      score: parseFloat(manualForm.score) || 95,
      reason: manualForm.reason.trim() || 'Manually added to recommendation by instrumentation engineer.'
    };

    setAccessories(prev => [newDetail, ...prev]);
    setSelectedAccessoryIds(prev => new Set([...prev, newDetailId]));
    setShowAddManualModal(false);
    setManualForm({ productId: '', type: 'Accessory', score: 95, reason: '' });

    if (!generatedRec) {
      setGeneratedRec({ id: 'manual_rec_' + Date.now(), status: 'Pending' });
    }
  };

  // Edit Existing Detail Row
  const handleSaveEditDetail = (e) => {
    e.preventDefault();
    setAccessories(prev => prev.map(d =>
      d.id === editingDetailId
        ? { ...d, type: editDetailForm.type, score: parseFloat(editDetailForm.score) || 95, reason: editDetailForm.reason }
        : d
    ));
    setEditingDetailId(null);
  };

  // Delete Detail Row from Current List
  const handleDeleteDetailRow = (detailId) => {
    setAccessories(prev => prev.filter(d => d.id !== detailId));
    setSelectedAccessoryIds(prev => {
      const next = new Set(prev);
      next.delete(detailId);
      return next;
    });
  };

  // Create Recommendation Log from Scratch
  const handleCreateRecommendationLog = async (e) => {
    e.preventDefault();
    if (!createRecForm.customerId || !createRecForm.purchasedProductId) {
      alert('Customer and Purchased Product are required.');
      return;
    }
    try {
      setCreateRecLoading(true);
      await api.post('/compatibility/generate', {
        customerId: parseInt(createRecForm.customerId),
        purchasedProductId: parseInt(createRecForm.purchasedProductId),
        notes: createRecForm.notes || 'Manually compiled recommendation log.'
      });
      setShowCreateRecModal(false);
      setCreateRecForm({ customerId: '', purchasedProductId: '', application: '', notes: '' });
      fetchRecommendations();
      setActiveTab('history');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create recommendation log.');
    } finally {
      setCreateRecLoading(false);
    }
  };

  // Update Status of Recommendation Log
  const handleUpdateStatus = async (recId, newStatus) => {
    try {
      if (typeof recId === 'string' && (recId.startsWith('ai_rec_') || recId.startsWith('manual_rec_'))) {
        if (generatedRec && generatedRec.id === recId) {
          setGeneratedRec(prev => ({ ...prev, status: newStatus }));
        }
        return;
      }
      const res = await api.put(`/compatibility/${recId}/feedback`, { status: newStatus });
      const updated = res.data.data.recommendation;

      setRecommendations(prev => prev.map(r => r.id === recId ? { ...r, status: newStatus } : r));
      if (selectedRec && selectedRec.id === recId) {
        setSelectedRec(prev => ({ ...prev, status: newStatus }));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status.');
    }
  };

  // Delete Recommendation Log Permanently
  const handleDeleteRecommendation = async (recId) => {
    try {
      setDeleting(true);
      await api.delete(`/compatibility/${recId}`);
      setRecommendations(prev => prev.filter(r => r.id !== recId));
      if (selectedRec && selectedRec.id === recId) {
        setSelectedRec(null);
      }
      setDeleteConfirmRecId(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete recommendation log.');
    } finally {
      setDeleting(false);
    }
  };

  // Toggle accessory checkbox selection
  const handleToggleAccessory = (detailId) => {
    setSelectedAccessoryIds(prev => {
      const next = new Set(prev);
      if (next.has(detailId)) {
        next.delete(detailId);
      } else {
        next.add(detailId);
      }
      return next;
    });
  };

  // Remove helper from selected panel
  const handleRemoveAccessory = (detailId) => {
    setSelectedAccessoryIds(prev => {
      const next = new Set(prev);
      next.delete(detailId);
      return next;
    });
  };

  // Navigate to PDF Generator Page with state details
  const handleConfigurePdfCatalog = () => {
    const customerObj = customers.find(c => c.id === parseInt(selectedCustomerId)) || generatedRec?.customer;
    const triggerProductObj = products.find(p => p.id === parseInt(selectedProductId)) || generatedRec?.details?.[0]?.product;
    const selectedAcc = accessories.filter(acc => selectedAccessoryIds.has(acc.id));

    navigate('/pdf-generator', {
      state: {
        recommendationId: generatedRec?.id || '101',
        customer: customerObj,
        triggerProduct: triggerProductObj,
        selectedAccessories: selectedAcc
      }
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Accepted': return 'accepted';
      case 'Rejected': return 'rejected';
      case 'Expired': return 'expired';
      default: return 'pending';
    }
  };

  const emailStatusMeta = {
    Scheduled: { cls: 'email-badge-scheduled', icon: <Clock size={11} /> },
    Sent: { cls: 'email-badge-sent', icon: <CheckCircle size={11} /> },
    Opened: { cls: 'email-badge-opened', icon: <MailOpen size={11} /> },
    Failed: { cls: 'email-badge-failed', icon: <AlertCircle size={11} /> },
  };

  const downloadPdf = async (recommendationId) => {
    try {
      const res = await api.get(`/reports/pdf/${recommendationId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Recommendation_${recommendationId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('PDF not available for this recommendation');
    }
  };

  const openSendEmail = (rec) => {
    setEmailForm({
      recipient: rec.customer?.email || '',
      subject: `Product Recommendation #${rec.id} – ${rec.customer?.companyName || ''}`,
    });
    setEmailSendMsg({ type: '', text: '' });
    setShowSendEmailModal(true);
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    if (!emailForm.recipient || !emailForm.subject) return;
    try {
      setEmailSending(true);
      setEmailSendMsg({ type: '', text: '' });
      await api.post('/emails/send', {
        recommendationId: selectedRec?.id,
        recipient: emailForm.recipient,
        subject: emailForm.subject,
      });
      setEmailSendMsg({ type: 'success', text: 'Email queued successfully!' });
      setTimeout(() => {
        setShowSendEmailModal(false);
        setEmailSendMsg({ type: '', text: '' });
      }, 2500);
    } catch (err) {
      setEmailSendMsg({ type: 'error', text: err.response?.data?.message || 'Failed to send email' });
      setTimeout(() => {
        setShowSendEmailModal(false);
        setEmailSendMsg({ type: '', text: '' });
      }, 2500);
    } finally {
      setEmailSending(false);
    }
  };

  const activeTriggerProduct = products.find(p => p.id === parseInt(selectedProductId));
  const activeCustomer = customers.find(c => c.id === parseInt(selectedCustomerId));

  const filteredHistory = historySearch.trim()
    ? recommendations.filter(r =>
        r.customer?.companyName?.toLowerCase().includes(historySearch.toLowerCase()) ||
        r.id.toString().includes(historySearch)
      )
    : recommendations;

  return (
    <div className="recommendations-page animate-fade-in">
      {/* Tab navigation */}
      <div className="recommendations-tabs">
        <button
          className={`rec-tab-btn ${activeTab === 'engine' ? 'active' : ''}`}
          onClick={() => setActiveTab('engine')}
        >
          <Sparkles size={16} /> Recommendation Engine
        </button>
        <button
          className={`rec-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <FileText size={16} /> History Logs ({pagination.total})
        </button>
      </div>

      {/* ==========================================================================
         TAB 1: RECOMMENDATION ENGINE
         ========================================================================== */}
      {activeTab === 'engine' && (
        <div className="engine-tab-content">
          <div className="page-header-rec">
            <div>
              <h1>Recommendation Engine</h1>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setShowAddManualModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Plus size={15} /> Add Product Manually
            </button>
          </div>

          {engineError && (
            <div className="error-message" style={{ marginBottom: '1.5rem' }}>
              <AlertCircle size={18} /> {engineError}
            </div>
          )}

          {/* Configuration Form Row */}
          <div className="engine-config-card card">
            <div className="config-form-group">
              <label><User size={14} /> Select Target Customer</label>
              <select
                className="input select-input"
                value={selectedCustomerId}
                onChange={(e) => { setSelectedCustomerId(e.target.value); setEngineError(''); }}
              >
                <option value="">— Choose Customer —</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.companyName} ({c.industry || 'Industrial'})</option>
                ))}
              </select>
            </div>

            <div className="config-form-group">
              <label><Package size={14} /> Target Purchased Product</label>
              <select
                className="input select-input"
                value={selectedProductId}
                onChange={(e) => { setSelectedProductId(e.target.value); setEngineError(''); }}
              >
                <option value="">— Choose Purchased Product —</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.productName} ({p.category?.name || 'Sensors'})</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                className="btn btn-primary generate-suggestions-btn"
                onClick={handleGenerateSuggestions}
                disabled={generating || aiLoading}
                style={{ flex: 1 }}
              >
                {generating ? (
                  <><Loader size={16} className="spin" /> Generating...</>
                ) : (
                  <><CheckCircle size={16} /> Rule-Based Engine</>
                )}
              </button>
              
              <button
                className="btn btn-secondary"
                onClick={handleAISmartSuggest}
                disabled={generating || aiLoading}
                style={{ flex: 1, backgroundColor: '#8b5cf6', color: 'white', borderColor: '#8b5cf6' }}
              >
                {aiLoading ? (
                  <><Loader size={16} className="spin" /> Thinking...</>
                ) : (
                  <><Sparkles size={16} /> AI Smart Suggest</>
                )}
              </button>
            </div>
          </div>

          {/* Suggestions Layout panels */}
          {(generatedRec || accessories.length > 0) && (
            <div className="suggestions-layout">
              {/* Left Column: Accessories & Manual Products List */}
              <div className="suggestions-left-panel">
                {/* Selected Trigger Product Card */}
                {activeTriggerProduct && (
                  <div className="target-trigger-card card">
                    <div className="tt-badge">Target Trigger Product</div>
                    <div className="tt-body">
                      <div className="tt-icon-wrap">
                        <Package size={24} />
                      </div>
                      <div className="tt-info">
                        <h3>{activeTriggerProduct.productName}</h3>
                        <p>{activeTriggerProduct.description}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Accessories & Manual Items List */}
                <div className="accessories-section">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h2 style={{ margin: 0 }}>Recommended & Manual Products ({accessories.length})</h2>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setShowAddManualModal(true)}
                    >
                      <Plus size={14} /> Add Product
                    </button>
                  </div>

                  <div className="accessories-list">
                    {accessories.length === 0 ? (
                      <div className="no-accessories card" style={{ padding: '2rem', textAlign: 'center' }}>
                        <p>No accessories found. Click <strong>"+ Add Product Manually"</strong> to insert items manually.</p>
                      </div>
                    ) : (
                      accessories.map((detail) => (
                        <div
                          key={detail.id}
                          className={`accessory-row-card card ${selectedAccessoryIds.has(detail.id) ? 'checked' : ''}`}
                        >
                          <div className="accessory-row-main">
                            <label className="accessory-checkbox-label">
                              <input
                                type="checkbox"
                                className="accessory-checkbox"
                                checked={selectedAccessoryIds.has(detail.id)}
                                onChange={() => handleToggleAccessory(detail.id)}
                              />
                            </label>

                            <div className="accessory-icon-wrap">
                              <Package size={18} />
                            </div>

                            <div className="accessory-row-info">
                              <div className="accessory-title-row">
                                <h3>{detail.product?.productName}</h3>
                                <span className="accessory-badge">{detail.type || detail.product?.category?.name || 'Accessory'}</span>
                              </div>
                              <p className="accessory-desc">{detail.product?.description}</p>
                            </div>

                            <div className="accessory-match-col">
                              <div className="match-score-text">Match <span className="score-num">{(detail.score || 95).toFixed(0)}%</span></div>
                              <div className="match-score-bar-bg">
                                <div
                                  className="match-score-bar-fill"
                                  style={{ width: `${detail.score || 95}%` }}
                                ></div>
                              </div>
                            </div>

                            {/* CRUD Row Actions */}
                            <div className="accessory-actions" style={{ display: 'flex', gap: '0.35rem' }}>
                              <button
                                className="btn-icon"
                                title="Edit Product Entry"
                                onClick={() => {
                                  setEditingDetailId(detail.id);
                                  setEditDetailForm({
                                    type: detail.type || 'Accessory',
                                    score: detail.score || 95,
                                    reason: detail.reason || ''
                                  });
                                }}
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                className="btn-icon text-danger"
                                title="Remove Item"
                                onClick={() => handleDeleteDetailRow(detail.id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>

                          <div className="accessory-ai-note">
                            Reason: {detail.reason || 'Recommended compatible component for optimal operational efficiency.'}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Cart / Selection Panel */}
              <div className="suggestions-right-panel">
                <div className="selection-card card">
                  <div className="selection-header">
                    <h3>Selected Products</h3>
                    <span className="items-count-badge">
                      {selectedAccessoryIds.size + (activeTriggerProduct ? 1 : 0)} items
                    </span>
                  </div>

                  <div className="selected-items-list">
                    {/* Trigger Product */}
                    {activeTriggerProduct && (
                      <div className="selected-item-row trigger-item">
                        <div className="si-text">
                          <span className="si-name">{activeTriggerProduct.productName}</span>
                          <span className="si-category">{activeTriggerProduct.category?.name || 'Trigger'}</span>
                        </div>
                        <span className="trigger-label">Trigger</span>
                      </div>
                    )}

                    {/* Selected Items */}
                    {accessories.filter(acc => selectedAccessoryIds.has(acc.id)).map((detail) => (
                      <div key={detail.id} className="selected-item-row">
                        <div className="si-text">
                          <span className="si-name">{detail.product?.productName}</span>
                          <span className="si-category">{detail.type} · {detail.product?.category?.name}</span>
                        </div>
                        <button
                          className="remove-item-link"
                          onClick={() => handleRemoveAccessory(detail.id)}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="selection-footer">
                    <div className="target-client-row">
                      <span className="label">Target Client:</span>
                      <span className="value">{activeCustomer?.companyName || '—'}</span>
                    </div>

                    <button
                      className="btn btn-primary configure-pdf-btn"
                      onClick={handleConfigurePdfCatalog}
                      disabled={selectedAccessoryIds.size === 0 && !activeTriggerProduct}
                    >
                      Configure PDF Catalog <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==========================================================================
         TAB 2: HISTORY LOGS WITH FULL CRUD
         ========================================================================== */}
      {activeTab === 'history' && (
        <div className="history-tab-content">
          <div className="page-header-rec">
            <div>
              <h1>Recommendations Logs</h1>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateRecModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Plus size={16} /> Create Recommendation Log
            </button>
          </div>

          {/* History Search & Filters Row */}
          <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', padding: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ flex: 1, minWidth: '240px', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '0.4rem 0.75rem' }}>
              <Search size={16} style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Search by customer name or recommendation ID..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                style={{ background: 'none', border: 'none', outline: 'none', color: 'var(--text-primary)', width: '100%', fontSize: '0.85rem' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Filter size={15} style={{ color: 'var(--text-muted)' }} />
              <select
                className="input select-input"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Accepted">Accepted</option>
                <option value="Rejected">Rejected</option>
                <option value="Expired">Expired</option>
              </select>

              <button className="btn btn-secondary btn-sm" onClick={fetchRecommendations} title="Refresh Logs">
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          {historyError && (
            <div className="error-container">
              <p className="error-text">{historyError}</p>
              <button className="btn btn-primary" onClick={fetchRecommendations}>Retry</button>
            </div>
          )}

          {loadingHistory && (
            <div className="loading-container"><div className="spinner"></div><p>Loading history logs...</p></div>
          )}

          {!loadingHistory && !historyError && (
            <>
              {filteredHistory.length === 0 ? (
                <div className="empty-state card">
                  <FileText size={48} />
                  <h3>No Recommendations Found</h3>
                  <p>Try clearing filters or click "+ Create Recommendation Log" to add one.</p>
                </div>
              ) : (
                <div className="rec-grid">
                  {filteredHistory.map((rec) => (
                    <div className="rec-card card" key={rec.id} onClick={() => viewRecommendation(rec.id)}>
                      <div className="rec-card-header">
                        <span className={`rec-status ${getStatusColor(rec.status)}`}>{rec.status}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span className="rec-id">#{rec.id}</span>
                          <button
                            className="btn-icon text-danger"
                            title="Delete Recommendation Log"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmRecId(rec.id);
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="rec-card-body">
                        <div className="rec-customer">
                          <User size={16} />
                          <span>{rec.customer?.companyName || 'Unknown Customer'}</span>
                        </div>
                        {rec.industry && <div className="rec-industry">{rec.industry}</div>}
                        {rec.application && <div className="rec-application">{rec.application}</div>}
                      </div>

                      <div className="rec-card-footer">
                        <div className="rec-score">
                          <Star size={14} />
                          <span>Score: {rec.compatibilityScore?.toFixed(1)}</span>
                        </div>
                        <div className="rec-match">
                          <span>{rec.matchingPercentage?.toFixed(0)}% Match</span>
                        </div>
                        <div className="rec-details-count">
                          <Package size={14} />
                          <span>{rec._count?.details || 0} Products</span>
                        </div>
                      </div>

                      {/* Status Action Buttons Row */}
                      <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border)' }} onClick={(e) => e.stopPropagation()}>
                        <button
                          className={`btn btn-xs ${rec.status === 'Accepted' ? 'btn-success' : 'btn-secondary'}`}
                          onClick={() => handleUpdateStatus(rec.id, 'Accepted')}
                        >
                          Accept
                        </button>
                        <button
                          className={`btn btn-xs ${rec.status === 'Rejected' ? 'btn-danger' : 'btn-secondary'}`}
                          onClick={() => handleUpdateStatus(rec.id, 'Rejected')}
                        >
                          Reject
                        </button>
                      </div>

                      <div className="rec-meta">
                        <span>By {rec.createdBy?.name || 'Sales'}</span>
                        <span>{new Date(rec.createdAt).toLocaleDateString('en-IN')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="pagination">
                <span className="pagination-info">Showing {filteredHistory.length} of {pagination.total} (Page {pagination.page} of {pagination.totalPages})</span>
                <div className="pagination-btns">
                  <button className="btn-icon" disabled={pagination.page <= 1} onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}><ChevronLeft size={18} /></button>
                  <button className="btn-icon" disabled={pagination.page >= pagination.totalPages} onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}><ChevronRight size={18} /></button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* MODAL 1: ADD MANUAL PRODUCT TO RECOMMENDATION LIST */}
      {showAddManualModal && (
        <div className="modal-overlay" onClick={() => setShowAddManualModal(false)}>
          <div className="modal-content card" style={{ maxWidth: '500px', width: '90vw' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2><Plus size={18} /> Add Product Manually</h2>
              <button className="btn-icon" onClick={() => setShowAddManualModal(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleAddManualProduct} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.75rem' }}>
              <div className="form-group">
                <label>Select Product *</label>
                <select
                  className="input select-input"
                  value={manualForm.productId}
                  onChange={(e) => setManualForm(p => ({ ...p, productId: e.target.value }))}
                  required
                >
                  <option value="">— Select Product from Catalog —</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.productName} ({p.sku})</option>
                  ))}
                </select>
              </div>

              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Relationship Type</label>
                  <select
                    className="input select-input"
                    value={manualForm.type}
                    onChange={(e) => setManualForm(p => ({ ...p, type: e.target.value }))}
                  >
                    <option value="Recommended">Recommended</option>
                    <option value="Accessory">Accessory</option>
                    <option value="Alternative">Alternative</option>
                    <option value="Replacement">Replacement</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Match Score % ({manualForm.score}%)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    className="input"
                    value={manualForm.score}
                    onChange={(e) => setManualForm(p => ({ ...p, score: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Engineering Reason / Note</label>
                <textarea
                  className="input textarea"
                  rows="2"
                  placeholder="Why is this product recommended for this client?"
                  value={manualForm.reason}
                  onChange={(e) => setManualForm(p => ({ ...p, reason: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddManualModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  <Plus size={14} /> Add Product to List
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT PRODUCT ENTRY */}
      {editingDetailId && (
        <div className="modal-overlay" onClick={() => setEditingDetailId(null)}>
          <div className="modal-content card" style={{ maxWidth: '450px', width: '90vw' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2><Edit3 size={18} /> Edit Recommendation Entry</h2>
              <button className="btn-icon" onClick={() => setEditingDetailId(null)}><X size={18} /></button>
            </div>

            <form onSubmit={handleSaveEditDetail} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.75rem' }}>
              <div className="form-group">
                <label>Relationship Type</label>
                <select
                  className="input select-input"
                  value={editDetailForm.type}
                  onChange={(e) => setEditDetailForm(p => ({ ...p, type: e.target.value }))}
                >
                  <option value="Recommended">Recommended</option>
                  <option value="Accessory">Accessory</option>
                  <option value="Alternative">Alternative</option>
                  <option value="Replacement">Replacement</option>
                </select>
              </div>

              <div className="form-group">
                <label>Match Score %</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  className="input"
                  value={editDetailForm.score}
                  onChange={(e) => setEditDetailForm(p => ({ ...p, score: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label>Reason / AI Note</label>
                <textarea
                  className="input textarea"
                  rows="3"
                  value={editDetailForm.reason}
                  onChange={(e) => setEditDetailForm(p => ({ ...p, reason: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingDetailId(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  <Check size={14} /> Update Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CREATE RECOMMENDATION LOG FROM SCRATCH */}
      {showCreateRecModal && (
        <div className="modal-overlay" onClick={() => setShowCreateRecModal(false)}>
          <div className="modal-content card" style={{ maxWidth: '500px', width: '90vw' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2><Plus size={18} /> Create Custom Recommendation Log</h2>
              <button className="btn-icon" onClick={() => setShowCreateRecModal(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleCreateRecommendationLog} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.75rem' }}>
              <div className="form-group">
                <label>Select Customer *</label>
                <select
                  className="input select-input"
                  value={createRecForm.customerId}
                  onChange={(e) => setCreateRecForm(p => ({ ...p, customerId: e.target.value }))}
                  required
                >
                  <option value="">— Select Customer —</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.companyName} ({c.industry || 'Industrial'})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Primary Purchased Product *</label>
                <select
                  className="input select-input"
                  value={createRecForm.purchasedProductId}
                  onChange={(e) => setCreateRecForm(p => ({ ...p, purchasedProductId: e.target.value }))}
                  required
                >
                  <option value="">— Select Purchased Product —</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.productName} ({p.sku})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Application / Engineering Notes</label>
                <textarea
                  className="input textarea"
                  rows="3"
                  placeholder="e.g. Chemical silo level transmitter upgrade and accessory catalog generation."
                  value={createRecForm.notes}
                  onChange={(e) => setCreateRecForm(p => ({ ...p, notes: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateRecModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={createRecLoading}>
                  {createRecLoading ? <Loader size={14} className="spin" /> : <Plus size={14} />} Create Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: DELETE CONFIRMATION */}
      {deleteConfirmRecId && (
        <div className="modal-overlay" onClick={() => setDeleteConfirmRecId(null)}>
          <div className="modal-content card" style={{ maxWidth: '420px', textAlign: 'center', padding: '1.75rem' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <Trash2 size={28} />
            </div>
            <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>Delete Recommendation #{deleteConfirmRecId}?</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              Are you sure you want to delete this recommendation record? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button className="btn btn-secondary" onClick={() => setDeleteConfirmRecId(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => handleDeleteRecommendation(deleteConfirmRecId)} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Yes, Delete Log'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: DETAIL VIEW MODAL */}
      {selectedRec && (
        <div className="modal-overlay" onClick={() => setSelectedRec(null)}>
          <div className="modal-content card rec-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Recommendation #{selectedRec.id}</h2>
              <button className="btn-icon" onClick={() => setSelectedRec(null)}><X size={20} /></button>
            </div>

            {detailLoading ? (
              <div className="loading-container"><div className="spinner"></div></div>
            ) : (
              <>
                <div className="detail-grid">
                  <div className="detail-row"><span className="detail-label">Customer</span><span className="detail-value">{selectedRec.customer?.companyName}</span></div>
                  <div className="detail-row"><span className="detail-label">Industry</span><span className="detail-value">{selectedRec.industry || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Application</span><span className="detail-value">{selectedRec.application || '—'}</span></div>
                  <div className="detail-row">
                    <span className="detail-label">Status</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className={`rec-status ${getStatusColor(selectedRec.status)}`}>{selectedRec.status}</span>
                      <select
                        className="input select-input"
                        value={selectedRec.status}
                        onChange={(e) => handleUpdateStatus(selectedRec.id, e.target.value)}
                        style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Rejected">Rejected</option>
                        <option value="Expired">Expired</option>
                      </select>
                    </div>
                  </div>
                  <div className="detail-row"><span className="detail-label">Compatibility Score</span><span className="detail-value score-highlight">{selectedRec.compatibilityScore?.toFixed(2)}</span></div>
                  <div className="detail-row"><span className="detail-label">Match %</span><span className="detail-value score-highlight">{selectedRec.matchingPercentage?.toFixed(1)}%</span></div>
                  <div className="detail-row"><span className="detail-label">Created By</span><span className="detail-value">{selectedRec.createdBy?.name || 'Sales Manager'}</span></div>

                  <div className="detail-row full-width" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => setDeleteConfirmRecId(selectedRec.id)}
                    >
                      <Trash2 size={14} /> Delete Recommendation
                    </button>
                  </div>
                </div>

                {/* Recommended Products */}
                {selectedRec.details && selectedRec.details.length > 0 && (
                  <div className="rec-products-section">
                    <h3><Package size={18} /> Recommended Products ({selectedRec.details.length})</h3>
                    <div className="table-container">
                      <table>
                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>Category</th>
                            <th>Brand</th>
                            <th>Type</th>
                            <th>Score</th>
                            <th>Reason</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedRec.details.map((d) => (
                            <tr key={d.id}>
                              <td className="product-name">{d.product?.productName}</td>
                              <td>{d.product?.category?.name || '—'}</td>
                              <td>{d.product?.brand?.name || '—'}</td>
                              <td><span className={`type-badge ${d.type?.toLowerCase()}`}>{d.type}</span></td>
                              <td className="score-highlight">{d.score?.toFixed(1)}%</td>
                              <td className="reason-cell">{d.reason}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* PDFs + Download */}
                <div className="rec-pdfs-section">
                  <div className="rec-section-header">
                    <h3><FileText size={18} /> PDF Catalog</h3>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => downloadPdf(selectedRec.id)}
                    >
                      <Download size={15} /> Download PDF
                    </button>
                  </div>
                  {selectedRec.pdfs && selectedRec.pdfs.length > 0 ? (
                    selectedRec.pdfs.map((pdf) => (
                      <div key={pdf.id} className="pdf-item">
                        <span>📄 PDF #{pdf.id}</span>
                        <span>Downloads: {pdf.downloadCount}</span>
                        <span>{new Date(pdf.createdAt).toLocaleDateString('en-IN')}</span>
                      </div>
                    ))
                  ) : (
                    <p className="no-pdf-text">PDF will be auto-generated when a recommendation is created via product purchase.</p>
                  )}
                </div>

                {/* Email Preview Section */}
                <div className="rec-email-section">
                  <div className="rec-section-header">
                    <h3><Mail size={18} /> Email Log</h3>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => openSendEmail(selectedRec)}
                    >
                      <Send size={14} /> Send Email
                    </button>
                  </div>
                  {selectedRec.emails && selectedRec.emails.length > 0 ? (
                    <div className="email-log-list">
                      {selectedRec.emails.map(email => (
                        <div key={email.id} className="email-log-item">
                          <div className="email-log-left">
                            <div className="email-log-avatar">{email.recipient?.charAt(0).toUpperCase()}</div>
                            <div>
                              <p className="email-log-to">{email.recipient}</p>
                              <p className="email-log-subject">{email.subject}</p>
                            </div>
                          </div>
                          <div className="email-log-right">
                            <span className={`email-mini-badge ${emailStatusMeta[email.status]?.cls || 'email-badge-scheduled'}`}>
                              {emailStatusMeta[email.status]?.icon} {email.status}
                            </span>
                            <span className="email-log-open">
                              <MailOpen size={12} /> {email.openCount}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="no-pdf-text">No emails sent yet for this recommendation.</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Send Email Modal */}
      {showSendEmailModal && selectedRec && (
        <div className="modal-overlay" onClick={() => setShowSendEmailModal(false)}>
          <div className="modal-content card" style={{ maxWidth: '460px', width: '90vw' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2><Send size={20} /> Send Recommendation Email</h2>
              <button className="btn-icon" onClick={() => setShowSendEmailModal(false)}><X size={18} /></button>
            </div>
            {emailSendMsg.text && (
              <div className={emailSendMsg.type === 'success' ? 'success-message' : 'error-message'} style={{ marginBottom: '0.75rem' }}>
                {emailSendMsg.type === 'success' ? <CheckCircle size={15} /> : <AlertCircle size={15} />} {emailSendMsg.text}
              </div>
            )}
            <form onSubmit={handleSendEmail} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Recipient Email</label>
                <input className="input" type="email" value={emailForm.recipient} onChange={e => setEmailForm(p => ({ ...p, recipient: e.target.value }))} required />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Subject</label>
                <input className="input" value={emailForm.subject} onChange={e => setEmailForm(p => ({ ...p, subject: e.target.value }))} required />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowSendEmailModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={emailSending}>
                  <Send size={14} /> {emailSending ? 'Sending…' : 'Send'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Recommendations;
