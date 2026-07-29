import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Download, FileText, Loader, ExternalLink, RefreshCw } from 'lucide-react';
import './ShareCatalog.css';

const ShareCatalog = () => {
  const { recommendationId } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const pdfUrl = `${apiBase}/api/v1/reports/pdf/public/${recommendationId}`;

  // Simple load validation check
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1200);

    return () => clearTimeout(timer);
  }, [recommendationId]);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = pdfUrl;
    link.setAttribute('download', `Sapcon_Catalog_${recommendationId}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="share-catalog-page animate-fade-in">
      <header className="share-topbar">
        <div className="share-brand">
          <img
            src="/sapcon_logo.png"
            alt="Sapcon Logo"
            className="share-logo"
            onError={(e) => {
              e.target.src = 'https://via.placeholder.com/64x48?text=Sapcon';
            }}
          />
          <div className="share-title-group">
            <h1>SAPCON INSTRUMENTS</h1>
            <span className="share-subtitle">Technical Product Catalog & Specs</span>
          </div>
        </div>

        <div className="share-actions">
          <button className="btn btn-primary share-download-btn" onClick={handleDownload}>
            <Download size={16} /> Download PDF
          </button>
        </div>
      </header>

      <main className="share-main-content">
        {loading ? (
          <div className="share-loader-card">
            <Loader size={36} className="spin" style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
            <h2>Loading Catalog PDF...</h2>
            <p>Fetching technical specification sheets and custom configurations.</p>
          </div>
        ) : error ? (
          <div className="share-error-card card animate-fade-in">
            <h2>Catalog Unresolved</h2>
            <p>We encountered an issue retrieving the catalog for Recommendation #{recommendationId}.</p>
            <button className="btn btn-secondary" onClick={() => setError(null)}>
              <RefreshCw size={14} /> Retry Loading
            </button>
          </div>
        ) : (
          <div className="pdf-viewer-container">
            <div className="pdf-viewer-fallback">
              <FileText size={48} style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }} />
              <h3>PDF Technical Document</h3>
              <p>
                If the document does not render automatically inside your browser,
                you can view or download it directly using the buttons below.
              </p>
              <div className="fallback-btn-group">
                <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline-primary">
                  <ExternalLink size={14} /> View Inline
                </a>
                <button onClick={handleDownload} className="btn btn-primary">
                  <Download size={14} /> Download PDF
                </button>
              </div>
            </div>
            
            <iframe
              id="shared-pdf-iframe"
              src={pdfUrl}
              className="pdf-iframe animate-fade-in"
              title={`Technical Specification Sheet #${recommendationId}`}
            />
          </div>
        )}
      </main>
    </div>
  );
};

export default ShareCatalog;
