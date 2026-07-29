import { useState, useEffect } from 'react';
import { Users, Search, ChevronLeft, ChevronRight, Eye, X, ShoppingBag, Plus, Pencil, Trash2, AlertCircle, CheckCircle, AlertTriangle, Mail } from 'lucide-react';
import api from '../services/api';
import './Customers.css';

const EMPTY_CUSTOMER = {
  companyName: '',
  industry: '',
  gstNumber: '',
  contactPerson: '',
  designation: '',
  mobile: '',
  email: '',
  website: '',
  country: 'India',
  state: '',
  city: '',
  address: '',
  pinCode: '',
  status: 'Active',
};

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [purchaseHistory, setPurchaseHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [campaignTimeline, setCampaignTimeline] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  // Add / Edit Customer state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_CUSTOMER });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formErrors, setFormErrors] = useState([]);
  const [successMsg, setSuccessMsg] = useState('');

  // Delete confirmation
  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    fetchCustomers();
  }, [pagination.page]);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError('');
      const params = { page: pagination.page, limit: pagination.limit };
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/customers', { params });
      const d = res.data.data;
      setCustomers(d.customers || []);
      setPagination(d.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchCustomers();
  };

  const viewCustomer = async (customer) => {
    setSelectedCustomer(customer);
    setHistoryLoading(true);
    setTimelineLoading(true);
    try {
      const res = await api.get(`/customers/${customer.id}/purchase-history`);
      setPurchaseHistory(res.data.data.history || []);
    } catch {
      setPurchaseHistory([]);
    } finally {
      setHistoryLoading(false);
    }

    try {
      const resTime = await api.get(`/customers/${customer.id}/timeline`);
      setCampaignTimeline(resTime.data.data.timeline || []);
    } catch {
      setCampaignTimeline([]);
    } finally {
      setTimelineLoading(false);
    }
  };

  const closeModal = () => {
    setSelectedCustomer(null);
    setPurchaseHistory([]);
    setCampaignTimeline([]);
  };

  // ----- Open Add Modal -----
  const openAddModal = () => {
    setForm({ ...EMPTY_CUSTOMER });
    setEditingCustomerId(null);
    setFormError('');
    setFormErrors([]);
    setSuccessMsg('');
    setShowFormModal(true);
  };

  // ----- Open Edit Modal -----
  const openEditModal = async (customer) => {
    setFormError('');
    setFormErrors([]);
    setSuccessMsg('');
    setEditingCustomerId(customer.id);
    setShowFormModal(true);

    try {
      const res = await api.get(`/customers/${customer.id}`);
      const c = res.data.data.customer;
      setForm({
        companyName: c.companyName || '',
        industry: c.industry || '',
        gstNumber: c.gstNumber || '',
        contactPerson: c.contactPerson || '',
        designation: c.designation || '',
        mobile: c.mobile || '',
        email: c.email || '',
        website: c.website || '',
        country: c.country || 'India',
        state: c.state || '',
        city: c.city || '',
        address: c.address || '',
        pinCode: c.pinCode || '',
        status: c.status || 'Active',
      });
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to load customer for editing');
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmitCustomer = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormErrors([]);
    setSuccessMsg('');

    const payload = { ...form };
    // Trim all string fields
    Object.keys(payload).forEach(k => {
      if (typeof payload[k] === 'string') payload[k] = payload[k].trim();
    });
    // Remove empty optional fields
    if (!payload.gstNumber) delete payload.gstNumber;
    if (!payload.designation) delete payload.designation;
    if (!payload.website) delete payload.website;

    // Client-side validation
    if (!payload.companyName || payload.companyName.length < 2) { setFormError('Company name must be at least 2 characters'); return; }
    if (!payload.industry || payload.industry.length < 2) { setFormError('Industry must be at least 2 characters'); return; }
    if (!payload.contactPerson || payload.contactPerson.length < 2) { setFormError('Contact person must be at least 2 characters'); return; }
    if (!payload.mobile || payload.mobile.length < 10) { setFormError('Mobile must be at least 10 digits'); return; }
    if (!payload.email) { setFormError('Email is required'); return; }
    if (!payload.country || payload.country.length < 2) { setFormError('Country is required'); return; }
    if (!payload.state || payload.state.length < 2) { setFormError('State is required'); return; }
    if (!payload.city || payload.city.length < 2) { setFormError('City is required'); return; }
    if (!payload.address || payload.address.length < 5) { setFormError('Address must be at least 5 characters'); return; }
    if (!payload.pinCode || payload.pinCode.length < 4) { setFormError('Pin code must be at least 4 characters'); return; }

    try {
      setSubmitting(true);
      if (editingCustomerId) {
        await api.put(`/customers/${editingCustomerId}`, payload);
        setSuccessMsg('Customer updated successfully!');
      } else {
        await api.post('/customers', payload);
        setSuccessMsg('Customer created successfully!');
      }
      fetchCustomers();
      setTimeout(() => { setShowFormModal(false); setSuccessMsg(''); }, 1500);
    } catch (err) {
      const resp = err.response?.data;
      if (resp?.errors && Array.isArray(resp.errors)) setFormErrors(resp.errors);
      setFormError(resp?.message || 'Failed to save customer. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ----- Delete Customer -----
  const openDeleteConfirm = (customer) => {
    setCustomerToDelete(customer);
    setShowDeleteConfirm(true);
    setDeleteError('');
  };

  const closeDeleteConfirm = () => {
    setCustomerToDelete(null);
    setShowDeleteConfirm(false);
    setDeleteError('');
  };

  const handleDeleteCustomer = async () => {
    if (!customerToDelete) return;
    try {
      await api.delete(`/customers/${customerToDelete.id}`);
      setSuccessMsg('Customer deleted successfully!');
      fetchCustomers(); // Refresh the list
      closeDeleteConfirm();
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Failed to delete customer.');
    }
  };

  const isEditing = editingCustomerId !== null;

  return (
    <div className="customers-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1><Users size={24} /> Customers</h1>
          {/* <p>All customer records from the database</p> */}
        </div>
        <button className="btn btn-primary add-btn" onClick={openAddModal}>
          <Plus size={18} /> Add Customer
        </button>
      </div>

      <form className="search-bar" onSubmit={handleSearch}>
        <div className="search-input-wrap">
          <Search size={18} />
          <input type="text" className="input" placeholder="Search by company, contact, or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary">Search</button>
      </form>

      {error && (
        <div className="error-container"><p className="error-text">{error}</p><button className="btn btn-primary" onClick={fetchCustomers}>Retry</button></div>
      )}

      {successMsg && !showFormModal && <div className="success-message" style={{ marginBottom: '1rem' }}><CheckCircle size={18} /> {successMsg}</div>}
      {loading && (
        <div className="loading-container"><div className="spinner"></div><p>Loading customers...</p></div>
      )}

      {!loading && !error && (
        <>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Contact Person</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>Industry</th>
                  <th>City</th>
                  <th>State</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.length === 0 && (
                  <tr><td colSpan="9" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No customers found</td></tr>
                )}
                {customers.map((c) => (
                  <tr key={c.id} className="table-row-hover">
                    <td><span className="company-name">{c.companyName}</span></td>
                    <td>{c.contactPerson}</td>
                    <td className="email-cell">{c.email}</td>
                    <td>{c.mobile}</td>
                    <td><span className="industry-badge">{c.industry}</span></td>
                    <td>{c.city}</td>
                    <td>{c.state}</td>
                    <td><span className={`status-badge ${c.status?.toLowerCase()}`}>{c.status}</span></td>
                    <td>
                      <div className="action-btns">
                        <button className="btn-icon" onClick={() => viewCustomer(c)} title="View Details"><Eye size={16} /></button>
                        <button className="btn-icon btn-icon-edit" onClick={() => openEditModal(c)} title="Edit Customer"><Pencil size={16} /></button>
                        <button className="btn-icon btn-icon-delete" onClick={() => openDeleteConfirm(c)} title="Delete Customer"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <span className="pagination-info">Showing {customers.length} of {pagination.total} customers (Page {pagination.page} of {pagination.totalPages})</span>
            <div className="pagination-btns">
              <button className="btn-icon" disabled={pagination.page <= 1} onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}><ChevronLeft size={18} /></button>
              <button className="btn-icon" disabled={pagination.page >= pagination.totalPages} onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}><ChevronRight size={18} /></button>
            </div>
          </div>
        </>
      )}

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content card detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{selectedCustomer.companyName}</h2>
              <button className="btn-icon" onClick={closeModal}><X size={20} /></button>
            </div>
            <div className="detail-grid">
              <div className="detail-row"><span className="detail-label">Contact Person</span><span className="detail-value">{selectedCustomer.contactPerson}</span></div>
              <div className="detail-row"><span className="detail-label">Designation</span><span className="detail-value">{selectedCustomer.designation || '—'}</span></div>
              <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{selectedCustomer.email}</span></div>
              <div className="detail-row"><span className="detail-label">Mobile</span><span className="detail-value">{selectedCustomer.mobile}</span></div>
              <div className="detail-row"><span className="detail-label">Industry</span><span className="detail-value">{selectedCustomer.industry}</span></div>
              <div className="detail-row"><span className="detail-label">GST Number</span><span className="detail-value">{selectedCustomer.gstNumber || '—'}</span></div>
              <div className="detail-row"><span className="detail-label">Website</span><span className="detail-value">{selectedCustomer.website || '—'}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className={`status-badge ${selectedCustomer.status?.toLowerCase()}`}>{selectedCustomer.status}</span></div>
              <div className="detail-row full-width"><span className="detail-label">Address</span><span className="detail-value">{selectedCustomer.address}, {selectedCustomer.city}, {selectedCustomer.state}, {selectedCustomer.country} - {selectedCustomer.pinCode}</span></div>
            </div>

            <div className="campaign-timeline-section">
              <h3><Mail size={18} /> Campaign Engagement Timeline</h3>
              {timelineLoading ? (
                <div className="loading-container" style={{ minHeight: '100px' }}><div className="spinner"></div></div>
              ) : campaignTimeline.length === 0 ? (
                <p className="no-data">No campaign activity logged yet</p>
              ) : (
                <div className="vertical-timeline">
                  {campaignTimeline.map((item) => (
                    <div key={item.id} className="timeline-node">
                      <div className="timeline-dot"></div>
                      <div className="timeline-content">
                        <span className="timeline-time">{new Date(item.createdAt).toLocaleDateString('en-IN')}</span>
                        <h4 className="timeline-subject">Campaign: {item.campaign?.subject}</h4>
                        <div className="timeline-event-badges">
                          <span className="event-badge success">Sent</span>
                          {item.opened && <span className="event-badge info">Opened</span>}
                          {item.clicked && <span className="event-badge accent">Clicked Link</span>}
                          {item.videoPlayed && <span className="event-badge video">Watched Video</span>}
                          {item.pdfDownloaded && <span className="event-badge danger">Downloaded PDF</span>}
                          {item.quoteRequested && <span className="event-badge success-glow">Quote Requested</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="purchase-history-section">
              <h3><ShoppingBag size={18} /> Purchase History</h3>
              {historyLoading ? (
                <div className="loading-container" style={{ minHeight: '100px' }}><div className="spinner"></div></div>
              ) : purchaseHistory.length === 0 ? (
                <p className="no-data">No purchase history found</p>
              ) : (
                <div className="table-container">
                  <table>
                    <thead>
                      <tr><th>Product</th><th>Category</th><th>Qty</th><th>Price</th><th>Date</th></tr>
                    </thead>
                    <tbody>
                      {purchaseHistory.map((h) => (
                        <tr key={h.id}>
                          <td>{h.product?.productName}</td>
                          <td>{h.product?.category?.name || '—'}</td>
                          <td>{h.quantity}</td>
                          <td className="price-cell">₹{Number(h.price).toLocaleString('en-IN')}</td>
                          <td>{new Date(h.purchaseDate).toLocaleDateString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===== ADD / EDIT CUSTOMER MODAL ===== */}
      {showFormModal && (
        <div className="modal-overlay" onClick={() => setShowFormModal(false)}>
          <div className="modal-content card add-customer-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{isEditing ? <><Pencil size={20} /> Edit Customer</> : <><Plus size={20} /> Add New Customer</>}</h2>
              <button className="btn-icon" onClick={() => setShowFormModal(false)}><X size={20} /></button>
            </div>

            {successMsg && <div className="success-message"><CheckCircle size={18} /> {successMsg}</div>}
            {formError && <div className="error-message"><AlertCircle size={18} /> {formError}</div>}
            {formErrors.length > 0 && (
              <div className="error-message">
                <AlertCircle size={18} />
                <ul className="error-list">{formErrors.map((e, i) => <li key={i}>{e.field ? `${e.field}: ` : ''}{e.message || e}</li>)}</ul>
              </div>
            )}

            <form className="add-customer-form" onSubmit={handleSubmitCustomer}>
              {/* Company Info */}
              <div className="form-section">
                <h4>Company Information <span className="required-note">* Required</span></h4>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="companyName">Company Name *</label>
                    <input id="companyName" name="companyName" className="input" value={form.companyName} onChange={handleFormChange} placeholder="e.g. Sapcon Industries" required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="industry">Industry *</label>
                    <input id="industry" name="industry" className="input" value={form.industry} onChange={handleFormChange} placeholder="e.g. Manufacturing" required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="gstNumber">GST Number</label>
                    <input id="gstNumber" name="gstNumber" className="input" value={form.gstNumber} onChange={handleFormChange} placeholder="e.g. 22ABCDE1234F1Z5" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="website">Website</label>
                    <input id="website" name="website" type="url" className="input" value={form.website} onChange={handleFormChange} placeholder="https://example.com" />
                  </div>
                </div>
              </div>

              {/* Contact Person */}
              <div className="form-section">
                <h4>Contact Details</h4>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="contactPerson">Contact Person *</label>
                    <input id="contactPerson" name="contactPerson" className="input" value={form.contactPerson} onChange={handleFormChange} placeholder="e.g. Rajesh Sharma" required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="designation">Designation</label>
                    <input id="designation" name="designation" className="input" value={form.designation} onChange={handleFormChange} placeholder="e.g. Purchase Manager" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="email">Email *</label>
                    <input id="email" name="email" type="email" className="input" value={form.email} onChange={handleFormChange} placeholder="e.g. rajesh@company.com" required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="mobile">Mobile *</label>
                    <input id="mobile" name="mobile" className="input" value={form.mobile} onChange={handleFormChange} placeholder="e.g. 9876543210" required />
                  </div>
                </div>
              </div>

              {/* Address */}
              <div className="form-section">
                <h4>Address</h4>
                <div className="form-group">
                  <label htmlFor="address">Full Address *</label>
                  <textarea id="address" name="address" className="input textarea" value={form.address} onChange={handleFormChange} placeholder="Street address, building, area..." rows="2" required />
                </div>
                <div className="form-row three-col">
                  <div className="form-group">
                    <label htmlFor="city">City *</label>
                    <input id="city" name="city" className="input" value={form.city} onChange={handleFormChange} placeholder="e.g. Ahmedabad" required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="state">State *</label>
                    <input id="state" name="state" className="input" value={form.state} onChange={handleFormChange} placeholder="e.g. Gujarat" required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="pinCode">Pin Code *</label>
                    <input id="pinCode" name="pinCode" className="input" value={form.pinCode} onChange={handleFormChange} placeholder="e.g. 380001" required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="country">Country *</label>
                    <input id="country" name="country" className="input" value={form.country} onChange={handleFormChange} placeholder="e.g. India" required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="status">Status</label>
                    <select id="status" name="status" className="input" value={form.status} onChange={handleFormChange}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowFormModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? (isEditing ? 'Updating...' : 'Creating...') : (isEditing ? 'Update Customer' : 'Create Customer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== DELETE CONFIRMATION MODAL ===== */}
      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={closeDeleteConfirm}>
          <div className="modal-content card delete-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2><AlertTriangle size={20} /> Confirm Delete</h2>
              <button className="btn-icon" onClick={closeDeleteConfirm}><X size={20} /></button>
            </div>
            <div className="delete-confirm-body">
              <p>Are you sure you want to delete this customer? This action cannot be undone.</p>
              <p className="warning-text">Customer: {customerToDelete?.companyName}</p>
              {deleteError && <div className="error-message" style={{ marginTop: '1rem' }}>{deleteError}</div>}
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={closeDeleteConfirm}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleDeleteCustomer}>
                <Trash2 size={16} /> Delete Customer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;
