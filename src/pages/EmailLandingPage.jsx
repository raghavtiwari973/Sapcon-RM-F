import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Download, FileText, CheckCircle, ShieldCheck, Mail, Phone, Globe, ExternalLink, Award, AlertCircle } from 'lucide-react';
import axios from 'axios';
import './EmailLandingPage.css';

// --- Subcomponents for Dynamic Sections ---

const HeroSection = ({ hero }) => {
  if (!hero) return null;
  return (
    <section className="welcome-banner card">
      <h2>{hero.title || 'Technical Proposal & Compatibility Specs'}</h2>
      <div className="email-builder-context" style={{ fontSize: '15px', color: '#4b5563', lineHeight: '1.6' }}>
        {hero.subtitle && (
          <p style={{ fontWeight: '500', color: '#1f2937', marginBottom: '15px' }}>
            {hero.subtitle}
          </p>
        )}
        {hero.body && (
          <div style={{ whiteSpace: 'pre-wrap', marginBottom: '20px' }} dangerouslySetInnerHTML={{ __html: hero.body }} />
        )}
      </div>
    </section>
  );
};

const ProductSection = ({ products }) => {
  if (!products || products.length === 0) return null;
  return (
    <div id="products">
      {products.map((prod, idx) => (
        <section key={idx} className="product-details-card card">
          <span className="section-tag">Equipment Recommendation</span>
          <h2>{prod.name}</h2>
          <span className="product-sku">SKU: {prod.sku}</span>
          
          <p className="product-desc">{prod.description}</p>

          <div className="product-specs-grid">
            <div className="spec-item">
              <span className="spec-label">Voltage Range</span>
              <span className="spec-val">{prod.voltage ? `${prod.voltage} V` : '24 VDC'}</span>
            </div>
            <div className="spec-item">
              <span className="spec-label">Current Limit</span>
              <span className="spec-val">{prod.current ? `${prod.current} A` : '1.2 A'}</span>
            </div>
            <div className="spec-item">
              <span className="spec-label">Temperature Range</span>
              <span className="spec-val">{prod.temperature || '-20°C to 180°C'}</span>
            </div>
            <div className="spec-item">
              <span className="spec-label">Compliance Certs</span>
              <span className="spec-val">{prod.warranty || 'CE, RoHS, ATEX'}</span>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
};

const GallerySection = ({ images }) => {
  if (!images || images.length === 0) return null;
  return (
    <section className="gallery-section card">
      <h3 style={{ marginBottom: '15px' }}>Product Images</h3>
      <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
        {images.map((img, idx) => (
          <img key={idx} src={img} alt={`Gallery ${idx}`} style={{ width: '150px', height: '150px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
        ))}
      </div>
    </section>
  );
};

const CatalogSection = ({ catalog, onDownload, pdfs }) => {
  const hasMultiple = pdfs && pdfs.length > 0;
  if (!catalog?.pdf && !hasMultiple) return null;
  
  return (
    <section id="pdfs" className="additional-pdfs-section card">
      <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <FileText size={20} color="#64748b"/> Technical Documents
      </h3>

      {hasMultiple ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginTop: '15px' }}>
          {pdfs.map((pdf, idx) => (
             <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                 <FileText size={20} color="#94a3b8" />
                 <div>
                   <h4 style={{ margin: 0, fontSize: '15px', color: '#334155' }}>
                      {pdf.name || pdf.url?.split('/').pop() || `Document ${idx + 1}`}
                   </h4>
                 </div>
               </div>
               <button onClick={() => onDownload(pdf.url || pdf)} className="btn btn-outline-primary" style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                 <Download size={14} /> Download
               </button>
             </div>
          ))}
        </div>
      ) : (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', border: '1px solid #e2e8f0', borderRadius: '8px', marginTop: '15px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <FileText size={20} color="#94a3b8" />
            <div>
              <h4 style={{ margin: 0, fontSize: '15px', color: '#334155' }}>Technical Specification Document</h4>
            </div>
          </div>
          <button onClick={() => onDownload(catalog.pdf)} className="btn btn-outline-primary" style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Download size={14} /> Download
          </button>
        </div>
      )}
      
      {(!hasMultiple && catalog?.pdf) && (
        <div className="pdf-viewer-container" style={{ marginTop: '20px' }}>
          <iframe
            src={catalog.pdf}
            className="pdf-iframe animate-fade-in"
            title={`Technical Specification Sheet`}
            style={{ width: '100%', height: '500px', border: '1px solid #e2e8f0', borderRadius: '8px' }}
          />
        </div>
      )}
    </section>
  );
};

const CertificatesSection = ({ certs, onDownload }) => {
  if (!certs || certs.length === 0) return null;
  return (
    <section id="certs" className="certificates-section card">
      <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Award size={20} color="#64748b"/> Compliance & Certificates
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginTop: '15px' }}>
        {certs.map((cert, idx) => (
          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <ShieldCheck size={20} color="#10b981" />
              <div>
                <h4 style={{ margin: 0, fontSize: '15px', color: '#334155' }}>
                  {cert.name || cert.url?.split('/').pop() || `Certificate ${idx + 1}`}
                </h4>
              </div>
            </div>
            <button onClick={() => onDownload(cert.url || cert)} className="btn btn-outline-primary" style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Download size={14} /> Download
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};

const VideoSection = ({ videos }) => {
  if (!videos || videos.length === 0) return null;
  return (
    <section id="videos" className="videos-section card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
      <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '1.1rem' }}>
        <span style={{ color: '#ef4444', fontSize: '18px' }}>▶</span> Product Videos
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {videos.map((vid, idx) => (
          <div key={idx} style={{ borderRadius: '6px', overflow: 'hidden', background: '#000', border: '1px solid #e2e8f0' }}>
            <video controls style={{ width: '100%', display: 'block', outline: 'none' }}>
              <source src={vid.url || vid} type="video/mp4" />
              Your browser does not support the video tag.
            </video>
            <div style={{ padding: '8px 10px', background: '#f8fafc', fontSize: '13px', color: '#334155', fontWeight: '500', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {vid.name || vid.url?.split('/').pop() || `Video ${idx + 1}`}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

const QuoteFormSection = ({ onSubmit, formState, setFormState }) => {
  return (
    <section className="quote-form-card card">
      <h3>Request Quote / Speak to Expert</h3>
      <p className="form-info-text">Submit your inquiry details directly. Our assigned sales representative will follow up.</p>
      
      {formState.submitted ? (
        <div className="quote-success-banner">
          <CheckCircle size={32} style={{ color: 'var(--success)', marginBottom: '0.5rem' }} />
          <h4>Inquiry Sent Successfully</h4>
          <p>A sales representative has been notified and will contact you shortly.</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="quote-form-body">
          <div className="form-group">
            <label htmlFor="q-name">Name</label>
            <input
              id="q-name"
              type="text"
              className="input"
              placeholder="Your Full Name"
              value={formState.name}
              onChange={(e) => setFormState(p => ({ ...p, name: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="q-company">Company Name</label>
            <input
              id="q-company"
              type="text"
              className="input"
              placeholder="Your Company Name"
              value={formState.companyName}
              onChange={(e) => setFormState(p => ({ ...p, companyName: e.target.value }))}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="q-number">Phone Number</label>
            <input
              id="q-number"
              type="tel"
              className="input"
              placeholder="Your Phone Number"
              value={formState.number}
              onChange={(e) => setFormState(p => ({ ...p, number: e.target.value }))}
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="q-email">Email Address</label>
            <input
              id="q-email"
              type="email"
              className="input"
              placeholder="Your Email Address"
              value={formState.email}
              onChange={(e) => setFormState(p => ({ ...p, email: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="q-source">Where did you hear about us?</label>
            <select
              id="q-source"
              className="input"
              value={formState.source}
              onChange={(e) => {
                setFormState(p => ({ ...p, source: e.target.value }));
                if (e.target.value !== 'Other') {
                  setFormState(p => ({ ...p, otherSource: '' }));
                }
              }}
            >
              <option value="">Select an option</option>
              <option value="LinkedIn">LinkedIn</option>
              <option value="Instagram">Instagram</option>
              <option value="Facebook">Facebook</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Other">Other (Please specify)</option>
            </select>
          </div>

          {formState.source === 'Other' && (
            <div className="form-group">
              <label htmlFor="q-other-source">Specify other source</label>
              <input
                id="q-other-source"
                type="text"
                className="input"
                placeholder="e.g. Trade Show, Referral"
                value={formState.otherSource}
                onChange={(e) => setFormState(p => ({ ...p, otherSource: e.target.value }))}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="q-msg">Inquiry Details (Message)</label>
            <textarea
              id="q-msg"
              className="input textarea"
              rows="4"
              placeholder="e.g. We require a quote for 5 units of level switches."
              value={formState.message}
              onChange={(e) => setFormState(p => ({ ...p, message: e.target.value }))}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary w-full" disabled={formState.submitting}>
            {formState.submitting ? 'Submitting...' : 'Submit Quote Request'}
          </button>
        </form>
      )}
    </section>
  );
};


const EmailLandingPage = () => {
  const { trackingCode } = useParams();
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [quoteForm, setQuoteForm] = useState({
    name: '',
    companyName: '',
    number: '',
    email: '',
    source: '',
    otherSource: '',
    message: '',
    submitted: false,
    submitting: false
  });

  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  useEffect(() => {
    fetchSnapshot();
  }, [trackingCode]);

  const fetchSnapshot = async () => {
    setLoading(true);
    setError('');
    try {
      const queryParams = window.location.search;
      const res = await axios.get(`${apiBase}/api/v1/client-dashboard/${trackingCode}${queryParams}`);
      setSnapshot(res.data.data.snapshot);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resolve landing page tracking code');
    } finally {
      setLoading(false);
    }
  };

  const logEvent = async (eventType) => {
    try {
      await axios.post(`${apiBase}/api/v1/client-dashboard/event`, {
        uniqueTrackingCode: trackingCode,
        event: eventType
      });
    } catch (err) {
      console.error('Failed to log tracking event:', eventType, err);
    }
  };

  const handleDownloadPDF = (pdfUrl) => {
    logEvent('pdf_downloaded');
    window.open(pdfUrl, '_blank');
  };

  const handleQuoteSubmit = async (e) => {
    e.preventDefault();
    setQuoteForm(p => ({ ...p, submitting: true }));
    try {
      await axios.post(`${apiBase}/api/v1/client-dashboard/event`, {
        uniqueTrackingCode: trackingCode,
        event: 'quote_requested',
        details: {
          name: quoteForm.name,
          companyName: quoteForm.companyName,
          number: quoteForm.number,
          email: quoteForm.email,
          source: quoteForm.source === 'Other' ? quoteForm.otherSource : quoteForm.source,
          message: quoteForm.message
        }
      });
      setQuoteForm(p => ({ ...p, submitting: false, submitted: true }));
    } catch {
      setQuoteForm(p => ({ ...p, submitting: false }));
      alert('Failed to submit quote request. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="landing-loader-screen">
        <div className="spinner"></div>
        <h2>SAPCON INSTRUMENTS</h2>
        <p>Loading your personalized technical proposal...</p>
      </div>
    );
  }

  if (error || !snapshot) {
    return (
      <div className="landing-error-screen">
        <AlertCircle size={48} style={{ color: 'var(--danger)', marginBottom: '1.5rem' }} />
        <h2>Proposal Unresolved</h2>
        <p>{error || 'The tracking code is invalid or has expired.'}</p>
        <p className="hint-text">Please contact your SAPCON sales representative for assistance.</p>
      </div>
    );
  }

  return (
    <div className="tracked-landing-page">
      <header className="landing-navbar">
        <div className="navbar-container">
          <div className="navbar-brand">
            <img src={snapshot.company?.logo || "/sapcon_logo.png"} alt="Sapcon Logo" className="navbar-logo" />
            <div className="brand-text">
              <h1>{snapshot.company?.name || 'SAPCON INSTRUMENTS'}</h1>
            </div>
          </div>
          <div className="navbar-actions">
            {snapshot.catalog?.pdf ? (
              <button className="btn btn-primary share-download-btn" onClick={() => handleDownloadPDF(snapshot.catalog.pdf)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, padding: '0.5rem 1rem' }}>
                <Download size={16} /> Download PDF
              </button>
            ) : (
              <div className="navbar-cert">
                <ShieldCheck size={18} /> ATEX Verified
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="landing-body container animate-fade-in">
        
        <HeroSection hero={snapshot.hero} />

        <div className="landing-grid">
          {/* Left Main column - Products, Specifications, Videos */}
          <div className="landing-left-column">
            <div className="docs-horizontal-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
              <CertificatesSection certs={snapshot.certs} onDownload={handleDownloadPDF} />
              <CatalogSection catalog={snapshot.catalog} pdfs={snapshot.pdfs} onDownload={handleDownloadPDF} />
            </div>
            
            <ProductSection products={snapshot.products} />
            <GallerySection images={snapshot.gallery} />
          </div>

          {/* Right column - Sidebar catalogs, quote forms */}
          <div className="landing-right-column">
            <VideoSection videos={snapshot.videos} />
            <QuoteFormSection 
              onSubmit={handleQuoteSubmit} 
              formState={quoteForm} 
              setFormState={setQuoteForm} 
            />
          </div>
        </div>
      </main>

      <footer className="landing-footer">
        <div className="container footer-content">
          <p>© {new Date().getFullYear()} {snapshot.company?.name || 'SAPCON Instruments Private Ltd.'}.</p>
          <div className="footer-links">
            <span><Mail size={12} /> {snapshot.company?.email || 'support@sapcon.com'}</span>
            <span><Globe size={12} /> {snapshot.company?.website || 'www.sapconinstruments.com'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default EmailLandingPage;
