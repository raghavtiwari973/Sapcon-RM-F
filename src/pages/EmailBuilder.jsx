import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft, Save, Send, Eye, Trash2, Type, Image as ImageIcon, Divide, 
  MousePointerClick, Box, AlignLeft, Video, Settings, ArrowUp, ArrowDown, Layout, Link as LinkIcon, Sparkles, LayoutDashboard, X, PlusCircle
} from 'lucide-react';
import api from '../services/api';
import './EmailBuilder.css';



// Initial default properties for each block type with universal dimensions
const BLOCKS_SCHEMA = {
  heading: { type: 'heading', name: 'Heading', icon: <Type size={18} />, content: 'Headline Text', color: '#111827', align: 'left', size: '24px', width: '100%', height: 'auto', padding: '10px 0' },
  paragraph: { type: 'paragraph', name: 'Paragraph', icon: <AlignLeft size={18} />, content: 'Enter your text here...', color: '#4b5563', align: 'left', size: '16px', width: '100%', height: 'auto', padding: '5px 0' },
  image: { type: 'image', name: 'Image', icon: <ImageIcon size={18} />, url: '', alt: 'Image', align: 'center', link: '', width: '100%', height: 'auto', padding: '10px 0' },
  video: { type: 'video', name: 'Video', icon: <Video size={18} />, url: '', cover: '', alt: 'Video thumbnail', align: 'center', width: '100%', height: 'auto', padding: '10px 0' },
  logo: { type: 'logo', name: 'Logo', icon: <Layout size={18} />, url: '', align: 'center', width: '150px', height: 'auto', padding: '15px 0' },
  button: { type: 'button', name: 'Button CTA', icon: <MousePointerClick size={18} />, content: 'Click Here', url: '#', bgColor: '#2563EB', color: '#ffffff', align: 'center', radius: '8px', width: 'auto', height: 'auto', padding: '15px 0' },
  dashboard: { type: 'dashboard', name: 'Dashboard CTA', icon: <LayoutDashboard size={18} />, content: 'View Personalized Dashboard', url: 'http://localhost:5173/email/landing/USER_TRACKING_CODE', bgColor: '#10b981', color: '#ffffff', align: 'center', radius: '8px', width: 'auto', height: 'auto', padding: '15px 0' },
  divider: { type: 'divider', name: 'Divider', icon: <Divide size={18} />, color: '#e5e7eb', style: 'solid', thickness: '1px', width: '100%', height: 'auto', padding: '20px 0' },
  card: { type: 'card', name: 'Info Card', icon: <Box size={18} />, title: 'Tutorial Video: Product Setup Tutorial', buttonText: 'Play Demo Tutorial', url: '#', buttonBg: '#ef4444', align: 'center', width: '100%', height: 'auto', padding: '15px 0' },
  product: { 
    type: 'product', name: 'Product Grid', icon: <Box size={18} />, 
    gridColumns: 1, // 1 for list layout, 2+ for grid
    products: [], 
    width: '100%', height: 'auto', padding: '10px 0' 
  }
};

const blockTypesList = Object.values(BLOCKS_SCHEMA);

const PREBUILT_TEMPLATE = [
  { ...BLOCKS_SCHEMA.logo, instanceId: `inst-${Date.now()}-1`, url: 'https://via.placeholder.com/150x50?text=Logo', align: 'center' },
  { ...BLOCKS_SCHEMA.paragraph, instanceId: `inst-${Date.now()}-2`, content: 'Dear Raghav tiwari,', align: 'left', color: '#1f2937', size: '14px' },
  { ...BLOCKS_SCHEMA.paragraph, instanceId: `inst-${Date.now()}-3`, content: 'Based on your automation metrics at Nextzee, our matching engine suggests adding the compact level limit switch to complement your purchased Ultrasonic Transmitter setup. This helps prevent dry-run damage on vessel processing lines in your Automotive plant.', align: 'left', color: '#4b5563', size: '14px' },
  { ...BLOCKS_SCHEMA.product, instanceId: `inst-${Date.now()}-4`, gridColumns: 1, products: [
      { pId: 'p1', title: 'Speed Monitoring and Control for Bucket Elevators (Smart SSI)', price: 'Continuous Monitoring of Speed for Bucket Elevators (Measuring Range -2 to 3000 PPM), with Over speed, Under speed and Missing Bucket Alarms.', image: 'https://via.placeholder.com/150x150?text=SSI', url: 'http://localhost:5173/email/landing/USER_TRACKING_CODE', cta: 'Request Specifications Quotation' },
      { pId: 'p2', title: 'Hydrostatic Pressure Based Level Transmitter', price: 'Suitable for measuring liquid levels in tanks, wells, and open channels. They are used in a variety of Industries, including food, water, oil, chemicals.', image: 'https://via.placeholder.com/150x150?text=Level+Tx', url: 'http://localhost:5173/email/landing/USER_TRACKING_CODE', cta: 'Request Specifications Quotation' }
    ] 
  },
  { ...BLOCKS_SCHEMA.card, instanceId: `inst-${Date.now()}-5`, title: 'Tutorial Video: Product Setup Tutorial', buttonText: '▶ Play Demo Tutorial', buttonBg: '#ef4444', url: 'http://localhost:5173/email/landing/USER_TRACKING_CODE' },
  { ...BLOCKS_SCHEMA.card, instanceId: `inst-${Date.now()}-6`, title: 'Technical Sheet Catalog attached: Overall Analysis.pdf', buttonText: 'Download Catalog', buttonBg: '#ef4444', url: 'http://localhost:5173/email/landing/USER_TRACKING_CODE' },
  { ...BLOCKS_SCHEMA.paragraph, instanceId: `inst-${Date.now()}-7`, content: '© SAPCON Instruments Private Ltd. Sector B, Indore, MP, India.', align: 'center', size: '12px', color: '#9ca3af' }
];

