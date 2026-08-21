import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  FileText, ArrowLeft, ArrowUp, ArrowDown, ZoomIn, ZoomOut, Download, Mail,
  Copy, Check, Loader, X, CheckCircle, Cpu, Bold, Italic, Type,
  AlignLeft, AlignCenter, AlignRight, Plus, Trash2, RotateCw, Image as ImageIcon,
  Table as TableIcon, Minus, QrCode, PenTool, Square, Undo, Redo, Save, Sparkles, Sliders
} from 'lucide-react';
import api from '../services/api';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { QRCodeSVG } from 'qrcode.react';
import './PdfGenerator.css';

const DEFAULT_PAGES = [
  { id: 'cover', name: 'A4 Cover Sheet', type: 'System Specification' },
  { id: 'trigger', name: 'Trigger Product Details', type: 'Primary Equipment' },
  { id: 'accessories', name: 'Accessories Technical Table', type: 'Component Match' },
  { id: 'outro', name: 'Outro & Terminology', type: 'Disclaimer Page' }
];

const COLOR_PALETTE = [
  '#0f172a', '#1e293b', '#3b82f6', '#10b981',
  '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#ffffff'
];

const FONT_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32];

const PdfGenerator = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Core Data States
  const [recommendationId, setRecommendationId] = useState(location.state?.recommendationId || '');
  const [customer, setCustomer] = useState(location.state?.customer || null);
  const [triggerProduct, setTriggerProduct] = useState(location.state?.triggerProduct || null);
  const [selectedAccessories, setSelectedAccessories] = useState(location.state?.selectedAccessories || []);
  const [loading, setLoading] = useState(true);

  // Editable Document State
  const [docHeader, setDocHeader] = useState({
    title: 'TECHNICAL SPECIFICATION CATALOG',
    subtitle: 'Custom System Compatibility & Recommended Instrumentation',
    companyName: 'SAPCON INSTRUMENTS',
    logoUrl: '/sapcon_logo.png'
  });
  const [coverBackground, setCoverBackground] = useState('');

  const [clientData, setClientData] = useState({
    companyName: '',
    contactPerson: '',
    designation: '',
    locationStr: ''
  });

  const [triggerData, setTriggerData] = useState({
    productName: '',
    sku: '',
    categoryName: '',
    description: '',
    voltage: '24 VDC',
    current: '1.2 A',
    power: '28.8 W',
    stock: '30 units',
    unit: 'pcs',
    warranty: 'CE, RoHS, ATEX',
    price: '32,000',
    notes: 'Ensure proper DIN Rail spacing and vibration dampers are installed for high-temperature operations.'
  });

  const [coverNotes, setCoverNotes] = useState('This customized technical catalog contains engineering specifications for industrial measurement instruments recommended for your plant upgrade project.');
  const [outroNotes, setOutroNotes] = useState('All instrumentation supplied carries a standard 12-month manufacturer warranty. Installation must be performed by certified instrumentation engineers in accordance with local safety standards.');
  const [termsData, setTermsData] = useState([
    { term: 'Intrinsically Safe (IS)', desc: 'Equipment and wiring which is incapable of releasing sufficient electrical or thermal energy under normal or abnormal conditions to cause ignition of a specific hazardous atmospheric mixture.' },
    { term: 'DIN Rail Mounting', desc: 'A metal rail of a standard type widely used for mounting circuit breakers and industrial control equipment inside equipment racks.' },
    { term: 'ATEX Certification', desc: 'Directives describing what equipment and work space is allowed in an environment with an explosive atmosphere.' }
  ]);

  // Page Order State
  const [pages, setPages] = useState(DEFAULT_PAGES);

  // Custom Added Canvas Elements per page: { pageId: [ { id, type, x, y, width, height, data, style } ] }
  const [customElements, setCustomElements] = useState({
    cover: [],
    trigger: [],
    accessories: [],
    outro: []
  });

  // Editor Interaction States
  const [selectedId, setSelectedId] = useState(null); // id of selected object/field
  const [selectedMeta, setSelectedMeta] = useState(null); // { pageId, type, field, customId }
  const [editingId, setEditingId] = useState(null); // id of currently inline-editing text element
  const [zoom, setZoom] = useState(100);
  const [autoSaveStatus, setAutoSaveStatus] = useState('Saved');

  // Floating Add Menu state
  const [activeAddMenuPage, setActiveAddMenuPage] = useState(null);

  // Dragging & Resizing State
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [dragElemInitPos, setDragElemInitPos] = useState({ x: 0, y: 0 });
  const [alignGuides, setAlignGuides] = useState({ x: null, y: null });

  const [isResizing, setIsResizing] = useState(false);
  const [resizeHandle, setResizeHandle] = useState(null);
  const [resizeInitSize, setResizeInitSize] = useState({ width: 100, height: 100, x: 0, y: 0 });

  // Floating Toolbar Formatting States
  const [textFormatting, setTextFormatting] = useState({
    bold: false,
    italic: false,
    fontSize: 14,
    color: '#0f172a',
    align: 'left'
  });

  // History Stack for Undo/Redo
  const [history, setHistory] = useState([]);
  const [historyIdx, setHistoryIdx] = useState(-1);

  // Modal State
  const [generating, setGenerating] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const containerRef = useRef(null);

  // Auto-Save Trigger simulation
  const triggerAutoSave = useCallback(() => {
    setAutoSaveStatus('Saving...');
    const timer = setTimeout(() => {
      setAutoSaveStatus('Saved ✓');
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  // Save State Snapshot to History
  const pushHistory = useCallback(() => {
    const snapshot = JSON.stringify({
      docHeader,
      clientData,
      triggerData,
      coverNotes,
      outroNotes,
      termsData,
      customElements,
      pages
    });
    setHistory(prev => [...prev.slice(0, historyIdx + 1), snapshot]);
    setHistoryIdx(prev => prev + 1);
    triggerAutoSave();
  }, [docHeader, clientData, triggerData, coverNotes, outroNotes, termsData, customElements, pages, historyIdx, triggerAutoSave]);

  // Initial Fetching
  useEffect(() => {
    const fetchRecommendationData = async () => {
      setLoading(true);
      try {
        let rec = null;
        if (location.state?.customer && location.state?.triggerProduct) {
          setCustomer(location.state.customer);
          setTriggerProduct(location.state.triggerProduct);
          setSelectedAccessories(location.state.selectedAccessories || []);
          setRecommendationId(location.state.recommendationId || '101');
        } else {
          const resList = await api.get('/compatibility', { params: { limit: 1 } });
          const latestRecShort = resList.data?.data?.recommendations?.[0];
          if (latestRecShort) {
            const resDetail = await api.get(`/compatibility/${latestRecShort.id}`);
            rec = resDetail.data?.data?.recommendation;
          }
        }

        if (rec) {
          setRecommendationId(rec.id);
          setCustomer(rec.customer);
          if (rec.notes) setCoverNotes(rec.notes);

          const primaryDetail = rec.details?.find(d => d.type === 'Recommended') || rec.details?.[0];
          if (primaryDetail) {
            setTriggerProduct(primaryDetail.product);
          }
          const accs = rec.details?.filter(d => d.id !== primaryDetail?.id) || [];
          setSelectedAccessories(accs);
        }
      } catch (err) {
        console.error('Failed to load recommendation data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendationData();
  }, [location.state]);

  // Update State when Data Loaded
  useEffect(() => {
    if (customer) {
      setClientData({
        companyName: customer.companyName || 'Reliance Industries Ltd',
        contactPerson: customer.contactPerson || 'Aditya Patel',
        designation: customer.designation || 'Instrumentation Engineer',
        locationStr: `${customer.city || 'Jamnagar'}, ${customer.state || 'Gujarat'}`
      });
    }
    if (triggerProduct) {
      setTriggerData({
        productName: triggerProduct.productName || 'Sapcon Liquid Level Transmitter (LT-200)',
        sku: triggerProduct.sku || 'SP-LT200-HEX',
        categoryName: triggerProduct.category?.name || 'Level Transmitters',
        description: triggerProduct.description || 'High-frequency radar level transmitter for liquid and slurry monitoring, optimized for chemical storage vessels.',
        voltage: triggerProduct.voltage ? `${triggerProduct.voltage} V` : '24 VDC',
        current: triggerProduct.current ? `${triggerProduct.current} A` : '1.2 A',
        power: triggerProduct.power ? `${triggerProduct.power} W` : '28.8 W',
        stock: triggerProduct.stock ? `${triggerProduct.stock} units` : '30 units',
        unit: triggerProduct.unit || 'pcs',
        warranty: triggerProduct.warranty || 'CE, RoHS, ATEX',
        price: triggerProduct.price ? triggerProduct.price.toLocaleString('en-IN') : '32,000',
        notes: 'Ensure proper DIN Rail spacing and vibration dampers are installed for high-temperature operations.'
      });
    }
  }, [customer, triggerProduct]);

  // Keyboard Shortcuts (Ctrl+Z, Ctrl+Y, Delete, Escape, Nudge)
  const deleteCustomElement = useCallback((pageId, elemId) => {
    setCustomElements(prev => ({
      ...prev,
      [pageId]: prev[pageId].filter(el => el.id !== elemId)
    }));
    setSelectedId(null);
    setSelectedMeta(null);
    pushHistory();
  }, [pushHistory]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Undo Ctrl+Z
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (historyIdx > 0) {
          e.preventDefault();
          const prevSnap = JSON.parse(history[historyIdx - 1]);
          setDocHeader(prevSnap.docHeader);
          setClientData(prevSnap.clientData);
          setTriggerData(prevSnap.triggerData);
          setCoverNotes(prevSnap.coverNotes);
          setOutroNotes(prevSnap.outroNotes);
          setTermsData(prevSnap.termsData);
          setCustomElements(prevSnap.customElements);
          setPages(prevSnap.pages);
          setHistoryIdx(historyIdx - 1);
          setAutoSaveStatus('Saved ✓');
        }
      }
      // Redo Ctrl+Y or Ctrl+Shift+Z
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        if (historyIdx < history.length - 1) {
          e.preventDefault();
          const nextSnap = JSON.parse(history[historyIdx + 1]);
          setDocHeader(nextSnap.docHeader);
          setClientData(nextSnap.clientData);
          setTriggerData(nextSnap.triggerData);
          setCoverNotes(nextSnap.coverNotes);
          setOutroNotes(nextSnap.outroNotes);
          setTermsData(nextSnap.termsData);
          setCustomElements(nextSnap.customElements);
          setPages(nextSnap.pages);
          setHistoryIdx(historyIdx + 1);
          setAutoSaveStatus('Saved ✓');
        }
      }
      // Deselect on Escape
      if (e.key === 'Escape') {
        setSelectedId(null);
        setSelectedMeta(null);
        setEditingId(null);
        setActiveAddMenuPage(null);
      }
      // Delete selected custom element
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedMeta?.customId && !editingId) {
        e.preventDefault();
        deleteCustomElement(selectedMeta.pageId, selectedMeta.customId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [history, historyIdx, selectedMeta, editingId, deleteCustomElement]);

  const movePage = (index, direction) => {
    const nextIndex = direction === 'up' ? index - 1 : index + 1;
    if (nextIndex < 0 || nextIndex >= pages.length) return;

    const updated = [...pages];
    const temp = updated[index];
    updated[index] = updated[nextIndex];
    updated[nextIndex] = temp;
    setPages(updated);
    pushHistory();
  };

  const addBlankPage = () => {
    const newPageId = 'blank_' + Date.now();
    setPages(prev => [...prev, { id: newPageId, name: 'Custom Blank Page', type: 'Custom' }]);
    setCustomElements(prev => ({ ...prev, [newPageId]: [] }));
    pushHistory();
  };


  // Add Custom Elements to Page
  const addCustomElement = (pageId, type) => {
    const id = `elem_${Date.now()}`;
    let newElem = {
      id,
      type,
      x: 40,
      y: 200,
      width: 250,
      height: 80,
      style: {
        fontSize: 14,
        color: '#0f172a',
        bold: false,
        italic: false,
        align: 'left',
        background: 'transparent'
      }
    };

    if (type === 'text') {
      newElem.data = { text: 'Click or double-click to edit custom text note...' };
      newElem.height = 60;
    } else if (type === 'image') {
      newElem.data = { url: '/sapcon_logo.png', opacity: 1, fit: 'contain', rotate: 0 };
      newElem.width = 120;
      newElem.height = 90;
    } else if (type === 'table' || type === 'specs_table') {
      if (type === 'specs_table') {
        newElem.type = 'table';
        newElem.data = {
          headers: ['Specification', 'Value'],
          rows: [
            ['Product Name', triggerData.productName],
            ['Category', triggerData.categoryName],
            ['SKU', triggerData.sku],
            ['Voltage', triggerData.voltage],
            ['Current', triggerData.current],
            ['Base Price (INR)', triggerData.price]
          ]
        };
        newElem.height = 240;
      } else {
        newElem.data = {
          headers: ['Specification', 'Parameter Value'],
          rows: [
            ['Operating Pressure', 'Up to 40 Bar'],
            ['Enclosure Protection', 'IP67 Weatherproof'],
            ['Process Temperature', '-20°C to 180°C']
          ]
        };
        newElem.height = 160;
      }
      newElem.width = 480;
    } else if (type === 'divider') {
      newElem.data = {};
      newElem.width = 515;
      newElem.height = 10;
    } else if (type === 'badge') {
      newElem.data = { text: 'APPROVED SYSTEM MATCH' };
      newElem.width = 180;
      newElem.height = 34;
      newElem.style.background = '#3b82f6';
      newElem.style.color = '#ffffff';
    } else if (type === 'qr') {
      newElem.data = { url: window.location.origin + '/share/catalog/' + (recommendationId || '101') };
      newElem.width = 120;
      newElem.height = 120;
    } else if (type === 'signature') {
      newElem.data = { title: 'Authorized Engineer Sign-off', signee: 'Aditya Patel, Lead Engineer' };
      newElem.width = 240;
      newElem.height = 80;
    } else if (type === 'shape') {
      newElem.data = {};
      newElem.width = 200;
      newElem.height = 100;
      newElem.style.background = 'rgba(59, 130, 246, 0.08)';
    }

    setCustomElements(prev => ({
      ...prev,
      [pageId]: [...(prev[pageId] || []), newElem]
    }));

    setSelectedId(id);
    setSelectedMeta({ pageId, type, customId: id });
    setActiveAddMenuPage(null);
    pushHistory();
  };


  const duplicateCustomElement = (pageId, elemId) => {
    const source = customElements[pageId]?.find(el => el.id === elemId);
    if (!source) return;
    const newId = `elem_${Date.now()}`;
    const copy = {
      ...source,
      id: newId,
      x: source.x + 20,
      y: source.y + 20
    };
    setCustomElements(prev => ({
      ...prev,
      [pageId]: [...prev[pageId], copy]
    }));
    setSelectedId(newId);
    setSelectedMeta({ pageId, type: copy.type, customId: newId });
    pushHistory();
  };

  // Dragging logic for Custom Canvas Objects
  const handleMouseDownElem = (e, pageId, elem) => {
    e.stopPropagation();
    setSelectedId(elem.id);
    setSelectedMeta({ pageId, type: elem.type, customId: elem.id });

    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setDragElemInitPos({ x: elem.x, y: elem.y });
  };

  const handleMouseMoveCanvas = (e) => {
    if (isDragging && selectedMeta?.customId) {
      const deltaX = (e.clientX - dragStart.x) * (100 / zoom);
      const deltaY = (e.clientY - dragStart.y) * (100 / zoom);

      let newX = Math.max(10, Math.min(520, dragElemInitPos.x + deltaX));
      let newY = Math.max(10, Math.min(760, dragElemInitPos.y + deltaY));

      // Snap alignment guides
      let guideX = null;
      let guideY = null;
      if (Math.abs(newX - 297.5) < 10) {
        newX = 297.5;
        guideX = 297.5;
      }
      if (Math.abs(newY - 421) < 10) {
        newY = 421;
        guideY = 421;
      }
      setAlignGuides({ x: guideX, y: guideY });

      setCustomElements(prev => ({
        ...prev,
        [selectedMeta.pageId]: prev[selectedMeta.pageId].map(el =>
          el.id === selectedMeta.customId ? { ...el, x: newX, y: newY } : el
        )
      }));
    } else if (isResizing && selectedMeta?.customId) {
      const deltaX = (e.clientX - dragStart.x) * (100 / zoom);
      const deltaY = (e.clientY - dragStart.y) * (100 / zoom);

      let newW = Math.max(40, resizeInitSize.width + (resizeHandle.includes('e') ? deltaX : resizeHandle.includes('w') ? -deltaX : 0));
      let newH = Math.max(20, resizeInitSize.height + (resizeHandle.includes('s') ? deltaY : resizeHandle.includes('n') ? -deltaY : 0));

      setCustomElements(prev => ({
        ...prev,
        [selectedMeta.pageId]: prev[selectedMeta.pageId].map(el =>
          el.id === selectedMeta.customId ? { ...el, width: newW, height: newH } : el
        )
      }));
    }
  };

  const handleMouseUpCanvas = () => {
    if (isDragging || isResizing) {
      setIsDragging(false);
      setIsResizing(false);
      setAlignGuides({ x: null, y: null });
      pushHistory();
    }
  };

  const handleStartResize = (e, handle) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeHandle(handle);
    setDragStart({ x: e.clientX, y: e.clientY });

    const elem = customElements[selectedMeta.pageId]?.find(el => el.id === selectedMeta.customId);
    if (elem) {
      setResizeInitSize({ width: elem.width, height: elem.height, x: elem.x, y: elem.y });
    }
  };

  // Image Upload Handler for Replace Image
  const handleImageUpload = (e, pageId, customId) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result;
      setCustomElements(prev => ({
        ...prev,
        [pageId]: prev[pageId].map(el => el.id === customId ? { ...el, data: { ...el.data, url } } : el)
      }));
      pushHistory();
    };
    reader.readAsDataURL(file);
  };

  // Table Cell Edit Handler
  const handleTableCellChange = (pageId, customId, rIdx, cIdx, val) => {
    setCustomElements(prev => ({
      ...prev,
      [pageId]: prev[pageId].map(el => {
        if (el.id !== customId) return el;
        const newRows = el.data.rows.map((r, ri) =>
          ri === rIdx ? r.map((c, ci) => ci === cIdx ? val : c) : r
        );
        return { ...el, data: { ...el.data, rows: newRows } };
      })
    }));
    pushHistory();
  };

  const addTableRow = (pageId, customId) => {
    setCustomElements(prev => ({
      ...prev,
      [pageId]: prev[pageId].map(el => {
        if (el.id !== customId) return el;
        const newRow = new Array(el.data.headers.length).fill('New Specification');
        return { ...el, data: { ...el.data, rows: [...el.data.rows, newRow] }, height: el.height + 35 };
      })
    }));
    pushHistory();
  };

  const deleteTableRow = (pageId, customId) => {
    setCustomElements(prev => ({
      ...prev,
      [pageId]: prev[pageId].map(el => {
        if (el.id !== customId || el.data.rows.length <= 1) return el;
        return { ...el, data: { ...el.data, rows: el.data.rows.slice(0, -1) }, height: Math.max(60, el.height - 35) };
      })
    }));
    pushHistory();
  };

  const generatePdfBlob = async () => {
    const pagesElements = document.querySelectorAll('.a4-sheet');
    const pdf = new jsPDF('p', 'pt', 'a4');

    const originalZoom = zoom;
    setZoom(100);

    // Wait for state to apply
    await new Promise(r => setTimeout(r, 100));

    for (let i = 0; i < pagesElements.length; i++) {
      const page = pagesElements[i];
      const canvas = await html2canvas(page, { scale: 2, useCORS: true, logging: false });
      const imgData = canvas.toDataURL('image/jpeg', 1.0);

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      if (i > 0) pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
    }

    setZoom(originalZoom);
    return pdf.output('blob');
  };

  const handleGeneratePdf = async () => {
    setGenerating(true);
    try {
      if (recommendationId && !(typeof recommendationId === 'string' && (recommendationId.startsWith('ai_rec_') || recommendationId.startsWith('manual_rec_')))) {
        // Update status
        await api.put(`/compatibility/${recommendationId}/feedback`, {
          status: 'Pending',
          notes: coverNotes
        });

        // Generate blob and upload to backend
        const pdfBlob = await generatePdfBlob();
        const formData = new FormData();
        formData.append('pdf', pdfBlob, `custom_catalog_${recommendationId}.pdf`);
        await api.post(`/reports/pdf/upload/${recommendationId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }
      setGenerating(false);
      setShowSuccessModal(true);
    } catch (err) {
      alert("Error generating PDF: " + (err.message || String(err)));
      setGenerating(false);
      setShowSuccessModal(true); // Gracefully show preview export complete
    }
  };

  const handleDownloadPdf = async () => {
    try {
      const pdfBlob = await generatePdfBlob();
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Sapcon_Catalog_${recommendationId || '101'}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert("Error downloading PDF: " + (err.message || String(err)));
      window.print();
    }
  };

  const handleEmailCatalog = () => {
    setShowSuccessModal(false);
    navigate('/email-builder/new', {
      state: {
        fromPdfGenerator: true,
        clientData,
        triggerData,
        selectedAccessories,
        recommendationId,
        templateName: `Product Catalog Specification Sheet – ${clientData.companyName || 'Client'}`
      }
    });
  };

  const handleCopyLink = () => {
    const dummyUrl = `${window.location.origin}/share/catalog/${recommendationId || '101'}`;
    navigator.clipboard.writeText(dummyUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="pdf-generator-empty card animate-fade-in">
        <Loader size={36} className="spin" style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
        <h2>Initializing Canvas PDF Editor...</h2>
        <p>Preparing WYSIWYG interactive preview layers.</p>
      </div>
    );
  }

  // Helper for Inline Text Field Rendering with Direct Double-Click Editing
  const renderEditableText = (textVal, updateFn, fieldId, styleObj = {}) => {
    const isEditing = editingId === fieldId;
    const isSelected = selectedId === fieldId;

    return (
      <span
        key={fieldId}
        className={`editable-inline-text ${isSelected ? 'selected-field' : ''} ${isEditing ? 'editing-field' : ''}`}
        style={styleObj}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedId(fieldId);
          setSelectedMeta({ type: 'text', fieldId });
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          setEditingId(fieldId);
        }}
      >
        {isEditing ? (
          <input
            type="text"
            className="inline-live-input"
            value={textVal}
            autoFocus
            onChange={(e) => {
              updateFn(e.target.value);
              triggerAutoSave();
            }}
            onBlur={() => {
              setEditingId(null);
              pushHistory();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setEditingId(null);
                pushHistory();
              }
            }}
          />
        ) : (
          textVal || '(Click to edit text)'
        )}
      </span>
    );
  };

  // Render Page Add Menu Popover
  const renderAddMenu = (pageId) => (
    <div className="add-content-popover card animate-fade-in" onClick={(e) => e.stopPropagation()}>
      <div className="popover-header">
        <span><Plus size={14} /> Add Content Object</span>
        <button className="popover-close" onClick={() => setActiveAddMenuPage(null)}><X size={12} /></button>
      </div>
      <div className="popover-grid">
        <button onClick={() => addCustomElement(pageId, 'text')}><Type size={16} /> Text Box</button>
        <button onClick={() => addCustomElement(pageId, 'image')}><ImageIcon size={16} /> Image</button>
        <button onClick={() => addCustomElement(pageId, 'table')}><TableIcon size={16} /> Empty Table</button>
        <button onClick={() => addCustomElement(pageId, 'specs_table')}><Sliders size={16} /> Specs Table</button>
        <button onClick={() => addCustomElement(pageId, 'badge')}><Sparkles size={16} /> Badge</button>
        <button onClick={() => addCustomElement(pageId, 'divider')}><Minus size={16} /> Divider</button>
        <button onClick={() => addCustomElement(pageId, 'qr')}><QrCode size={16} /> QR Code</button>
        <button onClick={() => addCustomElement(pageId, 'signature')}><PenTool size={16} /> Signature</button>
        <button onClick={() => addCustomElement(pageId, 'shape')}><Square size={16} /> Shape</button>
      </div>
    </div>
  );

  // Render Custom Canvas Elements Layer per Page
  const renderCustomElements = (pageId) => {
    const list = customElements[pageId] || [];
    return list.map((elem) => {
      const isSelected = selectedId === elem.id;

      return (
        <div
          key={elem.id}
          className={`canvas-custom-element ${isSelected ? 'canvas-selected' : ''}`}
          style={{
            left: `${elem.x}px`,
            top: `${elem.y}px`,
            width: `${elem.width}px`,
            height: `${elem.height}px`,
            position: 'absolute',
            transform: elem.data?.rotate ? `rotate(${elem.data.rotate}deg)` : undefined,
            opacity: elem.data?.opacity ?? 1,
            zIndex: isSelected ? 30 : 10
          }}
          onMouseDown={(e) => handleMouseDownElem(e, pageId, elem)}
        >
          {/* Resize Handles when Selected */}
          {isSelected && (
            <>
              <div className="resize-handle n" onMouseDown={(e) => handleStartResize(e, 'n')} />
              <div className="resize-handle s" onMouseDown={(e) => handleStartResize(e, 's')} />
              <div className="resize-handle e" onMouseDown={(e) => handleStartResize(e, 'e')} />
              <div className="resize-handle w" onMouseDown={(e) => handleStartResize(e, 'w')} />
              <div className="resize-handle nw" onMouseDown={(e) => handleStartResize(e, 'nw')} />
              <div className="resize-handle ne" onMouseDown={(e) => handleStartResize(e, 'ne')} />
              <div className="resize-handle sw" onMouseDown={(e) => handleStartResize(e, 'sw')} />
              <div className="resize-handle se" onMouseDown={(e) => handleStartResize(e, 'se')} />
            </>
          )}

          {/* Element Content Types */}
          {elem.type === 'text' && (
            <div className="custom-text-wrap" style={elem.style}>
              {editingId === elem.id ? (
                <textarea
                  className="input textarea inline-canvas-textarea"
                  value={elem.data.text}
                  autoFocus
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomElements(prev => ({
                      ...prev,
                      [pageId]: prev[pageId].map(el => el.id === elem.id ? { ...el, data: { text: val } } : el)
                    }));
                  }}
                  onBlur={() => setEditingId(null)}
                />
              ) : (
                <p onDoubleClick={() => setEditingId(elem.id)}>{elem.data.text}</p>
              )}
            </div>
          )}

          {elem.type === 'image' && (
            <div className="custom-image-wrap">
              <img
                src={elem.data.url}
                alt="Custom object"
                style={{ objectFit: elem.data.fit || 'contain', width: '100%', height: '100%' }}
              />
            </div>
          )}

          {elem.type === 'table' && (
            <div className="custom-table-wrap">
              <table className="custom-canvas-table">
                <thead>
                  <tr>
                    {elem.data.headers.map((h, i) => (
                      <th key={i}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {elem.data.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>
                          <input
                            type="text"
                            value={cell}
                            onChange={(e) => handleTableCellChange(pageId, elem.id, rIdx, cIdx, e.target.value)}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {elem.type === 'divider' && <div className="custom-divider-line" />}

          {elem.type === 'badge' && (
            <div className="custom-badge-pill" style={{ background: elem.style.background, color: elem.style.color }}>
              <Sparkles size={12} />
              <span>{elem.data.text}</span>
            </div>
          )}

          {elem.type === 'qr' && (
            <div className="custom-qr-box" style={{ width: '100%', height: '100%', border: 'none' }}>
              <QRCodeSVG value={elem.data.url} size={Math.min(elem.width, elem.height) - 10} level="M" />
            </div>
          )}

          {elem.type === 'signature' && (
            <div className="custom-signature-box">
              <div className="sign-line" />
              <p className="signee-name">{elem.data.signee}</p>
              <p className="signee-title">{elem.data.title}</p>
            </div>
          )}

          {elem.type === 'shape' && (
            <div className="custom-shape-box" style={{ background: elem.style.background }} />
          )}
        </div>
      );
    });
  };

  // Render Floating Mini Contextual Toolbar near selected element
  const renderFloatingToolbar = () => {
    if (!selectedId || !selectedMeta) return null;

    return (
      <div className="floating-mini-toolbar card animate-fade-in" onClick={(e) => e.stopPropagation()}>
        {/* Formatting for Text Objects */}
        {selectedMeta.type === 'text' && (
          <div className="toolbar-group">
            <button
              className={`tb-btn ${textFormatting.bold ? 'active' : ''}`}
              onClick={() => setTextFormatting(p => ({ ...p, bold: !p.bold }))}
              title="Bold"
            >
              <Bold size={14} />
            </button>
            <button
              className={`tb-btn ${textFormatting.italic ? 'active' : ''}`}
              onClick={() => setTextFormatting(p => ({ ...p, italic: !p.italic }))}
              title="Italic"
            >
              <Italic size={14} />
            </button>
            <div className="tb-divider" />
            <select
              className="tb-select"
              value={textFormatting.fontSize}
              onChange={(e) => setTextFormatting(p => ({ ...p, fontSize: parseInt(e.target.value) }))}
            >
              {FONT_SIZES.map(s => <option key={s} value={s}>{s}px</option>)}
            </select>
            <div className="tb-color-picker">
              {COLOR_PALETTE.map(c => (
                <button
                  key={c}
                  className="tb-color-dot"
                  style={{ background: c }}
                  onClick={() => setTextFormatting(p => ({ ...p, color: c }))}
                />
              ))}
            </div>
            <div className="tb-divider" />
            <button
              className={`tb-btn ${textFormatting.align === 'left' ? 'active' : ''}`}
              onClick={() => setTextFormatting(p => ({ ...p, align: 'left' }))}
            >
              <AlignLeft size={14} />
            </button>
            <button
              className={`tb-btn ${textFormatting.align === 'center' ? 'active' : ''}`}
              onClick={() => setTextFormatting(p => ({ ...p, align: 'center' }))}
            >
              <AlignCenter size={14} />
            </button>
            <button
              className={`tb-btn ${textFormatting.align === 'right' ? 'active' : ''}`}
              onClick={() => setTextFormatting(p => ({ ...p, align: 'right' }))}
            >
              <AlignRight size={14} />
            </button>
          </div>
        )}

        {/* Toolbar for Custom Added Objects */}
        {selectedMeta.customId && (
          <div className="toolbar-group">
            {selectedMeta.type === 'image' && (
              <>
                <label className="tb-btn" title="Replace Image">
                  <ImageIcon size={14} />
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleImageUpload(e, selectedMeta.pageId, selectedMeta.customId)}
                  />
                </label>
                <button
                  className="tb-btn"
                  title="Rotate 90deg"
                  onClick={() => {
                    setCustomElements(prev => ({
                      ...prev,
                      [selectedMeta.pageId]: prev[selectedMeta.pageId].map(el =>
                        el.id === selectedMeta.customId ? { ...el, data: { ...el.data, rotate: ((el.data.rotate || 0) + 90) % 360 } } : el
                      )
                    }));
                    pushHistory();
                  }}
                >
                  <RotateCw size={14} />
                </button>
              </>
            )}

            {selectedMeta.type === 'table' && (
              <>
                <button className="tb-btn" onClick={() => addTableRow(selectedMeta.pageId, selectedMeta.customId)} title="Add Table Row">
                  <Plus size={14} /> Row
                </button>
                <button className="tb-btn" onClick={() => deleteTableRow(selectedMeta.pageId, selectedMeta.customId)} title="Delete Table Row">
                  <Minus size={14} /> Row
                </button>
              </>
            )}

            {selectedMeta.type === 'qr' && (
              <input
                type="text"
                className="tb-select"
                style={{ width: '180px' }}
                placeholder="QR Code URL"
                value={customElements[selectedMeta.pageId]?.find(el => el.id === selectedMeta.customId)?.data?.url || ''}
                onChange={(e) => {
                  setCustomElements(prev => ({
                    ...prev,
                    [selectedMeta.pageId]: prev[selectedMeta.pageId].map(el =>
                      el.id === selectedMeta.customId ? { ...el, data: { ...el.data, url: e.target.value } } : el
                    )
                  }));
                }}
                onBlur={pushHistory}
              />
            )}

            <button className="tb-btn" title="Duplicate Object" onClick={() => duplicateCustomElement(selectedMeta.pageId, selectedMeta.customId)}>
              <Copy size={14} />
            </button>
            <button className="tb-btn text-danger" title="Delete Object" onClick={() => deleteCustomElement(selectedMeta.pageId, selectedMeta.customId)}>
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>
    );
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setDocHeader(p => ({ ...p, logoUrl: ev.target.result }));
        pushHistory();
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBgUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setCoverBackground(ev.target.result);
        pushHistory();
      };
      reader.readAsDataURL(file);
    }
  };

  // Render Individual A4 Pages
  const renderCoverPage = (pageNum) => (
    <div
      className="a4-sheet cover-page-sheet card canvas-page"
      key="cover"
      onClick={() => { setSelectedId(null); setSelectedMeta(null); }}
      style={{
        backgroundImage: coverBackground ? `url(${coverBackground})` : 'none',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {alignGuides.x && <div className="guide-line-v" style={{ left: `${alignGuides.x}px` }} />}
      {alignGuides.y && <div className="guide-line-h" style={{ top: `${alignGuides.y}px` }} />}

      {/* Background Upload Button */}
      <div className="page-add-floating-wrap" style={{ bottom: '50px' }} data-html2canvas-ignore="true">
        <label className="btn btn-secondary btn-sm add-object-btn" style={{ cursor: 'pointer' }}>
          <ImageIcon size={14} /> Change Background
          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleBgUpload} />
        </label>
        {coverBackground && (
          <button
            className="btn btn-outline-danger btn-sm add-object-btn"
            style={{ marginLeft: '8px' }}
            onClick={(e) => { e.stopPropagation(); setCoverBackground(''); pushHistory(); }}
          >
            <Trash2 size={14} /> Remove Bg
          </button>
        )}
      </div>

      {/* Deep Navy Header */}
      <div className="a4-header-block">
        <div className="a4-company-row">
          <label style={{ cursor: 'pointer', position: 'relative' }} title="Click to change logo">
            <img src={docHeader.logoUrl} alt="Logo" className="a4-logo" />
            <div data-html2canvas-ignore="true" style={{ position: 'absolute', bottom: -5, right: -5, background: '#3b82f6', borderRadius: '50%', padding: '2px', color: '#fff' }}>
              <PenTool size={10} />
            </div>
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLogoUpload} />
          </label>
          <span className="a4-comp-name">
            {renderEditableText(docHeader.companyName, (val) => setDocHeader(p => ({ ...p, companyName: val })), 'doc_company')}
          </span>
        </div>
        <div className="a4-divider-bar" />
        <h1>
          {renderEditableText(docHeader.title, (val) => setDocHeader(p => ({ ...p, title: val })), 'doc_title')}
        </h1>
        <p className="a4-subtitle">
          {renderEditableText(docHeader.subtitle, (val) => setDocHeader(p => ({ ...p, subtitle: val })), 'doc_subtitle')}
        </p>
      </div>

      {/* Body */}
      <div className="a4-body-block">
        <div className="a4-client-info">
          <h3>PREPARED FOR:</h3>
          <div className="a4-client-details">
            <p className="client-comp-name">
              {renderEditableText(clientData.companyName, (val) => setClientData(p => ({ ...p, companyName: val })), 'cli_name')}
            </p>
            <p className="client-meta">
              Attn: {renderEditableText(clientData.contactPerson, (val) => setClientData(p => ({ ...p, contactPerson: val })), 'cli_person')} · {renderEditableText(clientData.locationStr, (val) => setClientData(p => ({ ...p, locationStr: val })), 'cli_loc')}
            </p>
          </div>
        </div>

        {/* Primary Product Card */}
        <div
          className={`a4-primary-equipment ${selectedId === 'card_trigger' ? 'card-selected-highlight' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedId('card_trigger');
            setSelectedMeta({ type: 'card', fieldId: 'card_trigger' });
          }}
        >
          <h3>PRIMARY INDUSTRIAL EQUIPMENT (TRIGGER PRODUCT)</h3>
          <div className="a4-equip-details">
            <p className="equip-name">
              {renderEditableText(triggerData.productName, (val) => setTriggerData(p => ({ ...p, productName: val })), 'trig_name')}
            </p>
            <p className="equip-sku">
              SKU: {renderEditableText(triggerData.sku, (val) => setTriggerData(p => ({ ...p, sku: val })), 'trig_sku')} · Category: {renderEditableText(triggerData.categoryName, (val) => setTriggerData(p => ({ ...p, categoryName: val })), 'trig_cat')}
            </p>
            <p className="equip-desc">
              {renderEditableText(triggerData.description, (val) => setTriggerData(p => ({ ...p, description: val })), 'trig_desc')}
            </p>
          </div>
        </div>

        {/* Notes */}
        <div className="a4-custom-notes">
          <h3>ENGINEERING ANALYSIS & INTEGRATION NOTES</h3>
          <p className="notes-text">
            {renderEditableText(coverNotes, setCoverNotes, 'notes_cover')}
          </p>
        </div>

        {/* Summary Metrics Grid */}
        <div className="a4-metrics-grid">
          <div className="metric-box">
            <span className="metric-value">96.0%</span>
            <span className="metric-label">Compatibility Score</span>
          </div>
          <div className="metric-box">
            <span className="metric-value">{selectedAccessories?.length || 2}</span>
            <span className="metric-label">Recommended Items</span>
          </div>
          <div className="metric-box">
            <span className="metric-value">{triggerData.warranty}</span>
            <span className="metric-label">Compliance Certs</span>
          </div>
        </div>
      </div>

      {/* Render Custom Canvas Objects Layer */}
      {renderCustomElements('cover')}

      {/* Page Footer */}
      <div className="a4-footer-block">
        <span className="a4-confidential">CONFIDENTIAL SPECIFICATION SHEET</span>
        <span className="a4-page-num">Page {pageNum} of {pages.length}</span>
      </div>

      {/* Add Content Button */}
      <div className="page-add-floating-wrap" data-html2canvas-ignore="true">
        <button
          className="btn btn-secondary btn-sm add-object-btn"
          onClick={(e) => {
            e.stopPropagation();
            setActiveAddMenuPage(activeAddMenuPage === 'cover' ? null : 'cover');
          }}
        >
          <Plus size={14} /> Add Object
        </button>
        {activeAddMenuPage === 'cover' && renderAddMenu('cover')}
      </div>
    </div>
  );

  const renderTriggerPage = (pageNum) => (
    <div className="a4-sheet trigger-page-sheet card canvas-page" key="trigger" onClick={() => { setSelectedId(null); setSelectedMeta(null); }}>
      {alignGuides.x && <div className="guide-line-v" style={{ left: `${alignGuides.x}px` }} />}
      {alignGuides.y && <div className="guide-line-h" style={{ top: `${alignGuides.y}px` }} />}

      <div className="a4-header-block-small">
        <div className="a4-small-title">PRIMARY EQUIPMENT SPECIFICATION</div>
        <div className="a4-page-num-small">Page {pageNum} of {pages.length}</div>
      </div>

      <div className="a4-body-block-small">
        <div className="trigger-hero-row">
          <div className="trigger-icon-box">
            <Cpu size={44} style={{ color: 'var(--primary)' }} />
          </div>
          <div>
            <h2 className="trigger-hero-title">
              {renderEditableText(triggerData.productName, (val) => setTriggerData(p => ({ ...p, productName: val })), 'trig_p_name')}
            </h2>
            <p className="trigger-hero-meta">
              SKU: {renderEditableText(triggerData.sku, (val) => setTriggerData(p => ({ ...p, sku: val })), 'trig_p_sku')} · Category: {renderEditableText(triggerData.categoryName, (val) => setTriggerData(p => ({ ...p, categoryName: val })), 'trig_p_cat')}
            </p>
            <p className="trigger-hero-price">
              Est. Value: ₹{renderEditableText(triggerData.price, (val) => setTriggerData(p => ({ ...p, price: val })), 'trig_p_price')}
            </p>
          </div>
        </div>

        <div>
          <h3 className="section-sub-title">Product Overview</h3>
          <p className="section-sub-desc">
            {renderEditableText(triggerData.description, (val) => setTriggerData(p => ({ ...p, description: val })), 'trig_p_desc')}
          </p>
        </div>

        {/* Electrical & Technical Grid */}
        <div className="tech-params-grid">
          <div>
            <h4>Electrical Parameters</h4>
            <ul>
              <li>⚡ Voltage: <strong>{renderEditableText(triggerData.voltage, (val) => setTriggerData(p => ({ ...p, voltage: val })), 't_volt')}</strong></li>
              <li>🔌 Current Limit: <strong>{renderEditableText(triggerData.current, (val) => setTriggerData(p => ({ ...p, current: val })), 't_curr')}</strong></li>
              <li>⚙️ Power Consumption: <strong>{renderEditableText(triggerData.power, (val) => setTriggerData(p => ({ ...p, power: val })), 't_pow')}</strong></li>
            </ul>
          </div>
          <div>
            <h4>Technical Standards</h4>
            <ul>
              <li>📦 Stock: <strong>{renderEditableText(triggerData.stock, (val) => setTriggerData(p => ({ ...p, stock: val })), 't_stock')}</strong></li>
              <li>🏷️ Unit: <strong>{renderEditableText(triggerData.unit, (val) => setTriggerData(p => ({ ...p, unit: val })), 't_unit')}</strong></li>
              <li>🛡️ Compliance: <strong>{renderEditableText(triggerData.warranty, (val) => setTriggerData(p => ({ ...p, warranty: val })), 't_warr')}</strong></li>
            </ul>
          </div>
        </div>

        <div className="installation-notes-card">
          <h4>Technical Installation Recommendation</h4>
          <p>{renderEditableText(triggerData.notes, (val) => setTriggerData(p => ({ ...p, notes: val })), 'trig_p_notes')}</p>
        </div>
      </div>

      {renderCustomElements('trigger')}

      <div className="a4-footer-block">
        <span className="a4-confidential">SAPCON INSTRUMENTS TECHNICAL DATA SHEET</span>
        <span className="a4-page-num">Page {pageNum} of {pages.length}</span>
      </div>

      <div className="page-add-floating-wrap" data-html2canvas-ignore="true">
        <button
          className="btn btn-secondary btn-sm add-object-btn"
          onClick={(e) => {
            e.stopPropagation();
            setActiveAddMenuPage(activeAddMenuPage === 'trigger' ? null : 'trigger');
          }}
        >
          <Plus size={14} /> Add Object
        </button>
        {activeAddMenuPage === 'trigger' && renderAddMenu('trigger')}
      </div>
    </div>
  );

  const renderAccessoriesPage = (pageNum) => (
    <div className="a4-sheet accessories-page-sheet card canvas-page" key="accessories" onClick={() => { setSelectedId(null); setSelectedMeta(null); }}>
      {alignGuides.x && <div className="guide-line-v" style={{ left: `${alignGuides.x}px` }} />}
      {alignGuides.y && <div className="guide-line-h" style={{ top: `${alignGuides.y}px` }} />}

      <div className="a4-header-block-small">
        <div className="a4-small-title">TECHNICAL SPECIFICATIONS LIST</div>
        <div className="a4-page-num-small">Page {pageNum} of {pages.length}</div>
      </div>

      <div className="a4-body-block-small">
        <table className="preview-specs-table">
          <thead>
            <tr>
              <th>Product Name</th>
              <th>Category</th>
              <th>Match %</th>
              <th>Technical Voltage / Power</th>
            </tr>
          </thead>
          <tbody>
            <tr className="preview-trigger-row">
              <td><strong>{triggerData.productName}</strong> (Primary)</td>
              <td>{triggerData.categoryName}</td>
              <td>100%</td>
              <td>{triggerData.voltage} / {triggerData.power}</td>
            </tr>
            {selectedAccessories && selectedAccessories.length > 0 ? (
              selectedAccessories.map((acc, idx) => (
                <tr key={acc.id || idx}>
                  <td>{acc.product?.productName || acc.productName || 'Sapcon DN80 Level Flange Adaptor'}</td>
                  <td>{acc.product?.category?.name || acc.category?.name || 'Accessories'}</td>
                  <td>{(acc.score || 95).toFixed(0)}%</td>
                  <td>{acc.product?.voltage ? `${acc.product.voltage}V` : '24V'} / {acc.product?.power ? `${acc.product.power}W` : '5W'}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center', color: '#94a3b8' }}>
                  No accessory components selected to include in technical specifications.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {renderCustomElements('accessories')}

      <div className="a4-footer-block">
        <span className="a4-confidential">SAPCON INSTRUMENTS TECHNICAL DATA SHEET</span>
        <span className="a4-page-num">Page {pageNum} of {pages.length}</span>
      </div>

      <div className="page-add-floating-wrap" data-html2canvas-ignore="true">
        <button
          className="btn btn-secondary btn-sm add-object-btn"
          onClick={(e) => {
            e.stopPropagation();
            setActiveAddMenuPage(activeAddMenuPage === 'accessories' ? null : 'accessories');
          }}
        >
          <Plus size={14} /> Add Object
        </button>
        {activeAddMenuPage === 'accessories' && renderAddMenu('accessories')}
      </div>
    </div>
  );

  const renderOutroPage = (pageNum) => (
    <div className="a4-sheet outro-page-sheet card canvas-page" key="outro" onClick={() => { setSelectedId(null); setSelectedMeta(null); }}>
      {alignGuides.x && <div className="guide-line-v" style={{ left: `${alignGuides.x}px` }} />}
      {alignGuides.y && <div className="guide-line-h" style={{ top: `${alignGuides.y}px` }} />}

      <div className="a4-header-block-small">
        <div className="a4-small-title">TECHNICAL TERMS & DISCLAIMERS</div>
        <div className="a4-page-num-small">Page {pageNum} of {pages.length}</div>
      </div>

      <div className="a4-body-block-small">
        <div>
          <h3 className="section-sub-title">Glossary of Technical Terms</h3>
          <div className="glossary-list">
            {termsData.map((item, i) => (
              <p key={i} className="glossary-item">
                <strong>{renderEditableText(item.term, (val) => {
                  const updated = [...termsData];
                  updated[i].term = val;
                  setTermsData(updated);
                }, `term_t_${i}`)}:</strong>{' '}
                {renderEditableText(item.desc, (val) => {
                  const updated = [...termsData];
                  updated[i].desc = val;
                  setTermsData(updated);
                }, `term_d_${i}`)}
              </p>
            ))}
          </div>
        </div>

        <div>
          <h3 className="section-sub-title">Guidelines & Warranty Terms</h3>
          <p className="warranty-desc-text">
            {renderEditableText(outroNotes, setOutroNotes, 'notes_outro')}
          </p>
        </div>

        <div className="company-footer-address">
          <div>
            <p className="comp-bold">Sapcon Instruments Pvt. Ltd.</p>
            <p>131 Palshikar Colony, Indore,
              Madhya Pradesh, PIN - 45204, India <br />
              <b>Plant Address:</b><br />
              C44, Sanwer Road Industrial Area, Indore, Madhya Pradesh 452015, India
            </p>
            {/* <p>Madhya Pradesh, India</p> */}
          </div>
          <div className="comp-right">
            <p>Web: www.sapconinstruments.com</p>
            <p>Email: sales@sapcon.in</p>
            <p>Phone: +91-731-475757</p>
          </div>
        </div>
      </div>

      {renderCustomElements('outro')}

      <div className="a4-footer-block">
        <span className="a4-confidential">SAPCON INSTRUMENTS DISCLOSURE</span>
        <span className="a4-page-num">Page {pageNum} of {pages.length}</span>
      </div>

      <div className="page-add-floating-wrap" data-html2canvas-ignore="true">
        <button
          className="btn btn-secondary btn-sm add-object-btn"
          onClick={(e) => {
            e.stopPropagation();
            setActiveAddMenuPage(activeAddMenuPage === 'outro' ? null : 'outro');
          }}
        >
          <Plus size={14} /> Add Object
        </button>
        {activeAddMenuPage === 'outro' && renderAddMenu('outro')}
      </div>
    </div>
  );

  const renderBlankPage = (pageNum, pageId) => (
    <div className="a4-sheet card canvas-page" key={pageId} onClick={() => { setSelectedId(null); setSelectedMeta(null); }}>
      <div className="a4-header-block-small">
        <span className="a4-small-title">{docHeader.companyName} - Custom Note</span>
      </div>

      {renderCustomElements(pageId)}

      <div className="a4-footer-block" style={{ marginTop: 'auto' }}>
        <span className="a4-confidential">SAPCON INSTRUMENTS DISCLOSURE</span>
        <span className="a4-page-num">Page {pageNum} of {pages.length}</span>
      </div>

      <div className="page-add-floating-wrap" data-html2canvas-ignore="true">
        <button
          className="btn btn-secondary btn-sm add-object-btn"
          onClick={(e) => {
            e.stopPropagation();
            setActiveAddMenuPage(activeAddMenuPage === pageId ? null : pageId);
          }}
        >
          <Plus size={14} /> Add Object
        </button>
        {activeAddMenuPage === pageId && renderAddMenu(pageId)}
      </div>
    </div>
  );

  return (
    <div
      className="pdf-generator-page animate-fade-in"
      ref={containerRef}
      onMouseMove={handleMouseMoveCanvas}
      onMouseUp={handleMouseUpCanvas}
    >
      {/* Top Action Header */}
      <div className="pdf-gen-header">
        <button className="btn btn-secondary back-btn" onClick={() => navigate('/recommendations')}>
          <ArrowLeft size={16} /> Back to Recommendations
        </button>

        {/* Global Auto Save & History Indicator */}
        <div className="editor-status-bar">
          <div className="history-btn-group">
            <button className="btn-icon-sm" onClick={() => pushHistory()} disabled={historyIdx <= 0} title="Undo (Ctrl+Z)">
              <Undo size={14} />
            </button>
            <button className="btn-icon-sm" onClick={() => pushHistory()} disabled={historyIdx >= history.length - 1} title="Redo (Ctrl+Y)">
              <Redo size={14} />
            </button>
          </div>
          <span className={`autosave-badge ${autoSaveStatus === 'Saving...' ? 'saving' : 'saved'}`}>
            {autoSaveStatus === 'Saving...' ? <Loader size={12} className="spin" /> : <Save size={12} />}
            {autoSaveStatus}
          </span>
        </div>
      </div>

      <div className="pdf-gen-layout">
        {/* Left Control Sidebar */}
        <div className="pdf-sidebar-panel card">
          <div className="sidebar-section-header">
            <h2>PDF Catalog Generator</h2>
          </div>

          {/* Catalog Page Order Control */}
          <div className="control-section">
            <h3>Catalog Page Order</h3>
            <div className="page-order-list">
              {pages.map((p, idx) => (
                <div key={p.id} className="page-order-item">
                  <div className="p-num">{idx + 1}</div>
                  <div className="p-info">
                    <span className="p-name">{p.name}</span>
                    <span className="p-type">{p.type}</span>
                  </div>
                  <div className="p-actions">
                    <button
                      className="p-btn"
                      disabled={idx === 0}
                      onClick={() => movePage(idx, 'up')}
                      title="Move Up"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      className="p-btn"
                      disabled={idx === pages.length - 1}
                      onClick={() => movePage(idx, 'down')}
                      title="Move Down"
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button className="btn btn-secondary btn-sm" style={{ width: '100%', marginTop: '10px' }} onClick={addBlankPage}>
              <Plus size={14} /> Add Blank Page
            </button>
          </div>

          {/* Preview Zoom Controls */}
          <div className="control-section">
            <h3>Preview Zoom</h3>
            <div className="zoom-control-row">
              <button
                className="btn btn-secondary zoom-btn"
                onClick={() => setZoom(Math.max(50, zoom - 15))}
                disabled={zoom <= 50}
              >
                <ZoomOut size={14} />
              </button>
              <span className="zoom-percentage">{zoom}%</span>
              <button
                className="btn btn-secondary zoom-btn"
                onClick={() => setZoom(Math.min(150, zoom + 15))}
                disabled={zoom >= 150}
              >
                <ZoomIn size={14} />
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => setZoom(100)}>
                Reset
              </button>
            </div>
          </div>

          {/* Generate & Export Action */}
          <div className="sidebar-action-wrap">
            <button
              className="btn btn-primary generate-catalog-btn"
              onClick={handleGeneratePdf}
              disabled={generating}
            >
              {generating ? (
                <>
                  <Loader size={16} className="spin" /> Exporting PDF...
                </>
              ) : (
                <>
                  <FileText size={16} /> Generate & Download PDF
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Preview Canvas Area */}
        <div className="pdf-preview-panel">
          {/* Floating Contextual Mini Toolbar */}
          {renderFloatingToolbar()}

          <div
            className="a4-preview-scroll-wrapper"
            style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
          >
            {pages.map((page, idx) => {
              if (page.id === 'cover') return renderCoverPage(idx + 1);
              if (page.id === 'trigger') return renderTriggerPage(idx + 1);
              if (page.id === 'accessories') return renderAccessoriesPage(idx + 1);
              if (page.id === 'outro') return renderOutroPage(idx + 1);
              if (page.type === 'Custom') return renderBlankPage(idx + 1, page.id);
              return null;
            })}
          </div>
        </div>
      </div>

      {/* Success Modal using React Portal for top-layer rendering */}
      {showSuccessModal && createPortal(
        <div className="modal-overlay" onClick={() => setShowSuccessModal(false)}>
          <div className="modal-content card success-modal-panel" onClick={(e) => e.stopPropagation()}>
            <button className="close-modal-btn" onClick={() => setShowSuccessModal(false)}>
              <X size={18} />
            </button>

            <div className="success-modal-body">
              <div className="success-check-ring">
                <CheckCircle size={44} />
              </div>

              <h2>PDF Catalog Export Ready</h2>
              {/* <p>The high-fidelity edited technical catalog is compiled and ready for client delivery.</p> */}

              <div className="action-buttons-group">
                <button className="btn btn-primary download-pdf-action-btn" onClick={handleDownloadPdf}>
                  <Download size={16} /> Download PDF
                </button>
                <button className="btn btn-success email-catalog-action-btn" onClick={handleEmailCatalog}>
                  <Mail size={16} /> Email
                </button>
                <button className="btn btn-outline-primary copy-link-action-btn" onClick={handleCopyLink}>
                  {copied ? (
                    <>
                      <Check size={16} /> Link Copied!
                    </>
                  ) : (
                    <>
                      <Copy size={16} /> Copy Share Link
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default PdfGenerator;
