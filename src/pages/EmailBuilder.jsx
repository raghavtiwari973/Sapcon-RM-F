import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Save, Send, Eye, Image as ImageIcon, Box, Award, FileText, X, Trash2, Edit2, PlusCircle, CheckCircle, Sparkles, AlertCircle, Film
} from 'lucide-react';
import api from '../services/api';
import HasPermission from '../components/HasPermission';
import './EmailBuilder.css';

import * as pdfjsLib from 'pdfjs-dist';
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

const PdfThumbnail = ({ fileUrl }) => {
  const containerRef = React.useRef(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    let renderTask = null;
    let loadingTask = null;

    const renderPdf = async () => {
      try {
        loadingTask = pdfjsLib.getDocument(fileUrl);
        const pdf = await loadingTask.promise;
        if (!isMounted) return;
        const page = await pdf.getPage(1);
        if (!isMounted) return;

        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        canvas.style.width = '100%';
        canvas.style.height = 'auto';
        canvas.style.display = 'block';

        renderTask = page.render({ canvasContext: context, viewport: viewport });
        await renderTask.promise;

        if (isMounted && containerRef.current) {
          containerRef.current.innerHTML = '';
          containerRef.current.appendChild(canvas);
          setLoading(false);
        }
      } catch (error) {
        if (error.name !== 'RenderingCancelledException') {
          console.error('Error rendering PDF thumbnail:', error);
        }
        if (isMounted) setLoading(false);
      }
    };
    renderPdf();

    return () => {
      isMounted = false;
      if (renderTask) {
        try { renderTask.cancel(); } catch (e) { }
      }
      if (loadingTask) {
        try { loadingTask.destroy(); } catch (e) { }
      }
    };
  }, [fileUrl]);

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100px', backgroundColor: '#fff' }}>
      {loading && <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Loading...</div>}
      <div ref={containerRef} style={{ display: loading ? 'none' : 'block', width: '100%' }} />
    </div>
  );
};