const EmailBuilder = () => {
  const { templateId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [templateName, setTemplateName] = useState(location.state?.templateName || 'New Campaign Template');
  const [subjectLine, setSubjectLine] = useState('');
  const [blocks, setBlocks] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [dbProducts, setDbProducts] = useState([]);

  // Media Picker State
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState(null); // { instanceId, field } e.g., field: 'url', 'cover'
  const [mediaAssets, setMediaAssets] = useState([]);
  const [mediaFilterType, setMediaFilterType] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [uploadFileType, setUploadFileType] = useState('image');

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
      fetchMediaAssets();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to upload media file');
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    api.get('/products', { params: { limit: 200 } })
      .then(res => setDbProducts(res.data.data.products || []))
      .catch(err => console.error('Failed to load products for catalog:', err));
    fetchMediaAssets();
  }, []);

  useEffect(() => {
    if (templateId === 'new') {
      if (location.state?.fromPdfGenerator) {
        const cd = location.state.clientData || {};
        const td = location.state.triggerData || {};
        const sa = location.state.selectedAccessories || [];
        const dashboardUrl = `${window.location.origin}/email/landing/USER_TRACKING_CODE`;

        const mappedProducts = sa.map((acc, i) => {
          const product = acc.product || {};
          let imagePath = product.images?.[0]?.url || product.imageUrl || 'https://via.placeholder.com/150x150?text=Accessory';
          if (imagePath !== 'https://via.placeholder.com/150x150?text=Accessory' && !imagePath.startsWith('http')) {
            imagePath = `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/${imagePath.replace(/^\/+/, '')}`;
          }
          return {
            pId: `p-${Date.now()}-${i}`,
            productId: product.id || null,
            title: product.productName || acc.productName || 'Accessory',
            price: product.price ? `₹${product.price}` : (product.category?.name || acc.categoryName || 'Component'),
            image: imagePath,
            url: dashboardUrl,
            cta: 'View Specifications'
          };
        });

        setBlocks([
          { ...BLOCKS_SCHEMA.logo, instanceId: `inst-${Date.now()}-1`, url: '/sapcon_logo.png', align: 'center' },
          { ...BLOCKS_SCHEMA.paragraph, instanceId: `inst-${Date.now()}-2`, content: `Dear ${cd.contactPerson || 'Customer'},`, align: 'left', color: '#1f2937', size: '16px' },
          { ...BLOCKS_SCHEMA.heading, instanceId: `inst-${Date.now()}-3`, content: 'Your Technical Specification Catalog', align: 'center', size: '22px', color: '#111827' },
          { ...BLOCKS_SCHEMA.paragraph, instanceId: `inst-${Date.now()}-4`, content: `As requested, please find the comprehensive technical product catalog and recommended accessories specification sheet for the <b>${td.productName || 'system'}</b>.`, align: 'left', color: '#4b5563', size: '15px' },
          { ...BLOCKS_SCHEMA.dashboard, instanceId: `inst-${Date.now()}-5`, content: 'View Personalized Dashboard (PDF, Videos, Products)', url: dashboardUrl, bgColor: '#10b981', color: '#ffffff' },
          ...(mappedProducts.length > 0 ? [{ ...BLOCKS_SCHEMA.product, instanceId: `inst-${Date.now()}-6`, gridColumns: 2, products: mappedProducts }] : []),
          { ...BLOCKS_SCHEMA.divider, instanceId: `inst-${Date.now()}-7` },
          { ...BLOCKS_SCHEMA.paragraph, instanceId: `inst-${Date.now()}-8`, content: 'SAPCON Instruments Private Ltd. Indore, India.', align: 'center', size: '12px', color: '#9ca3af' }
        ]);
        setSubjectLine(`Product Catalog Specification Sheet – ${cd.companyName || 'Client'}`);
      } else {
        setBlocks(PREBUILT_TEMPLATE);
        setSubjectLine('Your Personalized Equipment Recommendations');
      }
    } else {
      const fetchTemplate = async () => {
        try {
          const res = await api.get(`/email-marketing/templates/${templateId}`);
          const tmpl = res.data.data.template;
          setTemplateName(tmpl.name);
          
          if (tmpl.jsonLayout) {
            const layout = typeof tmpl.jsonLayout === 'string' ? JSON.parse(tmpl.jsonLayout) : tmpl.jsonLayout;
            setBlocks(layout.blocks || []);
            setSubjectLine(layout.subjectLine || '');
          }
        } catch (err) {
          console.error(err);
          alert('Failed to load template data');
        }
      };
      fetchTemplate();
    }
  }, [templateId]);

  const selectedBlock = blocks.find(b => b.instanceId === selectedId);

  const addBlock = (blockSchema) => {
    const newBlock = { ...blockSchema, instanceId: `inst-${Date.now()}` };
    setBlocks([...blocks, newBlock]);
    setSelectedId(newBlock.instanceId);
  };

  const updateBlock = (instanceId, key, value) => {
    setBlocks(blocks.map(b => b.instanceId === instanceId ? { ...b, [key]: value } : b));
  };

  const removeBlock = (instanceId, e) => {
    if (e) e.stopPropagation();
    setBlocks(blocks.filter(b => b.instanceId !== instanceId));
    if (selectedId === instanceId) setSelectedId(null);
  };

  const moveBlock = (index, direction, e) => {
    if (e) e.stopPropagation();
    if (direction === 'up' && index > 0) {
      const newBlocks = [...blocks];
      [newBlocks[index - 1], newBlocks[index]] = [newBlocks[index], newBlocks[index - 1]];
      setBlocks(newBlocks);
    } else if (direction === 'down' && index < blocks.length - 1) {
      const newBlocks = [...blocks];
      [newBlocks[index + 1], newBlocks[index]] = [newBlocks[index], newBlocks[index + 1]];
      setBlocks(newBlocks);
    }
  };



  // --- Product Grid Functions ---
  const addProductToGrid = (instanceId, catalogItem) => {
    if (!catalogItem) return;
    const block = blocks.find(b => b.instanceId === instanceId);
    if (!block) return;
    
    const newProduct = {
      pId: `p-${Date.now()}`,
      productId: catalogItem.productId || null,
      title: catalogItem.title,
      price: catalogItem.price,
      image: catalogItem.image,
      url: catalogItem.url,
      cta: 'Buy Now'
    };
    
    updateBlock(instanceId, 'products', [...block.products, newProduct]);
  };

  const removeProductFromGrid = (instanceId, productId) => {
    const block = blocks.find(b => b.instanceId === instanceId);
    if (!block) return;
    updateBlock(instanceId, 'products', block.products.filter(p => p.pId !== productId));
  };

  const updateProductInGrid = (instanceId, productId, key, value) => {
    const block = blocks.find(b => b.instanceId === instanceId);
    if (!block) return;
    const updatedProducts = block.products.map(p => p.pId === productId ? { ...p, [key]: value } : p);
    updateBlock(instanceId, 'products', updatedProducts);
  };

  // --- AI Optimization Logic ---
  const handleAiOptimize = async (instanceId, type, currentContent, productId = null) => {
    setIsAiLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate delay
    
    let generatedContent = '';
    if (type === 'heading') {
      generatedContent = 'Unlock Maximum Uptime with Our New Instrumentation';
    } else if (type === 'paragraph') {
      generatedContent = 'Are you looking to optimize your industrial processes? Our latest recommendations are tailored exactly for your plant\'s unique operational profile. Discover how you can increase efficiency by up to 25% today.';
    } else if (type === 'button') {
      generatedContent = 'Secure Your Upgrade Now';
    } else if (type === 'subject') {
      generatedContent = 'Your Personalized Equipment Recommendations are Ready! 🚀';
    } else if (type === 'product_title') {
      generatedContent = `Next-Gen ${currentContent || 'Equipment'}`;
    }

    if (type === 'subject') {
      setSubjectLine(generatedContent);
    } else if (type === 'product_title' && productId) {
      updateProductInGrid(instanceId, productId, 'title', generatedContent);
    } else {
      updateBlock(instanceId, 'content', generatedContent);
    }
    
    setIsAiLoading(false);
  };

  const handleSave = async () => {
    try {
      const payload = {
        name: templateName,
        type: location.state?.templateType || 'Custom',
        html: generateEmailHtml(),
        jsonLayout: JSON.stringify({ subjectLine, blocks }),
        status: 'Active'
      };
      
      if (templateId === 'new') {
        await api.post('/email-marketing/templates', payload);
      } else {
        await api.put(`/email-marketing/templates/${templateId}`, payload);
      }
      alert('Template saved successfully!');
      navigate('/create-new-campaign');
    } catch (err) {
      alert('Failed to save template: ' + (err.response?.data?.message || err.message));
    }
  };

  const openSendModal = () => {
    setIsSendModalOpen(true);
    setTestEmail('');
  };

  const handleSendTest = async () => {
    if (!testEmail) return;
    setIsSending(true);
    
    try {
      const payload = {
        email: testEmail,
        subject: subjectLine || templateName || 'Test Email',
        html: generateEmailHtml()
      };
      await api.post('/email-marketing/campaigns/send-test', payload);
      alert(`Email dispatched successfully to ${testEmail}!`);
      setIsSendModalOpen(false);
    } catch (err) {
      alert('Failed to send email: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsSending(false);
    }
  };

  // ---------------------------------------------------------
  // HTML Generator (for Preview and Sending)
  // ---------------------------------------------------------
  const generateEmailHtml = () => {
    const renderInlineStyle = (styleObj) => {
      return Object.entries(styleObj).map(([k, v]) => {
        const kebabKey = k.replace(/([A-Z])/g, "-$1").toLowerCase();
        return `${kebabKey}:${v};`;
      }).join('');
    };

    const formatUrl = (url) => {
      if (!url || url === '#') return '#';
      if (url.startsWith('/')) return `http://localhost:5173${url}`;
      return url;
    };

    const htmlBlocks = blocks.map(block => {
      let contentHtml = '';
      const baseWrapperStyle = renderInlineStyle({
        textAlign: block.align || 'center',
        padding: block.padding,
        width: block.width === '100%' ? '100%' : 'auto'
      });
      
      switch (block.type) {
        case 'heading':
          contentHtml = `<h2 style="${renderInlineStyle({ color: block.color, textAlign: block.align, fontSize: block.size, margin: 0, padding: block.padding, fontFamily: 'sans-serif', width: block.width, height: block.height })}">${block.content}</h2>`;
          break;
        case 'paragraph':
          contentHtml = `<p style="${renderInlineStyle({ color: block.color, textAlign: block.align, fontSize: block.size, lineHeight: '1.6', margin: 0, padding: block.padding, fontFamily: 'sans-serif', width: block.width, height: block.height })}">${block.content}</p>`;
          break;
        case 'image':
          contentHtml = `<div style="${baseWrapperStyle}">
            ${block.link ? `<a href="${formatUrl(block.link)}" target="_blank">` : ''}
            <img src="${block.url || 'https://via.placeholder.com/600x300?text=Placeholder+Image'}" alt="${block.alt}" style="width: ${block.width}; height: ${block.height}; max-width: 100%; border-radius: 4px; display: inline-block;" />
            ${block.link ? `</a>` : ''}
          </div>`;
          break;
        case 'video':
          contentHtml = `<div style="${baseWrapperStyle}">
             <a href="${formatUrl(block.url) || '#'}" target="_blank" style="text-decoration: none;">
               <div style="position: relative; display: inline-block; width: ${block.width}; height: ${block.height};">
                 <img src="${block.cover || 'https://via.placeholder.com/600x350?text=Video+Thumbnail'}" alt="Video Cover" style="width: 100%; height: 100%; object-fit: cover; max-width: 600px; border-radius: 8px;" />
                 <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); background: rgba(0,0,0,0.5); padding: 15px; border-radius: 50%; color: white; font-family: sans-serif; font-size: 24px;">▶</div>
               </div>
             </a>
          </div>`;
          break;
        case 'logo':
          contentHtml = `<div style="${baseWrapperStyle}">
            <img src="${block.url || 'https://via.placeholder.com/150x60?text=LOGO'}" alt="Company Logo" style="width: ${block.width}; height: ${block.height}; max-width: 100%;" />
          </div>`;
          break;
        case 'button':
        case 'dashboard':
          const dashUrl = block.type === 'dashboard' ? 'http://localhost:5173/email/landing/USER_TRACKING_CODE' : formatUrl(block.url);
          contentHtml = `<div style="${baseWrapperStyle}">
            <a href="${dashUrl}" target="_blank" style="${renderInlineStyle({
              display: 'inline-block', backgroundColor: block.bgColor, color: block.color, 
              padding: '12px 24px', borderRadius: block.radius, textDecoration: 'none', 
              fontWeight: 'bold', fontFamily: 'sans-serif',
              width: block.width !== '100%' ? block.width : 'auto', 
              height: block.height
            })}">
              ${block.content}
            </a>
          </div>`;
          break;
        case 'card':
          contentHtml = `<div style="${baseWrapperStyle}">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 10px;">
              <tr>
                <td style="border: 1px solid #e2e8f0; border-radius: 8px; background-color: #f8fafc; padding: 20px; text-align: center; font-family: sans-serif;">
                  <p style="margin: 0 0 15px 0; font-size: 14px; color: #374151; font-weight: 600;">${block.title}</p>
                  <a href="http://localhost:5173/email/landing/USER_TRACKING_CODE" target="_blank" style="background-color: ${block.buttonBg}; color: #ffffff; padding: 8px 24px; border-radius: 6px; text-decoration: none; font-size: 14px; display: inline-block; font-weight: bold;">${block.buttonText}</a>
                </td>
              </tr>
            </table>
          </div>`;
          break;
        case 'divider':
          contentHtml = `<hr style="${renderInlineStyle({ borderColor: block.color, borderStyle: block.style, borderWidth: block.thickness, borderTop: 'none', padding: block.padding, width: block.width })}" />`;
          break;
        case 'product':
          if (!block.products || block.products.length === 0) {
             contentHtml = `<div style="${baseWrapperStyle}; border: 1px dashed #ccc; padding: 20px; color: #999;">Empty Product Grid</div>`;
             break;
          }
          const colWidth = Math.floor(100 / block.gridColumns);
          const tdStyles = `width: ${colWidth}%; padding: 10px; vertical-align: top; font-family: sans-serif;`;
          
          let rowsHtml = '';
          if (block.gridColumns === 1) {
            block.products.forEach(p => {
              rowsHtml += `<tr>
                <td style="padding: 15px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #f8fafc; margin-bottom: 15px; display: block;">
                  <table width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td width="100" valign="top">
                        <img src="${p.image || 'https://via.placeholder.com/200x200?text=Product'}" alt="${p.title}" style="width: 100px; height: 100px; object-fit: contain; border-radius: 4px; background: white; padding: 5px;" />
                      </td>
                      <td valign="top" style="padding-left: 20px; font-family: sans-serif; text-align: left;">
                        <h4 style="margin: 0 0 8px 0; font-size: 15px; color: #111827;">${p.title}</h4>
                        <p style="margin: 0 0 12px 0; font-size: 13px; color: #6b7280; line-height: 1.5;">${p.price}</p>
                        <a href="${formatUrl(p.url)}" target="_blank" style="background-color: #1f2937; color: #ffffff; padding: 8px 16px; border-radius: 4px; text-decoration: none; font-size: 13px; display: inline-block; font-weight: bold;">${p.cta}</a>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              <tr><td height="10"></td></tr>`;
            });
          } else {
            for (let i = 0; i < block.products.length; i += block.gridColumns) {
              const rowProducts = block.products.slice(i, i + block.gridColumns);
              let rowCells = '';
              
              // Fill actual products
              rowProducts.forEach(p => {
                rowCells += `<td style="${tdStyles}">
                  <div style="border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background-color: #ffffff; text-align: center; padding-bottom: 15px;">
                    <img src="${p.image || 'https://via.placeholder.com/200x200?text=Product'}" alt="${p.title}" style="width: 100%; height: auto; display: block; border-bottom: 1px solid #e2e8f0; margin-bottom: 10px;" />
                    <h4 style="margin: 0 10px 5px 10px; font-size: 16px; color: #111827;">${p.title}</h4>
                    <p style="margin: 0 10px 10px 10px; font-weight: bold; color: #2563EB;">${p.price}</p>
                    <a href="${formatUrl(p.url)}" target="_blank" style="background-color: #111827; color: #ffffff; padding: 8px 16px; border-radius: 4px; text-decoration: none; font-size: 14px; display: inline-block;">${p.cta}</a>
                  </div>
                </td>`;
              });
  
              // Fill empty cells if the row isn't full (required for HTML table structure)
              const emptyCellsCount = block.gridColumns - rowProducts.length;
              for (let j = 0; j < emptyCellsCount; j++) {
                 rowCells += `<td style="${tdStyles}"></td>`;
              }
  
              rowsHtml += `<tr>${rowCells}</tr>`;
            }
          }

          contentHtml = `<div style="${baseWrapperStyle}">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="table-layout: fixed;">
              ${rowsHtml}
            </table>
          </div>`;
          break;
        default:
          contentHtml = '';
      }
      return `<div>${contentHtml}</div>`;
    }).join('\n');

    return `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${subjectLine || templateName}</title>
</head>
<body style="margin: 0; padding: 40px 0; background-color: #f3f4f6; font-family: sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
          <tr>
            <td style="padding: 40px;">
              ${htmlBlocks}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  };

  // ---------------------------------------------------------
  // Renderers for Canvas (Editor View)
  // ---------------------------------------------------------
  const renderCanvasBlock = (block) => {
    const baseWrapperStyle = {
      textAlign: block.align || 'center',
      padding: block.padding,
      width: block.width === '100%' ? '100%' : 'auto',
      boxSizing: 'border-box'
    };

    switch (block.type) {
      case 'heading':
        return <h2 style={{ color: block.color, textAlign: block.align, fontSize: block.size, margin: 0, padding: block.padding, width: block.width, height: block.height }}>{block.content}</h2>;
      case 'paragraph':
        return <p style={{ color: block.color, textAlign: block.align, fontSize: block.size, lineHeight: '1.6', margin: 0, padding: block.padding, width: block.width, height: block.height }}>{block.content}</p>;
      case 'image':
        return (
          <div style={baseWrapperStyle}>
            {block.url ? (
               <img src={block.url} alt={block.alt} style={{ width: block.width, height: block.height, maxWidth: '100%', borderRadius: '4px' }} />
            ) : (
               <div className="canvas-placeholder-media" style={{ width: block.width, height: block.height || '200px' }}><ImageIcon size={32} /><span>Upload Image</span></div>
            )}
          </div>
        );
      case 'video':
        return (
          <div style={baseWrapperStyle}>
            {block.cover ? (
               <div className="video-preview-wrapper" style={{ position: 'relative', display: 'inline-block', width: block.width, height: block.height }}>
                 <img src={block.cover} alt="Video Cover" style={{ width: '100%', height: '100%', objectFit: 'cover', maxWidth: '600px', borderRadius: '8px' }} />
                 <div className="play-icon-overlay"><Video size={48} /></div>
               </div>
            ) : (
               <div className="canvas-placeholder-media" style={{ width: block.width, height: block.height || '200px' }}><Video size={32} /><span>Upload Video Thumbnail</span></div>
            )}
          </div>
        );
      case 'logo':
        return (
          <div style={baseWrapperStyle}>
            {block.url ? (
               <img src={block.url} alt="Company Logo" style={{ width: block.width, height: block.height, maxWidth: '100%' }} />
            ) : (
               <div className="canvas-placeholder-media" style={{ width: block.width, height: block.height || '60px', margin: block.align === 'center' ? '0 auto' : '0' }}><Layout size={24} /></div>
            )}
          </div>
        );
      case 'button':
      case 'dashboard':
        return (
          <div style={baseWrapperStyle}>
            <a href={block.url} onClick={e=>e.preventDefault()} style={{
              display: 'inline-block', backgroundColor: block.bgColor, color: block.color, 
              padding: '12px 24px', borderRadius: block.radius, textDecoration: 'none', 
              fontWeight: 'bold', fontFamily: 'sans-serif',
              width: block.width !== '100%' ? block.width : 'auto', height: block.height
            }}>
              {block.content}
            </a>
          </div>
        );
      case 'card':
        return (
          <div style={{ ...baseWrapperStyle, padding: '10px 0' }}>
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', background: '#f8fafc', padding: '20px', textAlign: 'center' }}>
              <p style={{ margin: '0 0 15px 0', fontSize: '14px', color: '#374151', fontWeight: '600' }}>{block.title}</p>
              <button style={{ background: block.buttonBg, color: '#fff', padding: '8px 24px', border: 'none', borderRadius: '6px', fontSize: '14px', fontWeight: 'bold' }}>{block.buttonText}</button>
            </div>
          </div>
        );
      case 'divider':
        return <hr style={{ borderColor: block.color, borderStyle: block.style, borderWidth: block.thickness, borderTop: 'none', margin: 0, padding: block.padding, width: block.width }} />;
      case 'product':
        return (
          <div style={baseWrapperStyle}>
            {(!block.products || block.products.length === 0) ? (
              <div className="canvas-placeholder-media"><Box size={32} /><span>Add Products via Properties Panel</span></div>
            ) : (
              <div className={`canvas-product-grid ${block.gridColumns === 1 ? 'list-layout' : ''}`} style={block.gridColumns > 1 ? { gridTemplateColumns: `repeat(${block.gridColumns}, 1fr)` } : {}}>
                {block.products.map(p => (
                  <div key={p.pId} className={`cpg-item ${block.gridColumns === 1 ? 'horizontal' : ''}`}>
                    <img src={p.image} alt={p.title} />
                    <div className="cpg-content">
                      <h4>{p.title}</h4>
                      <p className="price">{p.price}</p>
                      <button>{p.cta}</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      default:
        return <div>Unknown Block</div>;
    }
  };

  // ---------------------------------------------------------
  // Inspector Forms
  // ---------------------------------------------------------
  const renderInspector = () => {
    if (!selectedBlock) {
      return (
        <div className="inspector-placeholder">
          <Settings size={48} className="muted-icon" />
          <p>Select a component on the canvas to edit its properties, sizes, and layout.</p>
        </div>
      );
    }

    const { type, instanceId } = selectedBlock;

    return (
      <div className="inspector-panel-content animate-fade-in">
        <div className="inspector-header">
          <h3>{selectedBlock.name} Settings</h3>
          <button className="btn-danger-icon" onClick={(e) => removeBlock(instanceId, e)} title="Delete Component"><Trash2 size={16}/></button>
        </div>

        <div className="inspector-form">
          {/* Universal Sizing Section */}
          <div className="form-section">
            <h4 className="section-title">Dimensions & Spacing</h4>
            <div className="form-group-row">
              <div className="form-group half">
                <label>Width</label>
                <input type="text" placeholder="e.g. 100%, 300px" value={selectedBlock.width || ''} onChange={(e) => updateBlock(instanceId, 'width', e.target.value)} />
              </div>
              <div className="form-group half">
                <label>Height</label>
                <input type="text" placeholder="e.g. auto, 200px" value={selectedBlock.height || ''} onChange={(e) => updateBlock(instanceId, 'height', e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label>Padding (Top Right Bottom Left)</label>
              <input type="text" placeholder="e.g. 10px 0 10px 0" value={selectedBlock.padding || ''} onChange={(e) => updateBlock(instanceId, 'padding', e.target.value)} />
            </div>
          </div>

          <hr className="inspector-divider" />

          {/* Component Specific Settings */}
          {['heading', 'paragraph', 'button', 'dashboard'].includes(type) && (
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <label style={{ margin: 0 }}>Text Content</label>
                <button 
                  className={`ai-optimize-btn ${isAiLoading ? 'loading' : ''}`}
                  onClick={() => handleAiOptimize(instanceId, type, selectedBlock.content)}
                  disabled={isAiLoading}
                >
                  <Sparkles size={12} /> {isAiLoading ? 'Optimizing...' : 'AI Optimize'}
                </button>
              </div>
              {type === 'paragraph' ? (
                <textarea rows="4" value={selectedBlock.content} onChange={(e) => updateBlock(instanceId, 'content', e.target.value)} />
              ) : (
                <input type="text" value={selectedBlock.content} onChange={(e) => updateBlock(instanceId, 'content', e.target.value)} />
              )}
            </div>
          )}

          {['heading', 'paragraph', 'image', 'video', 'logo', 'button', 'dashboard'].includes(type) && (
            <div className="form-group">
              <label>Alignment</label>
              <select value={selectedBlock.align} onChange={(e) => updateBlock(instanceId, 'align', e.target.value)}>
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
          )}

          {['heading', 'paragraph', 'button', 'dashboard'].includes(type) && (
            <div className="form-group color-group">
              <label>Text Color</label>
              <div className="color-picker-wrap">
                <input type="color" value={selectedBlock.color} onChange={(e) => updateBlock(instanceId, 'color', e.target.value)} />
                <span>{selectedBlock.color}</span>
              </div>
            </div>
          )}
          
          {['button', 'dashboard', 'card'].includes(type) && (
            <div className="form-group color-group">
              <label>Button Color</label>
              <div className="color-picker-wrap">
                <input type="color" value={selectedBlock.buttonBg || selectedBlock.bgColor} onChange={(e) => updateBlock(instanceId, type === 'card' ? 'buttonBg' : 'bgColor', e.target.value)} />
                <span>{selectedBlock.buttonBg || selectedBlock.bgColor}</span>
              </div>
            </div>
          )}

          {['image', 'button', 'card'].includes(type) && (
            <div className="form-group">
              <label>Link URL (Target)</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input type="url" value={selectedBlock.link || selectedBlock.url || ''} onChange={(e) => updateBlock(instanceId, type === 'image' ? 'link' : 'url', e.target.value)} placeholder="https://" style={{ flex: 1 }} />
                <button 
                  className="btn-secondary" 
                  onClick={() => {
                    setMediaPickerTarget({ instanceId, field: type === 'image' ? 'link' : 'url' });
                    setMediaFilterType('all');
                    setShowMediaPicker(true);
                  }}
                  style={{ whiteSpace: 'nowrap', padding: '0 0.8rem' }}
                >
                  Pick Media
                </button>
              </div>
            </div>
          )}

          {type === 'dashboard' && (
            <div className="form-group">
              <label>Link URL (Target)</label>
              <input type="text" value="Auto-generated Dashboard Link" disabled style={{ backgroundColor: '#f1f5f9', color: '#94a3b8', cursor: 'not-allowed' }} />
              <small style={{ color: '#10b981', display: 'block', marginTop: '6px', fontSize: '11px', lineHeight: '1.4' }}>
                This button automatically generates a unique tracking link to the user's personalized dashboard when the email is sent.
              </small>
            </div>
          )}

          {type === 'card' && (
            <div className="form-section">
              <div className="form-group">
                <label>Card Title</label>
                <input type="text" value={selectedBlock.title} onChange={(e) => updateBlock(instanceId, 'title', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Button Text</label>
                <input type="text" value={selectedBlock.buttonText} onChange={(e) => updateBlock(instanceId, 'buttonText', e.target.value)} />
              </div>
            </div>
          )}

          {['image', 'logo'].includes(type) && (
            <div className="form-group">
              <label>Image Source URL</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input type="url" value={selectedBlock.url || ''} onChange={(e) => updateBlock(instanceId, 'url', e.target.value)} placeholder="https://" style={{ flex: 1 }} />
                <button 
                  className="btn-secondary" 
                  onClick={() => {
                    setMediaPickerTarget({ instanceId, field: 'url' });
                    setMediaFilterType(type === 'logo' ? 'logo' : 'image');
                    setShowMediaPicker(true);
                  }}
                  style={{ whiteSpace: 'nowrap', padding: '0 0.8rem' }}
                >
                  Pick Media
                </button>
              </div>
            </div>
          )}

          {type === 'video' && (
            <>
              <div className="form-group">
                <label>Video URL (YouTube/Vimeo/Hosted)</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input type="url" placeholder="https://..." value={selectedBlock.url || ''} onChange={(e) => updateBlock(instanceId, 'url', e.target.value)} style={{ flex: 1 }} />
                  <button 
                    className="btn-secondary" 
                    onClick={() => {
                      setMediaPickerTarget({ instanceId, field: 'url' });
                      setMediaFilterType('video');
                      setShowMediaPicker(true);
                    }}
                    style={{ whiteSpace: 'nowrap', padding: '0 0.8rem' }}
                  >
                    Pick Media
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label>Custom Cover Image (Thumbnail)</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input type="url" value={selectedBlock.cover || ''} onChange={(e) => updateBlock(instanceId, 'cover', e.target.value)} placeholder="https://" style={{ flex: 1 }} />
                  <button 
                    className="btn-secondary" 
                    onClick={() => {
                      setMediaPickerTarget({ instanceId, field: 'cover' });
                      setMediaFilterType('image');
                      setShowMediaPicker(true);
                    }}
                    style={{ whiteSpace: 'nowrap', padding: '0 0.8rem' }}
                  >
                    Pick Media
                  </button>
                </div>
              </div>
            </>
          )}

          {type === 'divider' && (
            <>
              <div className="form-group color-group">
                <label>Line Color</label>
                <div className="color-picker-wrap">
                  <input type="color" value={selectedBlock.color} onChange={(e) => updateBlock(instanceId, 'color', e.target.value)} />
                  <span>{selectedBlock.color}</span>
                </div>
              </div>
              <div className="form-group">
                <label>Style</label>
                <select value={selectedBlock.style} onChange={(e) => updateBlock(instanceId, 'style', e.target.value)}>
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>
              </div>
            </>
          )}

          {/* Product Grid Settings */}
          {type === 'product' && (
            <div className="form-section">
              <div className="form-group">
                <label>Grid Columns</label>
                <select value={selectedBlock.gridColumns} onChange={(e) => updateBlock(instanceId, 'gridColumns', parseInt(e.target.value))}>
                  <option value={1}>1 Column (1x1)</option>
                  <option value={2}>2 Columns (2x2)</option>
                  <option value={3}>3 Columns (3x3)</option>
                  <option value={4}>4 Columns (4x4)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Add Product to Grid</label>
                <select 
                  onChange={(e) => {
                    if (e.target.value) {
                      const item = dbProducts.find(c => String(c.id) === e.target.value);
                      if (item) {
                        const formattedItem = {
                           title: item.productName,
                           price: `₹${item.price}`,
                           image: item.images?.[0]?.url || 'https://via.placeholder.com/150',
                           url: '#',
                           productId: item.id
                        };
                        addProductToGrid(instanceId, formattedItem);
                      }
                      e.target.value = ""; // reset dropdown
                    }
                  }}
                  defaultValue=""
                >
                  <option value="" disabled>-- Select from Catalog --</option>
                  {dbProducts.map(c => (
                    <option key={c.id} value={c.id}>{c.productName}</option>
                  ))}
                </select>
              </div>

              <div className="grid-items-manager">
                {selectedBlock.products?.map((p, idx) => (
                  <div key={p.pId} className="grid-item-editor">
                    <div className="gie-header">
                      <strong>Product {idx + 1}</strong>
                      <button className="btn-danger-icon" onClick={() => removeProductFromGrid(instanceId, p.pId)}><Trash2 size={14}/></button>
                    </div>
                    <div className="form-group">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <label style={{ margin: 0 }}>Title</label>
                        <button 
                          className={`ai-optimize-btn small ${isAiLoading ? 'loading' : ''}`}
                          onClick={() => handleAiOptimize(instanceId, 'product_title', p.title, p.pId)}
                          disabled={isAiLoading}
                        >
                          <Sparkles size={10} /> AI Gen
                        </button>
                      </div>
                      <input type="text" value={p.title} onChange={(e) => updateProductInGrid(instanceId, p.pId, 'title', e.target.value)} />
                    </div>
                    <div className="form-group-row">
                      <div className="form-group half">
                        <label>Price</label>
                        <input type="text" value={p.price} onChange={(e) => updateProductInGrid(instanceId, p.pId, 'price', e.target.value)} />
                      </div>
                      <div className="form-group half">
                        <label>Button</label>
                        <input type="text" value={p.cta} onChange={(e) => updateProductInGrid(instanceId, p.pId, 'cta', e.target.value)} />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Target URL</label>
                      <input type="url" value={p.url} onChange={(e) => updateProductInGrid(instanceId, p.pId, 'url', e.target.value)} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="email-builder-layout">
      {/* Top Header */}
      <header className="builder-header-glass">
        <div className="header-left">
          <button className="icon-btn back-btn" onClick={() => navigate(-1)}><ArrowLeft size={18}/></button>
          <div className="header-titles">
            <input 
              type="text" 
              className="template-name-input" 
              value={templateName} 
              onChange={(e) => setTemplateName(e.target.value)} 
              placeholder="Campaign Name"
            />
            <div className="ai-subject-wrapper">
              <input 
                type="text" 
                className="subject-line-input"
                placeholder="Email Subject Line..."
                value={subjectLine}
                onChange={(e) => setSubjectLine(e.target.value)}
              />
              <button 
                className={`ai-optimize-btn small ${isAiLoading ? 'loading' : ''}`}
                onClick={() => handleAiOptimize('global', 'subject', subjectLine)}
                title="Generate Subject Line with AI"
              >
                <Sparkles size={14} /> AI
              </button>
            </div>
          </div>
          <span className="badge-draft">Draft</span>
        </div>
        <div className="header-right">
          <button className="btn-secondary" onClick={openSendModal}><Send size={14}/> Send Email</button>
          <button className="btn-secondary" onClick={() => setIsPreviewModalOpen(true)}><Eye size={14}/> Preview</button>
          <button className="btn-primary save-btn" onClick={handleSave}><Save size={14}/> Save & Close</button>
        </div>
      </header>

      {/* Main 3-Pane Workspace */}
      <main className="builder-workspace">
        
        {/* Left Pane: Component Library */}
        <aside className="builder-pane left-pane">
          <div className="pane-header">
            <h3>Components Library</h3>
          </div>
          <div className="components-grid">
            {blockTypesList.map((block) => (
              <button 
                key={block.type} 
                className="component-btn" 
                onClick={() => addBlock(block)}
                title={`Click to add ${block.name}`}
              >
                <div className="icon-wrapper">{block.icon}</div>
                <span>{block.name}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Center Pane: Live Canvas */}
        <section className="builder-pane center-canvas">
          <div className="canvas-wrapper">
            <div className="email-canvas-document">
              {blocks.length === 0 ? (
                <div className="empty-canvas-prompt">
                  <MousePointerClick size={48} className="muted-icon" />
                  <h2>Start Building Your Email</h2>
                  <p>Click on components from the left panel to add them to your email layout.</p>
                </div>
              ) : (
                blocks.map((block, index) => (
                  <div 
                    key={block.instanceId}
                    className={`canvas-block-wrapper ${selectedId === block.instanceId ? 'selected-block' : ''}`}
                    onClick={() => setSelectedId(block.instanceId)}
                  >
                    {/* Hover Controls */}
                    <div className="block-controls">
                      <button onClick={(e) => moveBlock(index, 'up', e)} disabled={index === 0}><ArrowUp size={14}/></button>
                      <button onClick={(e) => moveBlock(index, 'down', e)} disabled={index === blocks.length - 1}><ArrowDown size={14}/></button>
                      <button onClick={(e) => removeBlock(block.instanceId, e)} className="danger"><Trash2 size={14}/></button>
                    </div>
                    
                    {/* Render Content */}
                    <div className="canvas-block-content">
                      {renderCanvasBlock(block)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Right Pane: Inspector (Properties) */}
        <aside className="builder-pane right-pane">
          <div className="pane-header">
            <h3>Properties</h3>
          </div>
          {renderInspector()}
        </aside>

      </main>

      {/* Media Picker Modal */}
      {showMediaPicker && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 10000,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }} onClick={(e) => { if (e.target === e.currentTarget) setShowMediaPicker(false); }}>
          <div style={{
            background: 'var(--surface, #1e2535)', border: '1px solid var(--border, #2d3748)',
            borderRadius: '14px', width: '100%', maxWidth: '800px', height: '80vh',
            display: 'flex', flexDirection: 'column', boxShadow: '0 30px 70px rgba(0,0,0,0.5)', overflow: 'hidden'
          }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border, #2d3748)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary, #f1f5f9)' }}>
                Media Library
              </h3>
              <button onClick={() => setShowMediaPicker(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted, #64748b)', fontSize: '1.4rem', lineHeight: 1 }}>✕</button>
            </div>
            
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border, #2d3748)', display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-muted, #64748b)' }}>Upload New Asset</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <select 
                    value={uploadFileType} 
                    onChange={e => setUploadFileType(e.target.value)}
                    style={{ background: '#0f172a', border: '1px solid #334155', color: '#f8fafc', padding: '0.4rem', borderRadius: '6px' }}
                  >
                    <option value="image">Image</option>
                    <option value="logo">Logo</option>
                    <option value="banner">Banner</option>
                    <option value="pdf">PDF</option>
                    <option value="video">Video</option>
                  </select>
                  <label style={{ background: '#3b82f6', color: 'white', padding: '0.4rem 1rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem' }}>
                    {uploading ? 'Uploading...' : 'Choose File'}
                    <input type="file" style={{ display: 'none' }} onChange={handleUploadAsset} disabled={uploading} />
                  </label>
                </div>
              </div>
              
              <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
                {['all', 'image', 'logo', 'banner', 'pdf', 'video'].map(t => (
                  <button 
                    key={t}
                    onClick={() => setMediaFilterType(t)}
                    style={{ 
                      background: mediaFilterType === t ? '#3b82f6' : '#1e293b', 
                      color: mediaFilterType === t ? 'white' : '#94a3b8',
                      border: '1px solid #334155', padding: '0.3rem 0.8rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', textTransform: 'capitalize'
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '1rem', alignContent: 'start' }}>
              {mediaAssets.filter(a => mediaFilterType === 'all' || a.fileType === mediaFilterType).map(asset => {
                const fileUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/${asset.filePath}`;
                return (
                  <div 
                    key={asset.id} 
                    onClick={() => {
                      if (mediaPickerTarget) {
                        updateBlock(mediaPickerTarget.instanceId, mediaPickerTarget.field, fileUrl);
                        setShowMediaPicker(false);
                      }
                    }}
                    style={{ 
                      background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', overflow: 'hidden', cursor: 'pointer', position: 'relative'
                    }}
                  >
                    {['image', 'logo', 'banner'].includes(asset.fileType) ? (
                      <div style={{ height: '120px', backgroundImage: `url('${fileUrl}')`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                    ) : (
                      <div style={{ height: '120px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
                        {asset.fileType === 'pdf' ? '📄' : '🎥'}
                      </div>
                    )}
                    <div style={{ padding: '0.5rem', fontSize: '0.7rem', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {asset.filename}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* HTML Preview Modal */}
      {isPreviewModalOpen && (
        <div className="preview-modal-backdrop">
          <div className="preview-modal-content">
            <div className="preview-modal-header">
              <h3>Live Preview</h3>
              <p>This is exactly how the email will render when sent. Interactive CTAs are clickable.</p>
              <button className="close-btn" onClick={() => setIsPreviewModalOpen(false)}><X size={20}/></button>
            </div>
            <div className="preview-modal-body">
              <iframe 
                title="Email Preview"
                srcDoc={generateEmailHtml()}
                style={{ width: '100%', height: '600px', border: 'none', backgroundColor: '#f3f4f6' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Send Email Modal */}
      {isSendModalOpen && (
        <div className="preview-modal-overlay" onClick={() => setIsSendModalOpen(false)}>
          <div className="preview-modal-content send-mail-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px', padding: '30px' }}>
            <div className="preview-modal-header" style={{ borderBottom: 'none', paddingBottom: '10px' }}>
              <h2><Send size={20} style={{ marginRight: '10px', color: '#2563EB' }}/> Send Email</h2>
              <button className="close-preview-btn" onClick={() => setIsSendModalOpen(false)}><X size={20}/></button>
            </div>
            <div className="preview-modal-body" style={{ padding: '0', textAlign: 'left' }}>
              <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '20px' }}>
                Enter the recipient's email address. The template will be sent immediately using your SMTP configuration.
              </p>
              <div className="form-group">
                <label>Recipient Email Address</label>
                <input 
                  type="email" 
                  value={testEmail} 
                  onChange={(e) => setTestEmail(e.target.value)} 
                  placeholder="name@company.com" 
                  className="template-name-input"
                  style={{ width: '100%', border: '1px solid #e5e7eb', padding: '12px', borderRadius: '8px' }}
                  autoFocus
                />
              </div>
              <button 
                className="btn-primary" 
                style={{ width: '100%', marginTop: '10px', justifyContent: 'center', padding: '12px' }}
                onClick={handleSendTest}
                disabled={isSending || !testEmail}
              >
                {isSending ? 'Sending...' : 'Send Mail'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailBuilder;