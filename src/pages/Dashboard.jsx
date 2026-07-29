import { useState, useEffect } from 'react';
import { Package, Users, FileText, Mail, TrendingUp, BarChart3, Plus } from 'lucide-react';
import api from '../services/api';
import CreateEmailCampaignModal from '../components/CreateEmailCampaignModal/CreateEmailCampaignModal';
import './Dashboard.css';

const Dashboard = () => {
  const [summary, setSummary] = useState(null);
  const [categories, setCategories] = useState([]);
  const [monthlyCharts, setMonthlyCharts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateCampaignModal, setShowCreateCampaignModal] = useState(false);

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
      setMonthlyCharts(d.monthlyCharts || []);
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
        <p>Loading dashboard...</p>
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
    { label: "Today's PDFs", value: summary?.todayPDFs ?? 0, icon: <FileText size={24} />, color: '#10b981' },
    { label: "Today's Emails", value: summary?.todayEmails ?? 0, icon: <Mail size={24} />, color: '#f59e0b' },
    { label: 'Rec. Accuracy', value: `${summary?.recommendationAccuracy ?? 0}%`, icon: <TrendingUp size={24} />, color: '#ef4444' },
  ];

  const maxCatCount = Math.max(...categories.map(c => c.productCount), 1);
  const maxMonthlyVal = Math.max(
    ...monthlyCharts.map(m => Math.max(m.customerGrowth, m.productGrowth, m.pdfGrowth, m.emailGrowth)),
    1
  );

  return (
    <>
      <div className="dashboard animate-fade-in">
        <div className="page-header">
          <div>
            <h1>Dashboard Overview</h1>
            <p>Real-time platform metrics from your database</p>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="stat-grid">
          {statCards.map((card, i) => (
            <div className="stat-card card" key={i} style={{ '--accent': card.color }}>
              <div className="stat-icon" style={{ background: `${card.color}20`, color: card.color }}>
                {card.icon}
              </div>
              <div className="stat-info">
                <span className="stat-value">{card.value}</span>
                <span className="stat-label">{card.label}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="charts-row">
          {/* Category Distribution */}
          <div className="chart-card card">
            <h3><BarChart3 size={18} /> Category Distribution</h3>
            <div className="bar-chart">
              {categories.length === 0 && <p className="no-data">No categories found</p>}
              {categories.map((cat, i) => (
                <div className="bar-item" key={i}>
                  <div className="bar-label">{cat.categoryName}</div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${(cat.productCount / maxCatCount) * 100}%` }}
                    ></div>
                  </div>
                  <div className="bar-value">{cat.productCount}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly Growth */}
          <div className="chart-card card">
            <h3><TrendingUp size={18} /> Monthly Growth (Last 6 Months)</h3>
            <div className="monthly-chart">
              {monthlyCharts.length === 0 && <p className="no-data">No monthly data</p>}
              <div className="chart-bars-container">
                {monthlyCharts.map((m, i) => (
                  <div className="month-col" key={i}>
                    <div className="month-bars">
                      <div className="mini-bar customers" style={{ height: `${(m.customerGrowth / maxMonthlyVal) * 100}%` }} title={`Customers: ${m.customerGrowth}`}></div>
                      <div className="mini-bar products" style={{ height: `${(m.productGrowth / maxMonthlyVal) * 100}%` }} title={`Products: ${m.productGrowth}`}></div>
                      <div className="mini-bar pdfs" style={{ height: `${(m.pdfGrowth / maxMonthlyVal) * 100}%` }} title={`PDFs: ${m.pdfGrowth}`}></div>
                      <div className="mini-bar emails" style={{ height: `${(m.emailGrowth / maxMonthlyVal) * 100}%` }} title={`Emails: ${m.emailGrowth}`}></div>
                    </div>
                    <span className="month-label">{m.month}</span>
                  </div>
                ))}
              </div>
              <div className="chart-legend">
                <span className="legend-item"><span className="legend-dot customers"></span>Customers</span>
                <span className="legend-item"><span className="legend-dot products"></span>Products</span>
                <span className="legend-item"><span className="legend-dot pdfs"></span>PDFs</span>
                <span className="legend-item"><span className="legend-dot emails"></span>Emails</span>
              </div>
            </div>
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