export default function EmailBuilder() {
  const { templateId: routeTemplateId, id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const templateId = routeTemplateId || id || 'new';

  const [templateName, setTemplateName] = useState('New Campaign Template');
  const [subjectLine, setSubjectLine] = useState('');
  const [greetingText, setGreetingText] = useState('Dear {{name}},');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

  const [isGlobal, setIsGlobal] = useState(false);

  // Notification Toast (Local)
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
  };

  // Core Template State
  const [sstLogo, setSstLogo] = useState('/sapcon_logo.png');
  const [logoAlignment, setLogoAlignment] = useState('center');
  const [sstBanner, setSstBanner] = useState('');
  const [sstBody, setSstBody] = useState('');

  // Action Boxes Data
  const [sstProducts, setSstProducts] = useState([]);
  const [sstCertificates, setSstCertificates] = useState([]);
  const [sstPdfs, setSstPdfs] = useState([]);
  const [sstVideos, setSstVideos] = useState([]);

  // Editable Box Titles
  const [productBoxTitle, setProductBoxTitle] = useState('Product Box');
  const [certificateBoxTitle, setCertificateBoxTitle] = useState('Certificate');
  const [pdfBoxTitle, setPdfBoxTitle] = useState('PDF Document');
  const [videoBoxTitle, setVideoBoxTitle] = useState('Product Videos');

  // Box Modal Manager ('products', 'certificates', 'pdfs', or null)
  const [manageBoxType, setManageBoxType] = useState(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [isCatalogDropdownOpen, setIsCatalogDropdownOpen] = useState(false);

  // Global Properties
  const [themeColor, setThemeColor] = useState('#29447f');
  const [fontFamily, setFontFamily] = useState('sans-serif');

  // Modals
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  // Asset Picker
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState(null);
  const [mediaAssets, setMediaAssets] = useState([]);
  const [mediaFilterType, setMediaFilterType] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [uploadFileType, setUploadFileType] = useState('image');

  // Product Catalog
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [catalogItems, setCatalogItems] = useState([]);


  useEffect(() => {
    fetchMedia();
    fetchProducts();
    if (templateId !== 'new') {
      loadTemplate();
    } else {
      if (location.state?.templateName) {
        setTemplateName(location.state.templateName);
      }

      if (location.state?.fromPdfGenerator) {
        const cd = location.state.clientData || {};
        const td = location.state.triggerData || {};
        const sa = location.state.selectedAccessories || [];

        setSubjectLine(`Your Requested Product Catalog - Sapcon`);
        setGreetingText(`Dear ${cd.contactPerson || 'Client'},`);
        setSstBody(`Please find attached the technical specification catalog we discussed for ${cd.companyName || 'your company'}.\n\nThis catalog includes details for the ${td.productName || 'requested equipment'} and associated recommended accessories.\n\nLet me know if you need any further technical clarification.`);

        const allItems = [{ product: td, isMain: true }, ...sa];
        const mappedProducts = allItems.map((item, i) => {
          const product = item.product || item;
          return {
            id: product.id || `p-${Date.now()}-${i}`,
            productName: product.productName || item.productName || (item.isMain ? 'Main Equipment' : 'Accessory'),
            sku: product.sku || item.sku,
            price: product.price || item.price,
            images: product.images || item.images || []
          };
        });

        setSstProducts(mappedProducts);

        if (location.state.recommendationId && location.state.recommendationId !== '101') {
          setSstPdfs([{
            title: location.state.templateName || 'Generated Product Catalog',
            url: `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/v1/reports/pdf/public/${location.state.recommendationId}`
          }]);
        }
      }
    }
  }, [templateId, location.state]);

  const fetchMedia = async () => {
    try {
      const res = await api.get('/email-marketing/media');
      setMediaAssets(res.data.data.assets || res.data.data.files || res.data.data || []);
    } catch (error) {
      console.error('Failed to load media', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products', { params: { limit: 500 } });
      setCatalogItems(res.data.data.products || res.data.data || []);
    } catch (error) {
      console.error('Failed to load products', error);
    }
  };

  const loadTemplate = async () => {
    setIsLoading(true);
    try {
      const res = await api.get(`/email-marketing/templates/${templateId}`);
      const tpl = res.data.data.template;
      setTemplateName(tpl.name);
      setIsGlobal(tpl.isGlobal || false);

      if (tpl.jsonLayout) {
        const layout = typeof tpl.jsonLayout === 'string' ? JSON.parse(tpl.jsonLayout) : tpl.jsonLayout;
        setSubjectLine(layout.subjectLine || '');
        setSstLogo(layout.sstLogo !== undefined ? layout.sstLogo : '/sapcon_logo.png');
        setLogoAlignment(layout.logoAlignment || 'center');
        setSstBanner(layout.sstBanner || '');
        setSstBody(layout.sstBody || '');
        setGreetingText(layout.greetingText || 'Dear {{name}},');
        setSstProducts(layout.sstProducts || []);
        setSstCertificates(layout.sstCertificates || []);
        setSstPdfs(layout.sstPdfs || []);
        setSstVideos(layout.sstVideos || []);
        setThemeColor(layout.themeColor || '#29447f');
        setFontFamily(layout.fontFamily || 'sans-serif');
        setProductBoxTitle(layout.productBoxTitle || 'Product Box');
        setCertificateBoxTitle(layout.certificateBoxTitle || 'Certificate');
        setPdfBoxTitle(layout.pdfBoxTitle || 'PDF Document');
        setVideoBoxTitle(layout.videoBoxTitle || 'Product Videos');
      }
    } catch (err) {
      alert('Failed to load template');
      navigate('/create-new-campaign');
    }
    setIsLoading(false);
  };

  const handleUploadAsset = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileType', uploadFileType);

    setUploading(true);
    try {
      await api.post('/email-marketing/media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      fetchMedia();
    } catch (err) {
      alert('Upload failed: ' + (err.response?.data?.message || err.message));
    }
    setUploading(false);
  };

  const handleDeleteAsset = async (assetId) => {
    if (!window.confirm('Are you sure you want to delete this asset?')) return;
    try {
      await api.delete(`/email-marketing/media/${assetId}`);
      showToast('Media asset deleted', 'success');
      setMediaAssets(prev => prev.filter(a => a.id !== assetId));
    } catch (err) {
      showToast('Failed to delete asset: ' + (err.response?.data?.message || err.message), 'error');
    }
  };

  const handleSave = async () => {
    if (!subjectLine || subjectLine.trim() === '') {
      showToast('Subject Line is required. Please fill it before saving.', 'error');
      return;
    }
    try {
      const payload = {
        name: templateName,
        type: location.state?.templateType || 'Custom',
        html: generateEmailHtml(),
        jsonLayout: JSON.stringify({
          subjectLine, sstLogo, logoAlignment, sstBanner, sstBody, greetingText, sstProducts, sstCertificates, sstPdfs, sstVideos, themeColor, fontFamily,
          productBoxTitle, certificateBoxTitle, pdfBoxTitle, videoBoxTitle
        }),
        status: 'Active',
        isGlobal
      };

      if (templateId === 'new') {
        await api.post('/email-marketing/templates', payload);
      } else {
        await api.put(`/email-marketing/templates/${templateId}`, payload);
      }
      showToast('Template saved successfully!', 'success');
      navigate('/create-new-campaign');
    } catch (err) {
      showToast('Failed to save template: ' + (err.response?.data?.message || err.message), 'error');
    }
  };

  const handleSendTest = async () => {
    if (!subjectLine || subjectLine.trim() === '') {
      showToast('Subject Line is required. Please fill it before sending.', 'error');
      return;
    }
    if (!testEmail) return;
    setIsSending(true);
    try {
      const payload = {
        email: testEmail,
        subject: subjectLine,
        html: generateEmailHtml()
      };
      await api.post('/email-marketing/campaigns/send-test', payload);
      showToast(`Email dispatched successfully to ${testEmail}!`, 'success');
      setIsSendModalOpen(false);
    } catch (err) {
      showToast('Failed to send email: ' + (err.response?.data?.message || err.message), 'error');
    } finally {
      setIsSending(false);
    }
  };

  const generateEmailHtml = () => {
    const primaryBtnStyle = `background-color: ${themeColor}; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-size: 14px; font-weight: bold; display: inline-block;`;

    const productIds = sstProducts.map(p => p.id || p.productId || p._id).join(',');
    const certUrls = sstCertificates.map(c => encodeURIComponent(c.url)).join(',');
    const pdfUrls = sstPdfs.map(p => encodeURIComponent(p.url)).join(',');
    const videoUrls = sstVideos.map(v => encodeURIComponent(v.url)).join(',');

    const dashboardBase = `${import.meta.env.VITE_APP_URL || 'http://localhost:5173'}/dashboard/USER_TRACKING_CODE`;
    const actionUrl = `${dashboardBase}?products=${productIds}&certs=${certUrls}&pdfs=${pdfUrls}&videos=${videoUrls}&subject=${encodeURIComponent(subjectLine || '')}&greeting=${encodeURIComponent(greetingText || '')}&body=${encodeURIComponent(sstBody || '')}`;

    return `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${subjectLine || templateName}</title>
</head>
<body style="margin: 0; padding: 40px 0; background-color: #f3f4f6; font-family: ${fontFamily};">
  <table width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
          <tr>
            <td style="padding: 40px;">
              
              <!-- Logo -->
              ${sstLogo ? `
              <div style="text-align: ${logoAlignment}; margin-bottom: 20px;">
                <img src="${sstLogo}" alt="Company Logo" style="max-height: 60px; max-width: 100%;" />
              </div>
              ` : ''}

              <!-- Banner Flyer -->
              ${sstBanner ? `
              <div style="text-align: center; margin-bottom: 25px;">
                <img src="${sstBanner}" alt="Banner Flyer" style="max-width: 100%; border-radius: 8px; display: block; margin: 0 auto;" />
              </div>
              ` : ''}

              <!-- Greeting -->
              <h3 style="color: #1f2937; margin-bottom: 20px; font-size: 16px; font-weight: normal;">${greetingText}</h3>

              <!-- Body -->
              <div style="color: #4b5563; font-size: 15px; line-height: 1.6; margin-bottom: 30px; white-space: pre-wrap;">
${sstBody || 'Your email content here...'}
              </div>

              <!-- Action Boxes -->
              ${(sstProducts.length > 0 || sstCertificates.length > 0 || sstPdfs.length > 0 || sstVideos.length > 0) ? `
              <div style="background: #f8fafc; border-radius: 12px; padding: 25px; text-align: center; margin-bottom: 30px;">
                <h4 style="margin: 0 0 20px 0; color: #334155; font-size: 16px;">Attached Documents & Products</h4>
                
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="table-layout: fixed;">
                  <tr>
                    ${sstProducts.length > 0 ? `
                    <td valign="top" style="border: 1px solid #29447f; border-radius: 12px; background: #ffffff; padding: 15px; width: 31%;">
                      <a href="${actionUrl}#products" style="text-decoration: none; display: block; height: 100%;">
                        <table width="100%" height="100%" cellpadding="0" cellspacing="0" border="0" style="min-height: 140px;">
                          <tr>
                            <td align="left" valign="top">
                              <div style="background-color: #29447f15; border-radius: 50%; width: 45px; height: 45px; line-height: 45px; text-align: center; color: #29447f; font-size: 22px; margin-bottom: 12px;">
                                ❖
                              </div>
                              <div style="font-size: 14px; font-weight: bold; color: #29447f; margin-bottom: 2px; line-height: 1.2; height: 34px; overflow: hidden;">${productBoxTitle}</div>
                              <div style="font-size: 24px; font-weight: bold; color: #29447f; margin-bottom: 2px; line-height: 1;">${sstProducts.length}</div>
                              <div style="font-size: 11px; color: #64748b;">Total Boxes</div>
                            </td>
                          </tr>
                        </table>
                      </a>
                    </td>` : ''}

                    ${sstProducts.length > 0 && (sstCertificates.length > 0 || sstPdfs.length > 0 || sstVideos.length > 0) ? `<td style="width: 2.5%;"></td>` : ''}
                    
                    ${sstCertificates.length > 0 ? `
                    <td valign="top" style="border: 1px solid #29447f; border-radius: 12px; background: #ffffff; padding: 15px; width: 31%;">
                      <a href="${actionUrl}#certificates" style="text-decoration: none; display: block; height: 100%;">
                        <table width="100%" height="100%" cellpadding="0" cellspacing="0" border="0" style="min-height: 140px;">
                          <tr>
                            <td align="left" valign="top">
                              <div style="background-color: #29447f15; border-radius: 50%; width: 45px; height: 45px; line-height: 45px; text-align: center; color: #29447f; font-size: 22px; margin-bottom: 12px;">
                                ★
                              </div>
                              <div style="font-size: 14px; font-weight: bold; color: #29447f; margin-bottom: 2px; line-height: 1.2; height: 34px; overflow: hidden;">${certificateBoxTitle}</div>
                              <div style="font-size: 24px; font-weight: bold; color: #29447f; margin-bottom: 2px; line-height: 1;">${sstCertificates.length}</div>
                              <div style="font-size: 11px; color: #64748b;">Total Certificates</div>
                            </td>
                          </tr>
                        </table>
                      </a>
                    </td>` : ''}

                    ${sstCertificates.length > 0 && (sstPdfs.length > 0 || sstVideos.length > 0) ? `<td style="width: 2.5%;"></td>` : ''}
                    
                    ${sstPdfs.length > 0 ? `
                    <td valign="top" style="border: 1px solid #29447f; border-radius: 12px; background: #ffffff; padding: 15px; width: 31%;">
                      <a href="${actionUrl}#pdfs" style="text-decoration: none; display: block; height: 100%;">
                        <table width="100%" height="100%" cellpadding="0" cellspacing="0" border="0" style="min-height: 140px;">
                          <tr>
                            <td align="left" valign="top">
                              <div style="background-color: #29447f15; border-radius: 50%; width: 45px; height: 45px; line-height: 45px; text-align: center; color: #29447f; font-size: 22px; margin-bottom: 12px;">
                                ▤
                              </div>
                              <div style="font-size: 14px; font-weight: bold; color: #29447f; margin-bottom: 2px; line-height: 1.2; height: 34px; overflow: hidden;">${pdfBoxTitle}</div>
                              <div style="font-size: 24px; font-weight: bold; color: #29447f; margin-bottom: 2px; line-height: 1;">${sstPdfs.length}</div>
                              <div style="font-size: 11px; color: #64748b;">Total Documents</div>
                            </td>
                          </tr>
                        </table>
                      </a>
                    </td>` : ''}

                    ${sstPdfs.length > 0 && sstVideos.length > 0 ? `<td style="width: 2.5%;"></td>` : ''}

                    ${sstVideos.length > 0 ? `
                    <td valign="top" style="border: 1px solid #29447f; border-radius: 12px; background: #ffffff; padding: 15px; width: 31%;">
                      <a href="${actionUrl}#videos" style="text-decoration: none; display: block; height: 100%;">
                        <table width="100%" height="100%" cellpadding="0" cellspacing="0" border="0" style="min-height: 140px;">
                          <tr>
                            <td align="left" valign="top">
                              <div style="background-color: #29447f15; border-radius: 50%; width: 45px; height: 45px; line-height: 45px; text-align: center; color: #29447f; font-size: 22px; margin-bottom: 12px;">
                                ▶
                              </div>
                              <div style="font-size: 14px; font-weight: bold; color: #29447f; margin-bottom: 2px; line-height: 1.2; height: 34px; overflow: hidden;">${videoBoxTitle}</div>
                              <div style="font-size: 24px; font-weight: bold; color: #29447f; margin-bottom: 2px; line-height: 1;">${sstVideos.length}</div>
                              <div style="font-size: 11px; color: #64748b;">Total Videos</div>
                            </td>
                          </tr>
                        </table>
                      </a>
                    </td>` : ''}
                  </tr>
                </table>
                
                <!-- View Dashboard Button -->
                <div style="margin-top: 30px;">
                  <a href="${actionUrl}" style="background-color: #29447f; color: #ffffff; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-size: 16px; font-weight: bold; display: inline-block;">View More</a>
                </div>
              </div>
              ` : ''}

              <!-- Sign-off -->
              <div style="color: #4b5563; font-size: 15px; margin-bottom: 40px;">
                Thanks and Regards<br/>
                <strong>${currentUser?.name || 'Sapcon Team'}</strong><br/>
                Sapcon Instruments Pvt Ltd<br/>
                p: ${currentUser?.phone || currentUser?.phoneNumber || '0731-4757575'} / 0731-4757575<br/>
                w: <a href="https://sapconinstruments.com" style="color: ${themeColor}; text-decoration: none;">sapconinstruments.com</a><br/>
                a: 131 Palshikar Colony, Indore<br/>
                452004, MP
              </div>

              <!-- Footer -->
              <div style="margin-top: 40px; text-align: center; font-size: 12px; color: #9ca3af;">
                © ${new Date().getFullYear()} Sapcon Instruments. All rights reserved.
              </div>

            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  };

  const openSendModal = () => {
    setIsSendModalOpen(true);
    setTestEmail('');
  };

  if (isLoading) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading template...</div>;
  }

  return (
    <div className="email-builder-layout">
      {/* Toast Notification */}
      <div className={`toast-notification ${toast.show ? 'show' : ''} ${toast.type}`} role="alert" aria-live="assertive">
        {toast.type === 'success' ? <CheckCircle size={18} /> : (toast.type === 'info' ? <Sparkles size={18} /> : <AlertCircle size={18} />)}
        <span>{toast.message}</span>
      </div>
      <div style={{ height: "calc(100vh - 80px)", display: "flex", flexDirection: "column" }}>
        <header className="builder-header-glass">
          <div className="header-left">
            <button className="btn-icon" onClick={() => navigate('/create-new-campaign')}><ArrowLeft size={18} /></button>
            <div className="template-info">
              <input
                type="text"
                value={templateName}
                onChange={e => setTemplateName(e.target.value)}
                className="template-name-input"
              />
            </div>
          </div>
          <div className="header-center">
          </div>
          <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            {currentUser?.role?.name === 'Super Admin' && (
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: '500', color: '#64748b' }}>
                <div className={`custom-toggle ${isGlobal ? 'active' : ''}`} style={{ zoom: 0.8 }}>
                  <input type="checkbox" checked={isGlobal} onChange={e => setIsGlobal(e.target.checked)} style={{ display: 'none' }} />
                  <div className="toggle-slider"></div>
                </div>
                Global / Pre-built
              </label>
            )}
            <button className="btn-secondary" onClick={() => setIsPreviewModalOpen(true)}><Eye size={14} /> Preview</button>
            <HasPermission required="manage_email_campaigns">
              <button className="btn-secondary" onClick={openSendModal}><Send size={14} /> Send Mail</button>
              {!(isGlobal && currentUser?.role?.name !== 'Super Admin' && currentUser?.role !== 'Super Admin') && (
                <button className="btn-primary" onClick={handleSave}><Save size={14} /> Save</button>
              )}
            </HasPermission>
          </div>
        </header>

        <main className="builder-workspace" style={{ gridTemplateColumns: '1fr 320px', minHeight: 0, flex: 1, overflow: 'hidden' }}>
          <section className="builder-pane center-canvas" style={{ background: '#f1f5f9', overflowY: 'auto', height: '100%', display: 'block', paddingBottom: '40px' }}>
            <div style={{ maxWidth: '700px', margin: '40px auto 0 auto', width: '100%', background: '#fff', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
              <div style={{ padding: '40px' }}>
                <h2 style={{ color: '#1e293b', fontSize: '20px', fontWeight: '600', margin: '0 0 30px 0', textAlign: 'center' }}>Template Design</h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
                  <div>
                    <label style={{ fontSize: '13px', color: '#64748b', fontWeight: '600', marginBottom: '8px', display: 'block', textTransform: 'uppercase' }}>Company Logo</label>
                    <div
                      style={{ position: 'relative', border: '2px dashed #cbd5e1', borderRadius: '8px', padding: '20px', display: 'flex', justifyContent: logoAlignment === 'left' ? 'flex-start' : logoAlignment === 'right' ? 'flex-end' : 'center', alignItems: 'center', gap: '10px', color: '#64748b', backgroundColor: '#f8fafc', transition: 'all 0.2s' }}
                    >
                      {sstLogo ? (
                        <div style={{ position: 'relative', display: 'inline-block' }}>
                          <img src={sstLogo} alt="Logo" style={{ maxHeight: '60px', cursor: 'pointer' }} onClick={() => {
                            setMediaPickerTarget({ type: 'system_saved_logo' });
                            setMediaFilterType('logo');
                            setShowMediaPicker(true);
                          }} />
                          <button onClick={(e) => { e.stopPropagation(); setSstLogo(''); }} style={{ position: 'absolute', top: '-10px', right: '-20px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><X size={12} /></button>
                        </div>
                      ) : (
                        <div onClick={() => {
                          setMediaPickerTarget({ type: 'system_saved_logo' });
                          setMediaFilterType('logo');
                          setShowMediaPicker(true);
                        }} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', width: '100%', justifyContent: 'center' }}>
                          <ImageIcon size={20} />
                          <span>Upload Logo</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '13px', color: '#64748b', fontWeight: '600', marginBottom: '8px', display: 'block', textTransform: 'uppercase' }}>Flyer / Banner Image</label>
                    <div
                      style={{ position: 'relative', border: '2px dashed #cbd5e1', borderRadius: '8px', padding: sstBanner ? '0' : '20px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', color: '#64748b', backgroundColor: '#f8fafc', overflow: 'hidden' }}
                    >
                      {sstBanner ? (
                        <>
                          <img src={sstBanner} alt="Banner" style={{ width: '100%', display: 'block', cursor: 'pointer' }} onClick={() => {
                            setMediaPickerTarget({ type: 'system_saved_banner' });
                            setMediaFilterType('image');
                            setShowMediaPicker(true);
                          }} />
                          <button onClick={(e) => { e.stopPropagation(); setSstBanner(''); }} style={{ position: 'absolute', top: '10px', right: '10px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><X size={14} /></button>
                        </>
                      ) : (
                        <div onClick={() => {
                          setMediaPickerTarget({ type: 'system_saved_banner' });
                          setMediaFilterType('image');
                          setShowMediaPicker(true);
                        }} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', width: '100%', justifyContent: 'center' }}>
                          <ImageIcon size={20} />
                          <span>Upload Flyer / Banner</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ color: '#334155', fontSize: '15px', fontWeight: '500' }}>
                    <input value={greetingText} onChange={e => setGreetingText(e.target.value)} style={{ color: '#334155', fontSize: '15px', fontWeight: '500', border: 'none', background: 'transparent', outline: 'none', width: '100%', marginBottom: '10px' }} title="You can use variables like {{name}}, {{company}}, {{industry}}" />
                  </div>

                  <div>
                    <textarea
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '15px', color: '#334155', fontSize: '15px', minHeight: '150px', backgroundColor: '#ffffff', resize: 'vertical', lineHeight: '1.6', fontFamily: fontFamily }}
                      placeholder="Body of Email lines and effective content..."
                      value={sstBody}
                      onChange={(e) => setSstBody(e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '13px', color: '#64748b', fontWeight: '600', marginBottom: '15px', display: 'block', textTransform: 'uppercase' }}>Action Boxes (Click to edit titles or manage items)</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', justifyContent: 'center', alignItems: 'stretch' }}>

                      {/* Product Box Button */}
                      <div
                        onClick={() => setManageBoxType('products')}
                        style={{ flex: '1 1 140px', minWidth: 0, minHeight: '160px', boxSizing: 'border-box', border: '1px solid #29447f', borderRadius: '12px', padding: '15px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '12px', cursor: 'pointer', backgroundColor: '#ffffff', transition: 'all 0.2s', position: 'relative' }}
                      >
                        <div style={{ background: '#29447f15', borderRadius: '50%', width: '45px', height: '45px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Box size={22} color="#29447f" />
                        </div>
                        <div style={{ flex: 1, textAlign: 'left', width: '100%' }}>
                          <input
                            value={productBoxTitle}
                            onChange={(e) => setProductBoxTitle(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            style={{ fontSize: '14px', color: '#29447f', fontWeight: 'bold', border: 'none', padding: '0', width: '100%', background: 'transparent', outline: 'none', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}
                          />
                          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#29447f', lineHeight: '1' }}>{sstProducts.length}</div>
                          <div style={{ fontSize: '11px', color: '#475569' }}>Total Boxes</div>
                        </div>
                      </div>

                      {/* Certificate Box Button */}
                      <div
                        onClick={() => setManageBoxType('certificates')}
                        style={{ flex: '1 1 140px', minWidth: 0, minHeight: '160px', boxSizing: 'border-box', border: '1px solid #29447f', borderRadius: '12px', padding: '15px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '12px', cursor: 'pointer', backgroundColor: '#ffffff', transition: 'all 0.2s', position: 'relative' }}
                      >
                        <div style={{ background: '#29447f15', borderRadius: '50%', width: '45px', height: '45px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Award size={22} color="#29447f" />
                        </div>
                        <div style={{ flex: 1, textAlign: 'left', width: '100%' }}>
                          <input
                            value={certificateBoxTitle}
                            onChange={(e) => setCertificateBoxTitle(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            style={{ fontSize: '14px', color: '#29447f', fontWeight: 'bold', border: 'none', padding: '0', width: '100%', background: 'transparent', outline: 'none', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}
                          />
                          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#29447f', lineHeight: '1' }}>{sstCertificates.length}</div>
                          <div style={{ fontSize: '11px', color: '#475569' }}>Total Certificates</div>
                        </div>
                      </div>

                      {/* PDF Box Button */}
                      <div
                        onClick={() => setManageBoxType('pdfs')}
                        style={{ flex: '1 1 140px', minWidth: 0, minHeight: '160px', boxSizing: 'border-box', border: '1px solid #29447f', borderRadius: '12px', padding: '15px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '12px', cursor: 'pointer', backgroundColor: '#ffffff', transition: 'all 0.2s', position: 'relative' }}
                      >
                        <div style={{ background: '#29447f15', borderRadius: '50%', width: '45px', height: '45px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <FileText size={22} color="#29447f" />
                        </div>
                        <div style={{ flex: 1, textAlign: 'left', width: '100%' }}>
                          <input
                            value={pdfBoxTitle}
                            onChange={(e) => setPdfBoxTitle(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            style={{ fontSize: '14px', color: '#29447f', fontWeight: 'bold', border: 'none', padding: '0', width: '100%', background: 'transparent', outline: 'none', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}
                          />
                          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#29447f', lineHeight: '1' }}>{sstPdfs.length}</div>
                          <div style={{ fontSize: '11px', color: '#475569' }}>Total Documents</div>
                        </div>
                      </div>

                      {/* Video Box Button */}
                      <div
                        onClick={() => setManageBoxType('videos')}
                        style={{ flex: '1 1 140px', minWidth: 0, minHeight: '160px', boxSizing: 'border-box', border: '1px solid #29447f', borderRadius: '12px', padding: '15px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '12px', cursor: 'pointer', backgroundColor: '#ffffff', transition: 'all 0.2s', position: 'relative' }}
                      >
                        <div style={{ background: '#29447f15', borderRadius: '50%', width: '45px', height: '45px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <span style={{ color: '#29447f', fontSize: '22px' }}>▶</span>
                        </div>
                        <div style={{ flex: 1, textAlign: 'left', width: '100%' }}>
                          <input
                            value={videoBoxTitle}
                            onChange={(e) => setVideoBoxTitle(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            style={{ fontSize: '14px', color: '#29447f', fontWeight: 'bold', border: 'none', padding: '0', width: '100%', background: 'transparent', outline: 'none', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}
                          />
                          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#29447f', lineHeight: '1' }}>{sstVideos.length}</div>
                          <div style={{ fontSize: '11px', color: '#475569' }}>Total Videos</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <hr style={{ borderTop: '1px solid #e2e8f0', borderBottom: 'none', margin: '20px 0' }} />

                  <div style={{ color: '#334155', fontSize: '15px', fontWeight: '500' }}>
                    Thanks and Regards<br />
                    <strong>{currentUser?.name || 'Sapcon Team'}</strong><br />
                    Sapcon Instruments Pvt Ltd<br />
                    p: {currentUser?.phone || currentUser?.phoneNumber || '0731-4757575'} / 0731-4757575<br />
                    w: <a href="https://sapconinstruments.com" style={{ color: themeColor, textDecoration: 'none' }}>sapconinstruments.com</a><br />
                    a: 131 Palshikar Colony, Indore<br />
                    452004, MP
                  </div>

                </div>
              </div>
            </div>
          </section>

          <aside className="builder-pane right-pane" style={{ borderLeft: '1px solid #e2e8f0', height: '100%', overflowY: 'auto' }}>
            <div className="pane-header">
              <h3>Global Properties</h3>
            </div>
            <div style={{ padding: '20px' }}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '12px', color: '#64748b', fontWeight: 'bold', display: 'block', marginBottom: '8px', textTransform: 'uppercase' }}>Subject Line</label>
                <input
                  type="text"
                  placeholder="Enter email subject"
                  value={subjectLine}
                  onChange={e => setSubjectLine(e.target.value)}
                  style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '14px', backgroundColor: '#fff' }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '12px', color: '#64748b', fontWeight: 'bold', display: 'block', marginBottom: '8px', textTransform: 'uppercase' }}>Logo Alignment</label>
                <select
                  value={logoAlignment}
                  onChange={e => setLogoAlignment(e.target.value)}
                  style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '14px', backgroundColor: '#fff' }}
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '12px', color: '#64748b', fontWeight: 'bold', display: 'block', marginBottom: '8px', textTransform: 'uppercase' }}>Theme Color</label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <input
                    type="color"
                    value={themeColor}
                    onChange={e => setThemeColor(e.target.value)}
                    style={{ width: '40px', height: '40px', padding: 0, border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                  />
                  <input
                    type="text"
                    value={themeColor}
                    onChange={e => setThemeColor(e.target.value)}
                    style={{ flex: 1, padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '14px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '12px', color: '#64748b', fontWeight: 'bold', display: 'block', marginBottom: '8px', textTransform: 'uppercase' }}>Font Family</label>
                <select
                  value={fontFamily}
                  onChange={e => setFontFamily(e.target.value)}
                  style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '14px', backgroundColor: '#fff' }}
                >
                  <option value="sans-serif">System Default (Sans Serif)</option>
                  <option value="'Inter', sans-serif">Inter</option>
                  <option value="'Roboto', sans-serif">Roboto</option>
                  <option value="serif">Serif</option>
                  <option value="monospace">Monospace</option>
                </select>
              </div>
            </div>
          </aside>
        </main>
      </div>

      {/* Manage Box Modal (Popup Card) */}
      {manageBoxType && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9000,
          background: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }} onClick={(e) => { if (e.target === e.currentTarget) setManageBoxType(null); }}>
          <div style={{
            background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '600px',
            display: 'flex', flexDirection: 'column', boxShadow: '0 30px 70px rgba(0,0,0,0.3)', overflow: 'hidden'
          }}>
            <div style={{ padding: '20px 25px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f8fafc' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '10px' }}>
                {manageBoxType === 'products' ? <Box size={20} color={themeColor} /> : manageBoxType === 'certificates' ? <Award size={20} color={themeColor} /> : manageBoxType === 'pdfs' ? <FileText size={20} color={themeColor} /> : <span style={{ color: themeColor, fontSize: '20px' }}>▶</span>}
                Manage {manageBoxType === 'products' ? productBoxTitle : manageBoxType === 'certificates' ? certificateBoxTitle : manageBoxType === 'pdfs' ? pdfBoxTitle : videoBoxTitle}
              </h3>
              <button onClick={() => setManageBoxType(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '5px' }}><X size={20} /></button>
            </div>

            <div style={{ padding: '25px', maxHeight: '60vh', overflowY: 'auto' }}>
              {manageBoxType === 'products' && (
                <>
                  <div style={{ marginBottom: '20px' }}>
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
                                onMouseDown={(e) => {
                                  e.preventDefault(); // Prevent input onBlur from firing immediately
                                  if (!sstProducts.find(p => (p.id || p._id) === (item.id || item._id))) {
                                    setSstProducts(prev => [...prev, item]);
                                  }
                                  setCatalogSearch('');
                                  setIsCatalogDropdownOpen(false);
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
                            <Trash2 size={14} />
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
                  </div>

                </>
              )}

              {manageBoxType === 'certificates' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>{sstCertificates.length} certificate(s) added.</p>
                    <button onClick={() => { setMediaPickerTarget({ type: 'wizard_certificate' }); setMediaFilterType('image'); setShowMediaPicker(true); }} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: themeColor, color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}>
                      <PlusCircle size={16} /> Add Certificate
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {sstCertificates.map((c, idx) => (
                      <div key={idx} style={{ padding: '15px', border: '1px solid #e2e8f0', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
                        <span style={{ fontWeight: '500', color: '#1e293b' }}>{c.title}</span>
                        <button onClick={() => setSstCertificates(prev => prev.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={16} /></button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {manageBoxType === 'pdfs' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>{sstPdfs.length} PDF(s) added.</p>
                    <button onClick={() => { setMediaPickerTarget({ type: 'wizard_pdf' }); setMediaFilterType('pdf'); setShowMediaPicker(true); }} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: themeColor, color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}>
                      <PlusCircle size={16} /> Add PDF
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {sstPdfs.map((pdf, idx) => (
                      <div key={idx} style={{ padding: '15px', border: '1px solid #e2e8f0', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
                        <span style={{ fontWeight: '500', color: '#1e293b' }}>{pdf.title}</span>
                        <button onClick={() => setSstPdfs(prev => prev.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={16} /></button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {manageBoxType === 'videos' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>{sstVideos.length} Video(s) added.</p>
                    <button onClick={() => { setMediaPickerTarget({ type: 'wizard_video' }); setMediaFilterType('video'); setShowMediaPicker(true); }} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: themeColor, color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}>
                      <PlusCircle size={16} /> Add Video
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {sstVideos.map((vid, idx) => (
                      <div key={idx} style={{ padding: '15px', border: '1px solid #e2e8f0', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
                        <span style={{ fontWeight: '500', color: '#1e293b' }}>{vid.title}</span>
                        <button onClick={() => setSstVideos(prev => prev.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={16} /></button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div style={{ padding: '15px 25px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', background: '#f8fafc' }}>
              <button onClick={() => setManageBoxType(null)} className="btn-primary" style={{ padding: '10px 20px', background: themeColor, border: 'none', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Media Picker Modal */}
      {showMediaPicker && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 10000,
          background: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }} onClick={(e) => { if (e.target === e.currentTarget) setShowMediaPicker(false); }}>
          <div className="media-modal-glass">
            <div className="media-modal-header">
              <h3 className="media-modal-title">
                Media Library
              </h3>
              <button onClick={() => setShowMediaPicker(false)} className="media-modal-close">✕</button>
            </div>

            <div className="media-modal-toolbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <select
                    value={uploadFileType}
                    onChange={e => setUploadFileType(e.target.value)}
                    className="media-select-input"
                    style={{ height: '36px', padding: '0 0.5rem', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '0.85rem', outline: 'none' }}
                  >
                    <option value="image">Flyer</option>
                    <option value="logo">Logo</option>
                    <option value="pdf">PDF</option>
                    <option value="certificate">Certificate</option>
                    <option value="video">Video</option>
                  </select>
                  <label className="btn-primary" style={{ height: '36px', padding: '0 1rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', margin: 0, boxSizing: 'border-box' }}>
                    {uploading ? 'Uploading...' : 'Choose File'}
                    <input type="file" style={{ display: 'none' }} onChange={handleUploadAsset} disabled={uploading} />
                  </label>
                </div>

                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.5rem', overflowX: 'auto', paddingBottom: '2px' }}>
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'image', label: 'Flyer' },
                    { id: 'logo', label: 'Logo' },
                    { id: 'pdf', label: 'PDF' },
                    { id: 'certificate', label: 'Certificate' },
                    { id: 'video', label: 'Video' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setMediaFilterType(tab.id)}
                      className={`media-filter-btn ${mediaFilterType === tab.id ? 'active' : ''}`}
                      style={{ textTransform: 'none' }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem' }}>
              <div style={{ columnCount: 3, columnGap: '1.25rem' }}>
                {mediaAssets.filter(a => mediaFilterType === 'all' || a.fileType === mediaFilterType || (mediaFilterType === 'image' && a.fileType === 'banner')).map(asset => {
                  const fileUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/${asset.filePath}`;
                  return (
                    <div
                      key={asset.id}
                      onClick={() => {
                        if (mediaPickerTarget) {
                          if (mediaPickerTarget.type === 'system_saved_logo') {
                            setSstLogo(fileUrl);
                          } else if (mediaPickerTarget.type === 'system_saved_banner') {
                            setSstBanner(fileUrl);
                            setSstLogo(''); // Auto remove logo when flyer is added
                          } else if (mediaPickerTarget.type === 'wizard_certificate') {
                            setSstCertificates(prev => [...prev, { url: fileUrl, title: asset.filename }]);
                          } else if (mediaPickerTarget.type === 'wizard_pdf') {
                            setSstPdfs(prev => [...prev, { url: fileUrl, title: asset.filename }]);
                          } else if (mediaPickerTarget.type === 'wizard_video') {
                            setSstVideos(prev => [...prev, { url: fileUrl, title: asset.filename }]);
                          }
                          setShowMediaPicker(false);
                        }
                      }}
                      className="builder-media-card"
                    >
                      <button
                        className="asset-delete-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAsset(asset.id);
                        }}
                        title="Delete Asset"
                      >
                        <Trash2 size={16} />
                      </button>
                      {['image', 'logo', 'banner'].includes(asset.fileType) ? (
                        <div className="media-preview" style={{ display: 'block', height: 'auto', padding: 0 }}>
                          <img src={fileUrl} alt={asset.filename} style={{ width: '100%', height: 'auto', display: 'block' }} loading="lazy" />
                        </div>
                      ) : asset.fileType === 'pdf' ? (
                        <div className="media-preview" style={{ display: 'block', height: 'auto', padding: 0 }}>
                          <PdfThumbnail fileUrl={fileUrl} />
                        </div>
                      ) : asset.fileType === 'video' ? (
                        <div className="media-preview" style={{ display: 'block', height: 'auto', padding: 0 }}>
                          <video src={`${fileUrl}#t=0.1`} style={{ width: '100%', height: 'auto', display: 'block' }} preload="metadata" muted />
                        </div>
                      ) : (
                        <div className="media-preview media-icon-preview">
                          <div className="media-icon">
                            <FileText size={40} />
                          </div>
                        </div>
                      )}
                      <div className="media-info">
                        <div className="media-name" title={asset.filename}>{asset.filename}</div>
                        <div className="media-type">{(asset.fileType === 'image' || asset.fileType === 'banner') ? 'flyer' : asset.fileType}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Catalog Modal */}
      {showCatalogModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 10000,
          background: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }} onClick={(e) => { if (e.target === e.currentTarget) setShowCatalogModal(false); }}>
          <div style={{
            background: '#1e293b', border: '1px solid #334155',
            borderRadius: '14px', width: '100%', maxWidth: '800px', height: '80vh',
            display: 'flex', flexDirection: 'column', boxShadow: '0 30px 70px rgba(0,0,0,0.5)', overflow: 'hidden'
          }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #334155', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>
                Product Catalog
              </h3>
              <button onClick={() => setShowCatalogModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', fontSize: '1.4rem', lineHeight: 1 }}>✕</button>
            </div>

            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #334155' }}>
              <input
                type="text"
                placeholder="Search products..."
                value={catalogSearch}
                onChange={e => setCatalogSearch(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #334155', background: '#0f172a', color: '#f8fafc' }}
              />
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', alignContent: 'start' }}>
              {catalogItems.filter(i => (i.productName || i.name || i.title || '').toLowerCase().includes(catalogSearch.toLowerCase())).map(item => (
                <div key={item.id || item._id} onClick={() => {
                  setSstProducts(prev => [...prev, { title: item.productName || item.name || item.title, id: item.id || item._id }]);
                  setShowCatalogModal(false);
                }} style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', padding: '15px', cursor: 'pointer', color: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {item.images && item.images.length > 0 && (
                    <img src={item.images[0].url || item.images[0].imagePath || item.images[0]} alt="" style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '4px' }} />
                  )}
                  <h4 style={{ margin: '0', fontSize: '14px', lineHeight: '1.3' }}>{item.productName || item.name || item.title}</h4>
                  <div style={{ color: '#3b82f6', fontWeight: 'bold', fontSize: '12px', marginTop: 'auto' }}>+ Add to Email</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* HTML Preview Modal */}
      {isPreviewModalOpen && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 10000,
          background: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div style={{ background: '#f1f5f9', borderRadius: '12px', width: '100%', maxWidth: '1000px', overflow: 'hidden' }}>
            <div style={{ padding: '15px 20px', background: '#fff', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, color: '#1e293b' }}>Live Preview</h3>

              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '5px' }} onClick={() => setIsPreviewModalOpen(false)}><X size={20} /></button>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', backgroundColor: '#e2e8f0', padding: '30px' }}>
              <iframe
                title="Email Preview"
                srcDoc={generateEmailHtml()}
                style={{
                  width: '100%',
                  height: '600px', backgroundColor: '#ffffff', border: 'none', borderRadius: '8px',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.1)'
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Send Test Modal */}
      {isSendModalOpen && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 10000,
          background: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '400px', overflow: 'hidden' }}>
            <div style={{ padding: '15px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Send Test Campaign</h3>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setIsSendModalOpen(false)}><X size={20} /></button>
            </div>
            <div style={{ padding: '20px' }}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500' }}>Recipient Email</label>
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="test@company.com"
                  style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                />
              </div>
            </div>
            <div style={{ padding: '15px 20px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button className="btn-secondary" onClick={() => setIsSendModalOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSendTest} disabled={!testEmail || isSending}>
                {isSending ? 'Sending...' : 'Send Mail Now'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
