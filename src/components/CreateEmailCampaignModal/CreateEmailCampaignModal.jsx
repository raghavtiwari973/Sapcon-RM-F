import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronDown, Mail, Sparkles, Layout, CheckCircle2, AlertCircle, Lightbulb, Save, Send } from 'lucide-react';
import api from '../../services/api';
import './CreateEmailCampaignModal.css';
import { useNavigate } from 'react-router-dom';

const STEPS = [
  { num: 1, label: 'Template Details' },
  { num: 2, label: 'Email Builder' },
];

const CAMPAIGN_TYPES = [
  'Product Recommendation',
  'Cross Sell',
  'Upsell',
  'Welcome Email',
  'Product Launch',
  'Follow-up',
  'Custom',
];

const INITIAL_FORM = {
  campaignName: '',
  campaignType: '',
  subjectLine: '',
};

const SelectField = ({ id, label, options, value, onChange }) => (
  <div className="cecm-form-group">
    <label htmlFor={id}>{label}</label>
    <div className="cecm-select-wrapper">
      <select
        id={id}
        className="cecm-input cecm-select" // Added cecm-input for consistent styling
        value={value}
        onChange={e => onChange(e.target.value)}
      >
        <option value="">— Select a type —</option>
        {options.map((opt) => ( // Changed to map directly, added default option
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <ChevronDown size={18} className="cecm-select-chevron" aria-hidden />
    </div>
  </div>
);

const TextField = ({ id, label, type = 'text', placeholder, value, onChange }) => (
  <div className="cecm-form-group">
    <label htmlFor={id}>{label}</label>
    <input
      id={id}
      type={type}
      className="cecm-input"
      placeholder={placeholder}
      value={value}
      onChange={e => onChange(e.target.value)}
    />
  </div>
);

const ReviewRow = ({ label, value }) => (
  <div className="cecm-review-row">
    <span className="cecm-review-label">{label}</span>
    <span className="cecm-review-value">{value || '—'}</span>
  </div>
);

const CreateEmailCampaignModal = ({ show, onClose, onComplete }) => {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const [currentStep] = useState(1); // This is now always 1
  const [stepError, setStepError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const bodyRef = useRef(null);

  const [form, setForm] = useState(INITIAL_FORM);

  const updateField = (field) => (value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const scrollBodyToTop = () => {
    bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClose = useCallback(() => {
    setClosing(true);
    setTimeout(() => { // Corresponds to animation duration
      setClosing(false);
      setVisible(false); // Fully hide after animation
      onClose(); // Notify parent
    }, 250); // Animation duration
  }, [onClose]);

  useEffect(() => {
    if (show) {
      setVisible(true);
      setStepError('');
      setDraftSaved(false);
      document.body.classList.add('cecm-modal-open');

      const saved = localStorage.getItem('emailCampaignDraft');
      if (saved) {
        setForm(JSON.parse(saved));
      } else {
        setForm(INITIAL_FORM);
      }
    } else {
      document.body.classList.remove('cecm-modal-open');
    }
  }, [show]);

  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show, handleClose]);

  const validateStep = (step) => {
    if (!form.campaignName.trim()) return 'Template name is required.';
    if (!form.campaignType) return 'Please select a campaign type.';
    if (!form.subjectLine.trim()) return 'Subject line is required.';
    return '';
  };

  const handleNext = async () => {
    const error = validateStep(currentStep);
    if (error) {
      setStepError(error);
      return;
    }
    setStepError('');

    // Create a new template and then navigate to the builder.
    setSubmitting(true);
    try {
      const res = await api.post('/email-marketing/templates', {
        name: form.campaignName,
        type: form.campaignType,
        subject: form.subjectLine,
        html: '',
        json_layout: [],
        status: 'draft',
      });
      const newTemplateId = res.data.data.template.id;
      navigate(`/email-marketing/builder/${newTemplateId}`); // 1. Navigate to the builder first
      localStorage.removeItem('emailCampaignDraft');
      handleClose(); // 2. Close the modal
      if (onComplete) onComplete(); // 3. Refresh the dashboard in the background
    } catch (err) {
      setStepError(err.response?.data?.message || 'Failed to create template. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDraft = () => {
    localStorage.setItem('emailCampaignDraft', JSON.stringify(form));
    setDraftSaved(true);
    setTimeout(() => setDraftSaved(false), 2500);
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <>
            <div className="cecm-form-grid">
              <TextField id="campaignName" label="Template Name *" placeholder="e.g., Orbit Lite Cross Sell" value={form.campaignName} onChange={updateField('campaignName')} />
              <SelectField id="campaignType" label="Campaign Type *" options={CAMPAIGN_TYPES} value={form.campaignType} onChange={updateField('campaignType')} />
              <TextField id="subjectLine" label="Subject Line *" placeholder="e.g., Complete your automation with these recommended products" value={form.subjectLine} onChange={updateField('subjectLine')} />
            </div>

            <div className="cecm-info-card">
              <div className="cecm-info-card-header">
                <Lightbulb size={18} className="cecm-info-icon" />
                <h4 className="cecm-info-title">What happens next?</h4>
              </div>
              <p className="cecm-info-description">After clicking Continue, you'll build your email by:</p>
              <ul className="cecm-info-list">
                <li>Designing the email layout</li>
                <li>Adding recommended products</li>
                <li>Attaching PDF catalogs & videos</li>
                <li>Configuring AI recommendations</li>
                <li>Personalizing content & previewing</li>
              </ul>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  if (!visible) return null;

  const modal = (
    <div
      className={`cecm-overlay ${closing ? 'cecm-overlay--closing' : ''}`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cecm-title"
    >
      <div
        className={`cecm-modal ${closing ? 'cecm-modal--closing' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="cecm-header">
          <div className="cecm-header-left">
            <span className="cecm-category">📧 Email Marketing</span>
            <h1 id="cecm-title" className="cecm-title">Create New Email Template</h1>
            <p className="cecm-subtitle">
              Create a personalized email campaign with AI-powered recommendations, PDFs, videos, and product cards.
            </p>
          </div>
          <button
            type="button"
            className="cecm-close-btn"
            onClick={handleClose}
            aria-label="Close modal"
          >
            <X size={22} strokeWidth={2} />
          </button>
        </header>

        <div className="cecm-body" ref={bodyRef}>
          <nav className="cecm-steps" aria-label="Campaign creation progress">
            {STEPS.map((step, i) => (
              <React.Fragment key={step.num}>
                <button
                  type="button"
                  className={`cecm-step ${currentStep === step.num ? 'cecm-step--active' : ''} ${currentStep > step.num ? 'cecm-step--done' : ''}`}
                  onClick={() => {}}
                  disabled={step.num > currentStep}
                  aria-current={currentStep === step.num ? 'step' : undefined}
                >
                  <span className="cecm-step-num">{currentStep > step.num ? '✓' : step.num}</span>
                  <span className="cecm-step-label">{step.label}</span>
                </button>
                {i < STEPS.length - 1 && (
                  <div className={`cecm-step-connector ${currentStep > step.num ? 'cecm-step-connector--done' : ''}`} aria-hidden />
                )}
              </React.Fragment>
            ))}
          </nav>

          {stepError && (
            <div className="cecm-step-error" role="alert">
              <AlertCircle size={16} />
              <span>{stepError}</span>
            </div>
          )}

          {draftSaved && (
            <div className="cecm-draft-toast" role="status">
              <CheckCircle2 size={16} />
              <span>Draft saved successfully</span>
            </div>
          )}

          <div key={currentStep} className="cecm-step-content">
            {renderStepContent()}
          </div>
        </div>

        <footer className="cecm-footer">
          <button type="button" className="cecm-btn cecm-btn-secondary" onClick={handleClose}>
            Cancel
          </button>
          <button type="button" className="cecm-btn cecm-btn-outline" onClick={handleSaveDraft}>
            <Save size={16} /> Save Draft
          </button>
          <button
            type="button"
            className="cecm-btn cecm-btn-primary"
            onClick={handleNext}
            disabled={submitting}
          >
            {submitting ? 'Creating...' : 'Continue →'}
          </button>
        </footer>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
};

export default CreateEmailCampaignModal;
