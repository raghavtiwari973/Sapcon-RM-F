import { useState, useEffect } from 'react';
import { Package, Users, Activity, TrendingUp, BarChart3, Clock, AlertCircle } from 'lucide-react';
import api from '../services/api';
import CreateEmailCampaignModal from '../components/CreateEmailCampaignModal/CreateEmailCampaignModal';
import './Dashboard.css';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const [summary, setSummary] = useState(null);
  const [categories, setCategories] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [leadConversion, setLeadConversion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateCampaignModal, setShowCreateCampaignModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/dashboard/summary');
      const d = res.data.data;
      setSummary(d.summary);
      setCategories(d.categoryDistribution || []);
      setRecentActivity(d.recentActivity || []);
      setLeadConversion(d.leadConversion || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading your workspace...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <p className="error-text">{error}</p>
        <button className="btn btn-primary" onClick={fetchDashboard}>Retry</button>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Products', value: summary?.totalProducts ?? 0, icon: <Package size={24} />, color: '#3b82f6' },
    { label: 'Total Customers', value: summary?.totalCustomers ?? 0, icon: <Users size={24} />, color: '#8b5cf6' },
    { 
      label: 'Pending Quotes', 
      value: summary?.pendingQuotes ?? 0, 
      icon: <AlertCircle size={24} />, 
      color: (summary?.pendingQuotes ?? 0) > 0 ? '#ef4444' : '#10b981',
      pulse: (summary?.pendingQuotes ?? 0) > 0 
    },
    { label: 'Avg Open Rate', value: `${leadConversion?.openRate ?? 0}%`, icon: <Activity size={24} />, color: '#f59e0b' },
  ];

  const maxCatCount = Math.max(...categories.map(c => c.productCount), 1);

  return (
    <>
      <div className="dashboard animate-fade-in">
        <div className="page-header premium-header">
          <div>
            <h1>Welcome back! 👋</h1>
            <p>Here is what's happening with your workspace today.</p>
          </div>
          <div className="header-actions">
            <button className="btn btn-primary premium-btn" onClick={() => setShowCreateCampaignModal(true)}>
              New Campaign
            </button>
          </div>
        </div>

        {/* Pulse Stat Cards */}
        <div className="stat-grid premium-grid">
          {statCards.map((card, i) => (
            <div className={`stat-card card glass-card ${card.pulse ? 'pulse-border' : ''}`} key={i} style={{ '--accent': card.color }}>
              <div className="stat-icon-wrapper">
                <div className="stat-icon" style={{ background: `${card.color}20`, color: card.color }}>
                  {card.icon}
                </div>
              </div>
              <div className="stat-info">
                <span className="stat-value gradient-text" style={{ '--gradient-color': card.color }}>{card.value}</span>
                <span className="stat-label">{card.label}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="dashboard-main-grid">
          {/* Left Column: Workflow */}
          <div className="workflow-col">
            <div className="chart-card card glass-card full-height">
              <div className="card-header-flex">
                <h3><Clock size={18} /> Recent Activity</h3>
                <button className="btn btn-text btn-small" onClick={() => navigate('/quotes')}>View All</button>
              </div>
              
              <div className="activity-feed">
                {recentActivity.length === 0 ? (
                  <div className="empty-state">
                    <p>No recent activity found.</p>
                  </div>
                ) : (
                  recentActivity.map((act, i) => (
                    <div className="activity-item" key={i}>
                      <div className="activity-indicator"></div>
                      <div className="activity-content">
                        <p className="activity-title">{act.title}</p>
                        <span className="activity-time">
                          {new Date(act.date).toLocaleDateString()} at {new Date(act.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </span>
                      </div>
                      <div className={`status-badge ${act.status.toLowerCase().replace(' ', '-')}`}>
                        {act.status}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Growth Engine */}
          <div className="growth-col">
            <div className="chart-card card glass-card full-height">
              <h3><TrendingUp size={18} /> Lead Conversion Funnel</h3>
              <div className="funnel-container">
                {leadConversion && leadConversion.totalRecipients > 0 ? (
                  <>
                    <div className="funnel-step primary">
                      <div className="funnel-label">Total Recipients</div>
                      <div className="funnel-bar" style={{ width: '100%' }}>
                        <span>{leadConversion.totalRecipients}</span>
                      </div>
                    </div>
                    
                    <div className="funnel-step warning">
                      <div className="funnel-label">Emails Opened ({leadConversion.openRate}%)</div>
                      <div className="funnel-bar" style={{ width: `${Math.max((leadConversion.totalOpened / leadConversion.totalRecipients) * 100, 5)}%` }}>
                        <span>{leadConversion.totalOpened}</span>
                      </div>
                    </div>

                    <div className="funnel-step info">
                      <div className="funnel-label">Links Clicked ({leadConversion.clickRate}%)</div>
                      <div className="funnel-bar" style={{ width: `${Math.max((leadConversion.totalClicked / leadConversion.totalRecipients) * 100, 5)}%` }}>
                        <span>{leadConversion.totalClicked}</span>
                      </div>
                    </div>

                    <div className="funnel-step success">
                      <div className="funnel-label">Quotes Requested ({leadConversion.conversionRate}%)</div>
                      <div className="funnel-bar" style={{ width: `${Math.max((leadConversion.totalQuotes / leadConversion.totalRecipients) * 100, 5)}%` }}>
                        <span>{leadConversion.totalQuotes}</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="empty-state">
                    <p>Not enough campaign data to show conversion funnel.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Category Distribution */}
        <div className="chart-card card glass-card category-card">
          <h3><BarChart3 size={18} /> Category Distribution</h3>
          <div className="premium-bar-chart">
            {categories.length === 0 && <p className="no-data">No categories found</p>}
            {categories.map((cat, i) => (
              <div className="premium-bar-item" key={i}>
                <div className="premium-bar-label">{cat.categoryName}</div>
                <div className="premium-bar-track">
                  <div
                    className="premium-bar-fill"
                    style={{ width: `${(cat.productCount / maxCatCount) * 100}%` }}
                  ></div>
                </div>
                <div className="premium-bar-value">{cat.productCount}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <CreateEmailCampaignModal
        show={showCreateCampaignModal}
        onClose={() => setShowCreateCampaignModal(false)}
        onComplete={fetchDashboard}
      />
    </>
  );
};

export default Dashboard;
