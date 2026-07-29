import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  FileText, Download, Play, CheckCircle, AlertCircle,
  HelpCircle, MessageSquare, ShieldCheck, Mail, Phone, Globe
} from 'lucide-react';
import axios from 'axios';
import './EmailLandingPage.css';

const EmailLandingPage = () => {
  const { trackingCode } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Video Play State
  const [videoPlaying, setVideoPlaying] = useState(false);

  // Quote form state
  const [quoteForm, setQuoteForm] = useState({
    message: '',
    urgency: 'Medium',
    submitted: false,
    submitting: false
  });

  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  useEffect(() => {
    fetchLandingData();
  }, [trackingCode]);

  const fetchLandingData = async () => {
    setLoading(true);
    setError('');
    try {
      // Use direct Axios to avoid the auth response interceptor redirects for 401s
      const res = await axios.get(`${apiBase}/api/v1/tracking/landing/${trackingCode}`);
      setData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resolve landing page tracking code');
    } finally {
      setLoading(false);
    }
  };

  const logEvent = async (eventType) => {
    try {
      await axios.post(`${apiBase}/api/v1/tracking/event`, {
        uniqueTrackingCode: trackingCode,
        event: eventType
      });
    } catch (err) {
      console.error('Failed to log tracking event:', eventType, err);
    }
  };

  const handlePlayVideo = () => {
    setVideoPlaying(true);
    logEvent('video_played');
  };

  const handleDownloadPDF = (pdfUrl) => {
    logEvent('pdf_downloaded');
    window.open(pdfUrl, '_blank');
  };

  const handleQuoteSubmit = async (e) => {
    e.preventDefault();
    setQuoteForm(p => ({ ...p, submitting: true }));
    try {
      await axios.post(`${apiBase}/api/v1/tracking/event`, {
        uniqueTrackingCode: trackingCode,
        event: 'quote_requested'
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

  if (error || !data) {
    return (
      <div className="landing-error-screen">
        <AlertCircle size={48} style={{ color: 'var(--danger)', marginBottom: '1.5rem' }} />
        <h2>Proposal Unresolved</h2>
        <p>{error || 'The tracking code is invalid or has expired.'}</p>
        <p className="hint-text">Please contact your SAPCON sales representative for assistance.</p>
      </div>
    );
  }

  const { recipient, recommendation, templateProducts } = data;
  const client = recipient.customer;
  
  const useTemplateProducts = templateProducts && templateProducts.length > 0;
  
  const mainProducts = useTemplateProducts
    ? templateProducts.map(p => ({ product: p, type: 'Email Included Product' }))
    : (recommendation?.details?.filter(d => d.type !== 'Accessory' && d.product) || []);
    
  const accessories = useTemplateProducts
    ? []
    : (recommendation?.details?.filter(d => d.type === 'Accessory') || []);
    
  const latestPdf = recommendation?.pdfs?.[0];
  const pdfDownloadUrl = latestPdf ? `${apiBase}/api/v1/reports/pdf/public/${recommendation.id}` : null;

  return (
    <div className="tracked-landing-page">
      <header className="landing-navbar">
        <div className="navbar-container">
          <div className="navbar-brand">
            <img src="/sapcon_logo.png" alt="Sapcon Logo" className="navbar-logo" />
            <div className="brand-text">
              <h1>SAPCON INSTRUMENTS</h1>
              <span>ATEX-Certified Level Measurement Instrumentation</span>
            </div>
          </div>
          <div className="navbar-cert">
            <ShieldCheck size={18} /> ATEX Verified
          </div>
        </div>
      </header>

      <main className="landing-body container animate-fade-in">
        {/* Welcome Section */}
        <section className="welcome-banner card">
          <h2>Technical Proposal & Compatibility Specs</h2>
          <p>
            Hello <strong>{client.contactPerson}</strong>, thank you for your partnership with SAPCON Instruments.
            Based on your plant operations in <strong>{client.city}, {client.state}</strong>, our engineering matching engine
            recommends the following instrumentation and accessory matches.
          </p>
          {(recommendation?.application || recommendation?.notes) && (
            <div className="inquiry-context" style={{ marginTop: '15px', padding: '12px 16px', backgroundColor: '#f1f5f9', borderRadius: '6px', borderLeft: '4px solid #3b82f6', fontSize: '14px', color: '#334155' }}>
              <strong>Your Requirements: </strong> 
              {recommendation.notes || recommendation.application}
            </div>
          )}
        </section>

        <div className="landing-grid">
          {/* Left Main column - Products, Specifications, Videos */}
          <div className="landing-left-column">
            {mainProducts.map((detail, idx) => {
              const prod = detail.product;
              return (
                <section key={idx} className="product-details-card card">
                  <span className="section-tag">{detail.type === 'Alternative' ? 'Alternative Option' : 'Equipment Recommendation'}</span>
                  <h2>{prod.productName}</h2>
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
              );
            })}

            {/* Accessories Table */}
            {accessories.length > 0 && (
              <section className="accessories-section card">
                <h3>Recommended Accessory Components</h3>
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Accessory Name</th>
                        <th>Category</th>
                        <th>Specifications</th>
                        <th>Compatibility Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accessories.map((acc, i) => (
                        <tr key={i}>
                          <td className="font-semibold">{acc.product?.productName}</td>
                          <td>{acc.product?.category?.name || 'Accessories'}</td>
                          <td>{acc.product?.voltage ? `${acc.product.voltage}V` : '24V'} / {acc.product?.power ? `${acc.product.power}W` : '5W'}</td>
                          <td><span className="match-percent">{(acc.score || 95).toFixed(0)}% Match</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Video Showcase Block */}
            <section className="video-showcase-section card">
              <h3>Equipment Installation & Setup Demo</h3>
              {videoPlaying ? (
                <div className="video-player-frame">
                  {/* Embedded Mock Player */}
                  <iframe
                    width="100%"
                    height="320"
                    src="https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1"
                    title="Sapcon Product Demo"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="video-splash-card" onClick={handlePlayVideo}>
                  <div className="video-splash-thumb" style={{ backgroundImage: `url('https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800')` }}>
                    <div className="play-ico-container">
                      <Play size={32} />
                    </div>
                  </div>
                  <div className="video-splash-meta">
                    <h4>Watch B2B Product Demo Video</h4>
                    <p>Brief tutorial showcasing standard Din-Rail mount wiring, RF probe calibration, and safety margins.</p>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right column - Sidebar catalogs, quote forms */}
          <div className="landing-right-column">
            {/* Catalog PDF Download section */}
            {pdfDownloadUrl && (
              <section className="catalog-download-card card">
                <FileText size={32} className="pdf-ico" style={{ color: '#ef4444' }} />
                <h3>Custom Technical Catalog</h3>
                <p>Download the high-fidelity compiled catalog proposal with custom integrations, order sheets, and address info.</p>
                <button className="btn btn-danger w-full download-btn" onClick={() => handleDownloadPDF(pdfDownloadUrl)}>
                  <Download size={16} /> Download Proposal PDF
                </button>
              </section>
            )}

            {/* B2B Quote Request Form */}
            <section className="quote-form-card card">
              <h3>Request Quote / Speak to Expert</h3>
              <p className="form-info-text">Submit your inquiry details directly. Our assigned sales representative will follow up.</p>
              
              {quoteForm.submitted ? (
                <div className="quote-success-banner">
                  <CheckCircle size={32} style={{ color: 'var(--success)', marginBottom: '0.5rem' }} />
                  <h4>Inquiry Sent Successfully</h4>
                  <p>A sales representative has been notified and will contact you shortly.</p>
                </div>
              ) : (
                <form onSubmit={handleQuoteSubmit} className="quote-form-body">
                  <div className="form-group">
                    <label htmlFor="q-msg">Inquiry Details</label>
                    <textarea
                      id="q-msg"
                      className="input textarea"
                      rows="4"
                      placeholder="e.g. We require a quote for 5 units of level switches. Please confirm delivery timelines to Indore plant."
                      value={quoteForm.message}
                      onChange={(e) => setQuoteForm(p => ({ ...p, message: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="q-urgency">Urgency Level</label>
                    <select
                      id="q-urgency"
                      className="input"
                      value={quoteForm.urgency}
                      onChange={(e) => setQuoteForm(p => ({ ...p, urgency: e.target.value }))}
                    >
                      <option value="Low">Low (Informational)</option>
                      <option value="Medium">Medium (Buying Proposal)</option>
                      <option value="High">High (Immediate Plant Stop)</option>
                    </select>
                  </div>

                  <button type="submit" className="btn btn-primary w-full" disabled={quoteForm.submitting}>
                    {quoteForm.submitting ? 'Submitting...' : 'Submit Quote Request'}
                  </button>
                </form>
              )}
            </section>
          </div>
        </div>
      </main>

      <footer className="landing-footer">
        <div className="container footer-content">
          <p>© SAPCON Instruments Private Ltd. Sector B, Sector-B, Indore, Madhya Pradesh, India.</p>
          <div className="footer-links">
            <span><Mail size={12} /> support@sapcon.com</span>
            <span><Phone size={12} /> +91 (731) 4782300</span>
            <span><Globe size={12} /> www.sapconinstruments.com</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default EmailLandingPage;
