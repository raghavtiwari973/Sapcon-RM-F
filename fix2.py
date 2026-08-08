import sys

with open(r'src/pages/EmailBuilder.jsx', 'r', encoding='utf-8') as f:
    code = f.read()

# 1. Add currentUser initialization
if "const currentUser" not in code:
    code = code.replace("const [isSending, setIsSending] = useState(false);", "const [isSending, setIsSending] = useState(false);\n  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');")

# 2. Fix sign-off inside JSX (around line 350)
jsx_signoff_old = """                  Thank you,<br/>
                  <strong>The Team</strong>"""
jsx_signoff_new = """                  Thanks and Regards<br/>
                  <strong>{currentUser?.name || 'Sapcon Team'}</strong><br/>
                  Sapcon Instruments Pvt Ltd<br/>
                  p: {currentUser?.phone || currentUser?.phoneNumber || '0731-4757575'} / 0731-4757575<br/>
                  w: <a href="https://sapconinstruments.com" style={{ color: themeColor, textDecoration: 'none' }}>sapconinstruments.com</a><br/>
                  a: 131 Palshikar Colony, Indore<br/>
                  452004, MP"""
code = code.replace(jsx_signoff_old, jsx_signoff_new)

# 3. Fix sign-off inside HTML Generator (around line 220)
html_signoff_old = """                Thank you,<br/>
                <strong>The Team</strong>"""
html_signoff_new = """                Thanks and Regards<br/>
                <strong>${currentUser?.name || 'Sapcon Team'}</strong><br/>
                Sapcon Instruments Pvt Ltd<br/>
                p: ${currentUser?.phone || currentUser?.phoneNumber || '0731-4757575'} / 0731-4757575<br/>
                w: <a href="https://sapconinstruments.com" style="color: ${themeColor}; text-decoration: none;">sapconinstruments.com</a><br/>
                a: 131 Palshikar Colony, Indore<br/>
                452004, MP"""
code = code.replace(html_signoff_old, html_signoff_new)

# 4. Replace Product Manage Box Modal with the exact dropdown content
product_modal_old = """                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>{sstProducts.length} product(s) added.</p>
                    <button onClick={() => setShowCatalogModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: themeColor, color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}>
                      <PlusCircle size={16} /> Add Product
                    </button>
                  </div>"""

product_modal_new = """                  <div style={{ marginBottom: '20px' }}>
                    <div style={{ position: 'relative' }}>
                      <input 
                        type="text"
                        placeholder="Search products to add..."
                        value={catalogSearch}
                        onChange={e => { setCatalogSearch(e.target.value); setIsCatalogDropdownOpen(true); }}
                        onFocus={() => setIsCatalogDropdownOpen(true)}
                        onBlur={() => setTimeout(() => setIsCatalogDropdownOpen(false), 200)}
                        style={{ width: '100%', padding: '12px 15px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none', fontSize: '14px' }}
                      />
                      
                      {isCatalogDropdownOpen && (
                        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', marginTop: '5px', maxHeight: '250px', overflowY: 'auto', zIndex: 50, boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
                          {catalogItems.filter(i => (i.productName || i.name || i.title || '').toLowerCase().includes(catalogSearch.toLowerCase())).length === 0 ? (
                            <div style={{ padding: '15px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>No products found</div>
                          ) : (
                            catalogItems.filter(i => (i.productName || i.name || i.title || '').toLowerCase().includes(catalogSearch.toLowerCase())).map(item => (
                              <div 
                                key={item.id || item._id} 
                                onClick={() => {
                                  if (!sstProducts.find(p => (p.id || p._id) === (item.id || item._id))) {
                                    setSstProducts(prev => [...prev, item]);
                                  }
                                  setCatalogSearch('');
                                }}
                                style={{ padding: '10px 15px', borderBottom: '1px solid #f1f5f9', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px' }}
                              >
                                {item.images && item.images.length > 0 ? (
                                  <img src={item.images[0].url || item.images[0].imagePath || item.images[0]} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px' }} />
                                ) : (
                                  <div style={{ width: '40px', height: '40px', background: '#f1f5f9', borderRadius: '6px' }}></div>
                                )}
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontSize: '14px', color: '#1e293b', fontWeight: '500' }}>{item.productName || item.name || item.title}</div>
                                  <div style={{ fontSize: '12px', color: '#64748b' }}>{item.sku ? `SKU: ${item.sku}` : 'Product'}</div>
                                </div>
                                <PlusCircle size={18} color={themeColor} />
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ marginBottom: '15px' }}>
                    <p style={{ margin: '0 0 10px 0', color: '#64748b', fontSize: '13px', fontWeight: '600', textTransform: 'uppercase' }}>Customer View Preview</p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '15px' }}>
                      {sstProducts.length === 0 && (
                        <div style={{ gridColumn: '1 / -1', padding: '30px', textAlign: 'center', border: '2px dashed #e2e8f0', borderRadius: '8px', color: '#94a3b8', fontSize: '14px' }}>
                          No products added yet. Use the search bar above to add products.
                        </div>
                      )}
                      {sstProducts.map((item, idx) => (
                        <div key={idx} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden', background: '#fff', position: 'relative', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <button 
                            onClick={() => setSstProducts(prev => prev.filter((_, i) => i !== idx))} 
                            style={{ position: 'absolute', top: '8px', right: '8px', background: '#fff', border: '1px solid #f87171', borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444', cursor: 'pointer', zIndex: 10, boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}
                          >
                            <Trash2 size={14}/>
                          </button>
                          
                          {item.images && item.images.length > 0 ? (
                            <img src={item.images[0].url || item.images[0].imagePath || item.images[0]} style={{ width: '100%', height: '140px', objectFit: 'cover' }} />
                          ) : (
                            <div style={{ width: '100%', height: '140px', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '12px' }}>No Image</div>
                          )}
                          
                          <div style={{ padding: '12px' }}>
                            <h4 style={{ margin: '0 0 4px 0', fontSize: '14px', color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.productName || item.name || item.title}</h4>
                            {item.sku && <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '6px' }}>SKU: {item.sku}</div>}
                            {item.price && <div style={{ fontSize: '14px', fontWeight: 'bold', color: themeColor }}>₹1{item.price}</div>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>"""

code = code.replace(product_modal_old, product_modal_new)

# 5. Add catalogSearch and isCatalogDropdownOpen state if not present
if "const [catalogSearch" not in code:
    code = code.replace("const [manageBoxType, setManageBoxType] = useState(null);", "const [manageBoxType, setManageBoxType] = useState(null);\n  const [catalogSearch, setCatalogSearch] = useState('');\n  const [isCatalogDropdownOpen, setIsCatalogDropdownOpen] = useState(false);")

with open(r'src/pages/EmailBuilder.jsx', 'w', encoding='utf-8') as f:
    f.write(code)

print("Done")
