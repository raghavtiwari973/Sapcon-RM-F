import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Search, Package, ChevronLeft, ChevronRight, Eye, X, Plus, Pencil, Trash2, AlertCircle, CheckCircle, AlertTriangle, ShoppingCart, Users, Mail, Send, FileText, Download, Loader, Star, ArrowRight, ArrowLeft, ExternalLink, Grid, List, Cpu } from 'lucide-react';
import api from '../services/api';
import './Products.css';

const EMPTY_FORM = {
  sku: '',
  productName: '',
  categoryId: '',
  brandId: '',
  description: '',
  features: '',
  voltage: '',
  current: '',
  power: '',
  temperature: '',
  material: '',
  stock: '0',
  price: '',
  unit: 'pcs',
  barcode: '',
  warranty: '',
  datasheetUrl: '',
};

const Products = () => {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Layout and Filter state
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [viewMode, setViewMode] = useState('grid');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [activeDetailTab, setActiveDetailTab] = useState('specs');

  // Add / Edit Product state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null); // null = Add mode, number = Edit mode
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formErrors, setFormErrors] = useState([]);
  const [successMsg, setSuccessMsg] = useState('');
  const [selectedImageFiles, setSelectedImageFiles] = useState([]);

  const navigate = useNavigate();

  // Delete confirmation
  const [productToDelete, setProductToDelete] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Fetch categories on mount for search dropdown
  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data.data.categories || []);
    } catch { /* silently fail */ }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [pagination.page]);

  // ----- Delete Product -----
  const openDeleteConfirm = (id) => {
    const product = products.find(p => p.id === id);
    setProductToDelete(product);
    setShowDeleteConfirm(true);
    setDeleteError('');
  };

  const closeDeleteConfirm = () => {
    setProductToDelete(null);
    setShowDeleteConfirm(false);
    setDeleteError('');
  };

  const handleDeleteProduct = async () => {
    if (!productToDelete) return;
    try {
      await api.delete(`/products/${productToDelete.id}`);
      setSuccessMsg('Product deleted successfully!');
      fetchProducts();
      closeDeleteConfirm();
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Failed to delete product');
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const params = { page: pagination.page, limit: pagination.limit };
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/products', { params });
      const d = res.data.data;
      setProducts(d.products || []);
      setPagination(d.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchProducts();
  };

  const viewProduct = async (id) => {
    try {
      setDetailLoading(true);
      const res = await api.get(`/products/${id}`);
      setSelectedProduct(res.data.data.product);
      setActiveImageIndex(0);
      setActiveDetailTab('specs');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to load product details');
    } finally {
      setDetailLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price);
  };

  // ----- Fetch dropdowns -----
  const fetchDropdowns = async () => {
    try {
      const [catRes, prodRes] = await Promise.all([
        api.get('/categories'),
        api.get('/products', { params: { limit: 1000, status: 'All' } }),
      ]);
      setCategories(catRes.data.data.categories || []);
      const brandSet = new Map();
      (prodRes.data.data.products || []).forEach(p => {
        if (p.brand) brandSet.set(p.brand.id, p.brand);
      });
      setBrands(Array.from(brandSet.values()));
    } catch { /* silently fail */ }
  };

  const handleImageFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    setSelectedImageFiles(prev => [...prev, ...selected]);
  };

  const handleRemoveSelectedImageFile = (index) => {
    setSelectedImageFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleDeleteExistingImage = async (imageId) => {
    if (window.confirm('Are you sure you want to delete this product image?')) {
      try {
        await api.delete(`/products/images/${imageId}`);
        // Refresh product details to show updated image list
        if (editingProductId) {
          const res = await api.get(`/products/${editingProductId}`);
          const p = res.data.data.product;
          if (selectedProduct && selectedProduct.id === editingProductId) {
            setSelectedProduct(p);
          }
          // We can force re-render the modal by updating form or trigger state if needed.
          // Since selectedProduct is active, we can also query the list.
          fetchProducts();
        }
        alert('Image deleted successfully!');
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete product image');
      }
    }
  };

  // ----- Open Add Modal -----
  const openAddModal = async () => {
    setForm({ ...EMPTY_FORM });
    setSelectedImageFiles([]);
    setEditingProductId(null);
    setFormError('');
    setFormErrors([]);
    setSuccessMsg('');
    setShowFormModal(true);
    fetchDropdowns();
  };

  // ----- Open Edit Modal -----
  const openEditModal = async (id) => {
    setFormError('');
    setFormErrors([]);
    setSuccessMsg('');
    setSelectedImageFiles([]);
    setEditingProductId(id);
    setShowFormModal(true);
    fetchDropdowns();

    try {
      const res = await api.get(`/products/${id}`);
      const p = res.data.data.product;
      setForm({
        sku: p.sku || '',
        productName: p.productName || '',
        categoryId: p.categoryId?.toString() || '',
        brandId: p.brandId?.toString() || '',
        description: p.description || '',
        features: p.features || '',
        voltage: p.voltage?.toString() || '',
        current: p.current?.toString() || '',
        power: p.power?.toString() || '',
        temperature: p.temperature || '',
        material: p.material || '',
        stock: p.stock?.toString() || '0',
        price: p.price?.toString() || '',
        unit: p.unit || 'pcs',
        barcode: p.barcode || '',
        warranty: p.warranty || '',
        datasheetUrl: p.datasheetUrl || '',
      });
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to load product for editing');
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormErrors([]);
    setSuccessMsg('');

    const payload = {
      sku: form.sku.trim(),
      productName: form.productName.trim(),
      categoryId: parseInt(form.categoryId),
      description: form.description.trim(),
      price: parseFloat(form.price),
      stock: parseInt(form.stock) || 0,
      unit: form.unit.trim() || 'pcs',
    };

    if (form.brandId) payload.brandId = parseInt(form.brandId);
    if (form.voltage) payload.voltage = parseFloat(form.voltage);
    if (form.current) payload.current = parseFloat(form.current);
    if (form.power) payload.power = parseFloat(form.power);
    if (form.features.trim()) payload.features = form.features.trim();
    if (form.temperature.trim()) payload.temperature = form.temperature.trim();
    if (form.material.trim()) payload.material = form.material.trim();
    if (form.barcode.trim()) payload.barcode = form.barcode.trim();
    if (form.warranty.trim()) payload.warranty = form.warranty.trim();
    if (form.datasheetUrl.trim()) payload.datasheetUrl = form.datasheetUrl.trim();

    // Client-side validation
    if (!payload.sku || payload.sku.length < 3) { setFormError('SKU must be at least 3 characters'); return; }
    if (!payload.productName || payload.productName.length < 2) { setFormError('Product name must be at least 2 characters'); return; }
    if (!payload.categoryId || isNaN(payload.categoryId)) { setFormError('Please select a category'); return; }
    if (!payload.description || payload.description.length < 10) { setFormError('Description must be at least 10 characters'); return; }
    if (!payload.price || isNaN(payload.price) || payload.price <= 0) { setFormError('Price must be greater than zero'); return; }

    try {
      setSubmitting(true);
      let targetId = editingProductId;

      if (editingProductId) {
        await api.put(`/products/${editingProductId}`, payload);
        setSuccessMsg('Product updated successfully!');
      } else {
        const res = await api.post('/products', payload);
        targetId = res.data?.data?.product?.id;
        setSuccessMsg('Product created successfully!');
      }

      // If we have selected image files to upload, submit them
      if (targetId && selectedImageFiles.length > 0) {
        const formData = new FormData();
        selectedImageFiles.forEach((file) => {
          formData.append('images', file);
        });
        await api.post(`/products/${targetId}/images`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
      }

      fetchProducts();
      // If we were viewing the edited product, sync details
      if (editingProductId && selectedProduct && selectedProduct.id === editingProductId) {
        const res = await api.get(`/products/${editingProductId}`);
        setSelectedProduct(res.data.data.product);
      }

      setTimeout(() => { setShowFormModal(false); setSuccessMsg(''); setSelectedImageFiles([]); }, 1500);
    } catch (err) {
      const resp = err.response?.data;
      if (resp?.errors && Array.isArray(resp.errors)) setFormErrors(resp.errors);
      setFormError(resp?.message || 'Failed to save product. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const isEditing = editingProductId !== null;

  if (selectedProduct) {
    const appList = selectedProduct.features
      ? selectedProduct.features.split('\n').filter(f => f.trim().length > 0)
      : [
        "Chemical Refining: Used for point level detection in high pressure chemical storage silos.",
        "Food & Beverage Processing: Hygiene-grade stainless steel design suitable for tank overfill protection.",
        "Water & Wastewater Management: Level monitoring in wastewater treatment plants."
      ];

    return (
      <div className="product-detail-page animate-fade-in">
        <div className="detail-header">
          <button className="btn btn-secondary back-btn" onClick={() => setSelectedProduct(null)}>
            <ArrowLeft size={16} /> Back to Catalog
          </button>
        </div>

        <div className="detail-layout">
          {/* Left Column: Image and Applications */}
          <div className="detail-left">
            
            <div className="detail-card card">
              <div className="detail-image-main" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '300px', backgroundColor: 'rgba(59, 130, 246, 0.03)' }}>
                {selectedProduct.images && selectedProduct.images.length > 0 ? (
                  <img
                    src={`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/${selectedProduct.images[activeImageIndex]?.imagePath || selectedProduct.images[0]?.imagePath}`}
                    alt={selectedProduct.productName}
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <Cpu size={120} className="detail-main-icon" />
                )}
              </div>
              {selectedProduct.images && selectedProduct.images.length > 0 && (
                <div className="detail-image-gallery">
                  {selectedProduct.images.map((img, idx) => (
                    <div
                      key={img.id}
                      className={`gallery-thumb ${activeImageIndex === idx ? 'active' : ''}`}
                      onClick={() => setActiveImageIndex(idx)}
                      style={{ overflow: 'hidden' }}
                    >
                      <img src={`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/${img.imagePath}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="detail-applications card">
              <h3>Industrial Applications</h3>
              <div className="applications-list">
                {appList.map((app, index) => {
                  const parts = app.split(':');
                  if (parts.length > 1) {
                    return (
                      <div key={index} className="app-item">
                        <strong>{parts[0]}:</strong>
                        <span>{parts.slice(1).join(':')}</span>
                      </div>
                    );
                  }
                  return (
                    <div key={index} className="app-item">
                      <span>{app}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Title, Details, Specs */}
          <div className="detail-right">
            <div className="detail-info card">
              <span className="detail-category-badge">{selectedProduct.category?.name || 'Sensors'}</span>
              <h2 className="detail-product-name">{selectedProduct.productName}</h2>
              <div className="detail-price-row">
                <span className="detail-price">{formatPrice(selectedProduct.price)}</span>
                <span className={`stock-badge ${selectedProduct.stock > 10 ? 'in-stock' : selectedProduct.stock > 0 ? 'low-stock' : 'out-of-stock'}`}>
                  {selectedProduct.stock > 10 ? 'In Stock' : selectedProduct.stock > 0 ? 'Low Stock' : 'Out of Stock'}
                </span>
              </div>
              <p className="detail-description">{selectedProduct.description}</p>

              <button
                className="btn btn-primary generate-rec-btn"
                onClick={() => navigate('/recommendations', {
                  state: {
                    productId: selectedProduct.id,
                    productName: selectedProduct.productName,
                    categoryName: selectedProduct.category?.name
                  }
                })}
              >
                Generate Product Recommendations
              </button>
            </div>

            <div className="detail-tabs-section card">
              <div className="detail-tabs-header">
                {['specs', 'docs', 'rules'].map((tab) => (
                  <button
                    key={tab}
                    className={`detail-tab-btn ${activeDetailTab === tab ? 'active' : ''}`}
                    onClick={() => setActiveDetailTab(tab)}
                  >
                    {tab === 'specs' && 'Specifications'}
                    {tab === 'docs' && 'Documents'}
                    {tab === 'rules' && 'Trigger Rules'}
                  </button>
                ))}
              </div>

              <div className="detail-tab-content">
                {activeDetailTab === 'specs' && (
                  <table className="specs-table">
                    <tbody>
                      <tr>
                        <td>Standard Certifications</td>
                        <td>{selectedProduct.warranty || 'CE, RoHS, UL Listed'}</td>
                      </tr>
                      <tr>
                        <td>Material Housing</td>
                        <td>{selectedProduct.material || 'Anodized Aluminum'}</td>
                      </tr>
                      <tr>
                        <td>Supply Voltage</td>
                        <td>{selectedProduct.voltage ? `${selectedProduct.voltage}V DC` : '24V DC (Standard)'}</td>
                      </tr>
                      {(selectedProduct.current || selectedProduct.power) && (
                        <>
                          {selectedProduct.current && (
                            <tr>
                              <td>Current Rating</td>
                              <td>{selectedProduct.current} A</td>
                            </tr>
                          )}
                          {selectedProduct.power && (
                            <tr>
                              <td>Power Rating</td>
                              <td>{selectedProduct.power} W</td>
                            </tr>
                          )}
                        </>
                      )}
                      {selectedProduct.temperature && (
                        <tr>
                          <td>Operating Temperature</td>
                          <td>{selectedProduct.temperature}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}

                {activeDetailTab === 'docs' && (
                  <div className="docs-tab">
                    <div className="doc-item">
                      <FileText size={16} />
                      <a href={selectedProduct.datasheetUrl || '#'} target="_blank" rel="noopener noreferrer">
                        Datasheet Specification PDF
                      </a>
                    </div>
                    <div className="doc-item">
                      <FileText size={16} />
                      <a href="#" onClick={(e) => e.preventDefault()}>
                        User Installation Manual
                      </a>
                    </div>
                  </div>
                )}

                {activeDetailTab === 'rules' && (
                  <div className="rules-tab">
                    <ul>
                      <li>
                        <strong>Compatibility Rule:</strong> Must be paired with compatible accessories within the same voltage rating.
                      </li>
                      <li>
                        <strong>Mounting Rule:</strong> Standard DIN-rail or wall mounting brackets required.
                      </li>
                      {selectedProduct.category?.name === 'Human Machine Interface' && (
                        <li>
                          <strong>Network Interface:</strong> Recommends Ethernet Shielded Cable for Modbus/TCP communication.
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const filteredProducts = products.filter(p => {
    if (selectedCategory && selectedCategory !== 'All') {
      return p.category?.name === selectedCategory;
    }
    return true;
  });

  return (
    <div className="products-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Product Catalog</h1>
          {/* <p>Browse industrial sensors, controllers, HMIs, and cabling specifications.</p> */}
        </div>
        <button className="btn btn-primary add-btn" onClick={openAddModal}>
          <Plus size={18} /> Add Product
        </button>
      </div>

      <div className="catalog-filters card">
        <form className="search-form" onSubmit={handleSearch}>
          <div className="search-input-wrap">
            <Search size={18} />
            <input
              type="text"
              className="input"
              placeholder="Search products by name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </form>
        <div className="filter-actions">
          <select
            className="input category-select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
          <div className="view-toggle-btns">
            <button
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="Grid View"
            >
              <Grid size={18} />
            </button>
            <button
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="List View"
            >
              <List size={18} />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="error-container">
          <p className="error-text">{error}</p>
          <button className="btn btn-primary" onClick={fetchProducts}>Retry</button>
        </div>
      )}

      {successMsg && !showFormModal && (
        <div className="success-message" style={{ marginBottom: '1rem' }}>
          <CheckCircle size={18} /> {successMsg}
        </div>
      )}

      {loading && (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading products...</p>
        </div>
      )}

      {!loading && !error && (
        <>
          {viewMode === 'grid' ? (
            <div className="products-grid">
              {filteredProducts.length === 0 && (
                <div className="no-products-found">No products found</div>
              )}
              {filteredProducts.map((p) => (
                <div key={p.id} className="product-card card" onClick={() => viewProduct(p.id)}>
                  <div className="product-card-image-wrap" style={{ position: 'relative', overflow: 'hidden' }}>
                    {p.images && p.images.length > 0 ? (
                      <img
                        src={`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/${p.images.find(img => img.isPrimary)?.imagePath || p.images[0].imagePath}`}
                        alt={p.productName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <Cpu size={48} className="product-card-icon" />
                    )}
                  </div>
                  <div className="product-card-content">
                    <span className="product-card-category">{p.category?.name || 'Sensors'}</span>
                    <h3 className="product-card-title">{p.productName}</h3>
                    <p className="product-card-desc">{p.description}</p>
                    <div className="product-card-footer">
                      <span className="product-card-price">{formatPrice(p.price)}</span>
                      <span className={`stock-badge ${p.stock > 10 ? 'in-stock' : p.stock > 0 ? 'low-stock' : 'out-of-stock'}`}>
                        {p.stock > 10 ? 'In Stock' : p.stock > 0 ? 'Low Stock' : 'Out of Stock'}
                      </span>
                      <div className="product-card-actions" onClick={(e) => e.stopPropagation()}>
                        <button className="btn-icon" onClick={() => viewProduct(p.id)} title="View Details">
                          <Eye size={16} />
                        </button>
                        <button className="btn-icon btn-icon-edit" onClick={() => openEditModal(p.id)} title="Edit Product">
                          <Pencil size={16} />
                        </button>
                        <button className="btn-icon btn-icon-delete" onClick={() => openDeleteConfirm(p.id)} title="Delete Product">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Brand</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                        No products found
                      </td>
                    </tr>
                  )}
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="table-row-hover" onClick={() => viewProduct(p.id)}>
                      <td><code className="sku-code">{p.sku}</code></td>
                      <td className="product-name-cell"><span className="product-name">{p.productName}</span></td>
                      <td>{p.category?.name || '—'}</td>
                      <td>{p.brand?.name || '—'}</td>
                      <td className="price-cell">{formatPrice(p.price)}</td>
                      <td>
                        <span className={`stock-badge ${p.stock > 10 ? 'in-stock' : p.stock > 0 ? 'low-stock' : 'out-of-stock'}`}>
                          {p.stock}
                        </span>
                      </td>
                      <td><span className={`status-badge ${p.status?.toLowerCase()}`}>{p.status}</span></td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="action-btns">
                          <button className="btn-icon" onClick={() => viewProduct(p.id)} title="View Details">
                            <Eye size={16} />
                          </button>
                          <button className="btn-icon btn-icon-edit" onClick={() => openEditModal(p.id)} title="Edit Product">
                            <Pencil size={16} />
                          </button>
                          <button className="btn-icon btn-icon-delete" onClick={() => openDeleteConfirm(p.id)} title="Delete Product">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="pagination">
            <span className="pagination-info">
              Showing {filteredProducts.length} of {pagination.total} products (Page {pagination.page} of {pagination.totalPages})
            </span>
            <div className="pagination-btns">
              <button
                className="btn-icon"
                disabled={pagination.page <= 1}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                className="btn-icon"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </>
      )}

      {/* ===== ADD / EDIT PRODUCT MODAL ===== */}
      {showFormModal && createPortal(
        <div className="modal-overlay" onClick={() => setShowFormModal(false)} style={{ overflowY: 'auto', alignItems: 'flex-start', padding: '2rem 1rem' }}>
          <div className="modal-content card add-product-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '780px', margin: '0 auto', maxHeight: 'none', overflow: 'visible' }}>
            <div className="modal-header">
              <h2>{isEditing ? <><Pencil size={20} /> Edit Product</> : <><Plus size={20} /> Add New Product</>}</h2>
              <button className="btn-icon" onClick={() => setShowFormModal(false)}><X size={20} /></button>
            </div>

            {successMsg && <div className="success-message" style={{ marginBottom: '1rem' }}><CheckCircle size={18} /> {successMsg}</div>}
            {formError && <div className="error-message" style={{ marginBottom: '1rem' }}><AlertCircle size={18} /> {formError}</div>}
            {formErrors.length > 0 && (
              <div className="error-message" style={{ marginBottom: '1rem' }}>
                <AlertCircle size={18} />
                <ul className="error-list">{formErrors.map((e, i) => <li key={i}>{e.field ? `${e.field}: ` : ''}{e.message || e}</li>)}</ul>
              </div>
            )}

            <form className="add-product-form" onSubmit={handleSubmitProduct}>
              <div className="form-section">
                <h4>Basic Information <span className="required-note">* Required</span></h4>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="sku">SKU *</label>
                    <input id="sku" name="sku" className="input" value={form.sku} onChange={handleFormChange} placeholder="e.g. PRD-001" required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="productName">Product Name *</label>
                    <input id="productName" name="productName" className="input" value={form.productName} onChange={handleFormChange} placeholder="e.g. Industrial Relay Module" required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="categoryId">Category *</label>
                    <select id="categoryId" name="categoryId" className="input" value={form.categoryId} onChange={handleFormChange} required>
                      <option value="">Select Category</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="brandId">Brand</label>
                    <select id="brandId" name="brandId" className="input" value={form.brandId} onChange={handleFormChange}>
                      <option value="">None</option>
                      {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="description">Description * <span className="hint">(min 10 chars)</span></label>
                  <textarea id="description" name="description" className="input textarea" value={form.description} onChange={handleFormChange} placeholder="Detailed product description..." rows="3" required />
                </div>
              </div>

              <div className="form-section">
                <h4>Pricing & Inventory</h4>
                <div className="form-row three-col">
                  <div className="form-group">
                    <label htmlFor="price">Price (₹) *</label>
                    <input id="price" name="price" type="number" step="0.01" min="0.01" className="input" value={form.price} onChange={handleFormChange} placeholder="e.g. 1500.00" required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="stock">Stock</label>
                    <input id="stock" name="stock" type="number" min="0" className="input" value={form.stock} onChange={handleFormChange} placeholder="0" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="unit">Unit</label>
                    <input id="unit" name="unit" className="input" value={form.unit} onChange={handleFormChange} placeholder="pcs" />
                  </div>
                </div>
              </div>

              {/* PRODUCT IMAGES UPLOAD SECTION */}
              <div className="form-section">
                <h4>Product Images <span className="optional-note">(Multiple Images Supported)</span></h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <label htmlFor="product-images-input" className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', margin: 0, padding: '0.5rem 1rem' }}>
                      <Plus size={16} /> Add Images
                    </label>
                    <input
                      type="file"
                      id="product-images-input"
                      multiple
                      accept="image/*"
                      onChange={handleImageFileSelect}
                      style={{ display: 'none' }}
                    />
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {selectedImageFiles.length > 0 ? `${selectedImageFiles.length} file(s) selected` : 'No new files chosen'}
                    </span>
                  </div>

                  {selectedImageFiles.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', padding: '0.75rem', border: '1px dashed var(--border)', borderRadius: 'var(--radius-md)', background: 'rgba(255,255,255,0.02)' }}>
                      {selectedImageFiles.map((file, idx) => (
                        <div key={idx} style={{ position: 'relative', width: '80px', height: '80px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                          <img
                            src={URL.createObjectURL(file)}
                            alt="preview"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveSelectedImageFile(idx)}
                            style={{ position: 'absolute', top: 2, right: 2, background: 'rgba(239, 68, 68, 0.9)', color: '#fff', border: 'none', borderRadius: '50%', width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                            title="Remove file"
                          >
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {isEditing && (
                    <div>
                      <h5 style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Existing Product Images:</h5>
                      {products.find(p => p.id === editingProductId)?.images && products.find(p => p.id === editingProductId).images.length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                          {products.find(p => p.id === editingProductId).images.map((img) => (
                            <div key={img.id} style={{ position: 'relative', width: '80px', height: '80px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                              <img src={`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/${img.imagePath}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              <button
                                type="button"
                                onClick={() => handleDeleteExistingImage(img.id)}
                                style={{ position: 'absolute', bottom: 2, right: 2, background: 'rgba(239, 68, 68, 0.9)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)', padding: '0.15rem 0.25rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                title="Delete image"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No existing images.</span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="form-section">
                <h4>Technical Specifications <span className="optional-note">(Optional)</span></h4>
                <div className="form-row three-col">
                  <div className="form-group">
                    <label htmlFor="voltage">Voltage (V)</label>
                    <input id="voltage" name="voltage" type="number" step="0.1" className="input" value={form.voltage} onChange={handleFormChange} placeholder="e.g. 220" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="current">Current (A)</label>
                    <input id="current" name="current" type="number" step="0.01" className="input" value={form.current} onChange={handleFormChange} placeholder="e.g. 5" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="power">Power (W)</label>
                    <input id="power" name="power" type="number" step="0.1" className="input" value={form.power} onChange={handleFormChange} placeholder="e.g. 1100" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="temperature">Temperature Range</label>
                    <input id="temperature" name="temperature" className="input" value={form.temperature} onChange={handleFormChange} placeholder="e.g. -10°C to 80°C" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="material">Material</label>
                    <input id="material" name="material" className="input" value={form.material} onChange={handleFormChange} placeholder="e.g. Aluminium" />
                  </div>
                </div>
              </div>

              <div className="form-section">
                <h4>Additional Details <span className="optional-note">(Optional)</span></h4>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="barcode">Barcode</label>
                    <input id="barcode" name="barcode" className="input" value={form.barcode} onChange={handleFormChange} placeholder="e.g. 8901234567890" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="warranty">Warranty</label>
                    <input id="warranty" name="warranty" className="input" value={form.warranty} onChange={handleFormChange} placeholder="e.g. 2 Years" />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="features">Features</label>
                  <textarea id="features" name="features" className="input textarea" value={form.features} onChange={handleFormChange} placeholder="Key features, one per line..." rows="2" />
                </div>
                <div className="form-group">
                  <label htmlFor="datasheetUrl">Datasheet URL</label>
                  <input id="datasheetUrl" name="datasheetUrl" type="url" className="input" value={form.datasheetUrl} onChange={handleFormChange} placeholder="https://example.com/datasheet.pdf" />
                </div>
              </div>
              <div className="form-actions" style={{ marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowFormModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? (isEditing ? 'Updating...' : 'Creating...') : (isEditing ? 'Update Product' : 'Create Product')}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ===== DELETE CONFIRMATION MODAL ===== */}
      {showDeleteConfirm && createPortal(
        <div className="modal-overlay" onClick={closeDeleteConfirm} style={{ overflowY: 'auto', alignItems: 'center', padding: '2rem 1rem' }}>
          <div className="modal-content card delete-confirm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px', margin: '0 auto', maxHeight: 'none', overflow: 'visible' }}>
            <div className="modal-header">
              <h2><AlertTriangle size={20} /> Confirm Delete</h2>
              <button className="btn-icon" onClick={closeDeleteConfirm}><X size={20} /></button>
            </div>
            <div className="delete-confirm-body">
              <p>Are you sure you want to delete this product? This action cannot be undone.</p>
              <p className="warning-text">Product: {productToDelete?.productName} (SKU: {productToDelete?.sku})</p>
              {deleteError && <div className="error-message" style={{ marginTop: '1rem' }}>{deleteError}</div>}
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={closeDeleteConfirm}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleDeleteProduct}>
                <Trash2 size={16} /> Delete Product
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Products;
