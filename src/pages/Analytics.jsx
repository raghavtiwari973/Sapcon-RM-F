import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Download, Mail, Star, Package, Layers, Factory, Database, Clock, RefreshCw, Lightbulb, Activity } from 'lucide-react';
import api from '../services/api';
import './Analytics.css';

const Analytics = () => {
  const [data, setData] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [queryTime, setQueryTime] = useState(0);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError('');
      const startTime = performance.now();

      const [summaryRes, chartRes] = await Promise.all([
        api.get('/analytics/summary'),
        api.get('/analytics/charts'),
      ]);

      const endTime = performance.now();
      setQueryTime(Math.round(endTime - startTime));

      setData(summaryRes.data.data);
      setChartData(chartRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading-container"><div className="spinner"></div><p>Querying SQL database analytics...</p></div>;
  }

  if (error) {
    return (
      <div className="error-container">
        <p className="error-text">{error}</p>
        <button className="btn btn-primary" onClick={fetchAnalytics}>Retry Database Query</button>
      </div>
    );
  }

  const acceptanceRate = data?.rates?.acceptanceRate ?? 0;
  const conversionRate = data?.rates?.conversionRate ?? 0;
  const emailOpenRate = data?.rates?.emailOpenRate ?? 0;
  const ctr = data?.rates?.ctr ?? 0;
  const pdfDownloads = data?.downloads?.pdfDownloads ?? 0;

  const rateCards = [
    { label: 'Acceptance Rate', value: `${acceptanceRate}%`, icon: <TrendingUp size={22} />, color: '#10b981', desc: 'Recs approved by clients' },
    { label: 'Conversion Rate', value: `${conversionRate}%`, icon: <Star size={22} />, color: '#3b82f6', desc: 'Accounts with purchases' },
    { label: 'Email Open Rate', value: `${emailOpenRate}%`, icon: <Mail size={22} />, color: '#f59e0b', desc: 'CRM message opens' },
    { label: 'Click-Through (CTR)', value: `${ctr}%`, icon: <Activity size={22} />, color: '#06b6d4', desc: 'Catalog link clicks' },
  ];

  const maxPieVal = Math.max(...(chartData?.pie?.map(p => p.value) || [1]), 1);
  const maxBarVal = Math.max(...(chartData?.bar?.map(b => b.value) || [1]), 1);

  // SVG Line Chart builder for Monthly Conversions
  const renderLineChart = () => {
    if (!chartData?.line || chartData.line.length === 0) return <p className="no-data">No trend data</p>;
    const padding = 35;
    const width = 600;
    const height = 180;

    const values = chartData.line.map(d => d.value);
    const maxVal = Math.max(...values, 10);
    const minVal = 0;
    const range = maxVal - minVal;

    const points = chartData.line.map((d, index) => {
      const x = padding + (index * (width - 2 * padding) / (chartData.line.length - 1));
      const y = height - padding - ((d.value - minVal) * (height - 2 * padding) / range);
      return { x, y, label: d.label, value: d.value };
    });

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id="line-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = padding + ratio * (height - 2 * padding);
          const val = Math.round(maxVal - ratio * range);
          return (
            <g key={idx}>
              <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
              <text x={padding - 8} y={y + 3} fill="var(--text-muted)" fontSize="8" textAnchor="end">{val}</text>
            </g>
          );
        })}

        {/* Area fill */}
        <path d={areaPath} fill="url(#line-area-grad)" />

        {/* Stroke Line */}
        <path d={linePath} fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" />

        {/* Interactive Dots and Labels */}
        {points.map((p, idx) => (
          <g key={idx} className="chart-interactive-group">
            <text x={p.x} y={height - 8} fill="var(--text-muted)" fontSize="8.5" textAnchor="middle">{p.label}</text>
            <circle cx={p.x} cy={p.y} r="3.5" fill="var(--bg-surface)" stroke="var(--primary)" strokeWidth="2.5" />
            <rect x={p.x - 14} y={p.y - 20} width="28" height="13" rx="2" fill="var(--bg-surface-hover)" stroke="var(--border)" strokeWidth="0.5" className="chart-val-box" />
            <text x={p.x} y={p.y - 11} fill="var(--text-primary)" fontSize="8.5" fontWeight="700" textAnchor="middle">{p.value}</text>
          </g>
        ))}
      </svg>
    );
  };

  return (
    <div className="analytics-page animate-fade-in">
      {/* Title & Database Health Bar */}
      <div className="page-header" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'between', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <h1><BarChart3 size={24} /> Analytics</h1>
          {/* <p>Real-time relational queries analyzing plant instrumentation and converted customer portfolios.</p> */}
        </div>

        {/* Live SQL Connection Diagnostics Console */}
        <div className="db-health-bar card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.65rem 1rem', fontSize: '0.8rem', background: 'rgba(0,0,0,0.15)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#10b981' }}>
            <Database size={14} />
            <span style={{ fontWeight: 600 }}>Database</span>
          </div>
          <div style={{ color: 'var(--border)' }}>|</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
            <Clock size={14} />
            <span>Query Latency: <strong>{queryTime}ms</strong></span>
          </div>
          <div style={{ color: 'var(--border)' }}>|</div>
          <button onClick={fetchAnalytics} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', padding: 0 }} title="Re-execute SQL query">
            <RefreshCw size={12} />
            <span>Reload</span>
          </button>
        </div>
      </div>

      {/* KPI Rate Cards */}
      <div className="stat-grid">
        {rateCards.map((card, i) => (
          <div className="stat-card card" key={i} style={{ '--accent': card.color }}>
            <div className="stat-icon" style={{ background: `${card.color}20`, color: card.color }}>{card.icon}</div>
            <div className="stat-info">
              <span className="stat-value">{card.value}</span>
              <span className="stat-label">{card.label}</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>{card.desc}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Charts & Leaderboards Grid */}
      <div className="analytics-grid">

        {/* Chart 1: Monthly Trend Line Chart */}
        <div className="chart-card card">
          <h3><TrendingUp size={18} /> Monthly Conversions Trend</h3>
          <div style={{ height: '180px', width: '100%', marginTop: '0.5rem' }}>
            {renderLineChart()}
          </div>
        </div>

        {/* Chart 2: Recommendation Status Bar Chart */}
        <div className="chart-card card">
          <h3><BarChart3 size={18} /> Recommendation Acceptance Status</h3>
          <div className="bar-chart-visual">
            {chartData?.bar?.map((item, i) => {
              const colors = { Pending: '#f59e0b', Accepted: '#10b981', Rejected: '#ef4444' };
              const color = colors[item.label] || '#3b82f6';
              return (
                <div className="vbar-item" key={i}>
                  <div className="vbar-track">
                    <div className="vbar-fill" style={{ height: `${(item.value / maxBarVal) * 100}%`, background: color }}></div>
                  </div>
                  <span className="vbar-label">{item.label}</span>
                  <span className="vbar-value" style={{ color }}>{item.value} runs</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 3: Category Product Coverage */}
        <div className="chart-card card">
          <h3><Layers size={18} /> Catalog Category Distribution</h3>
          <div className="pie-visual">
            {chartData?.pie?.length === 0 && <p className="no-data">No category data</p>}
            {chartData?.pie?.map((item, i) => {
              const colors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899'];
              const color = colors[i % colors.length];
              return (
                <div className="pie-item" key={i}>
                  <div className="pie-dot" style={{ background: color }}></div>
                  <span className="pie-label">{item.label}</span>
                  <div className="pie-bar-track">
                    <div className="pie-bar-fill" style={{ width: `${(item.value / maxPieVal) * 100}%`, background: color }}></div>
                  </div>
                  <span className="pie-value">{item.value} items</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 4: Corporate Business Insights & Document Stats */}
        <div className="chart-card card">
          <h3><Lightbulb size={18} /> Business Performance Insights</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', height: '100%', justifyContent: 'center' }}>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.15)', padding: '0.85rem', borderRadius: 'var(--radius-md)' }}>
              <TrendingUp size={16} style={{ color: '#10b981', marginTop: '2px', flexShrink: 0 }} />
              <div style={{ fontSize: '0.8rem', lineHeight: '1.4' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Acceptance Target</strong>
                <p style={{ color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                  {acceptanceRate > 75
                    ? `Recommendations show an excellent approval rate of ${acceptanceRate}%, indicating that custom catalog recommendations are highly aligned with client specifications.`
                    : acceptanceRate > 40
                      ? `Recommendations show a moderate approval rate of ${acceptanceRate}%. Adding more detailed application notes can help drive higher client consensus.`
                      : `Recommendations show a low approval rate of ${acceptanceRate}%. Compatibility matching criteria may require refinement.`
                  }
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '0.85rem', borderRadius: 'var(--radius-md)' }}>
              <Download size={16} style={{ color: 'var(--primary)', marginTop: '2px', flexShrink: 0 }} />
              <div style={{ fontSize: '0.8rem', lineHeight: '1.4' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Document Downloads</strong>
                <p style={{ color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                  {pdfDownloads > 0
                    ? `A total of ${pdfDownloads} PDF catalogs have been downloaded. Product specs sheets remain the top shared marketing collateral.`
                    : `No spec sheets or custom catalogs have been downloaded yet. Generate catalogs in the Recommendations tab to monitor download interactions.`
                  }
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', background: 'rgba(245, 158, 11, 0.05)', border: '1px solid rgba(245, 158, 11, 0.15)', padding: '0.85rem', borderRadius: 'var(--radius-md)' }}>
              <Mail size={16} style={{ color: '#f59e0b', marginTop: '2px', flexShrink: 0 }} />
              <div style={{ fontSize: '0.8rem', lineHeight: '1.4' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Email Campaign Deliverability</strong>
                <p style={{ color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                  {emailOpenRate > 0
                    ? `CRM campaigns achieve an open rate of ${emailOpenRate}%, with an average Click-Through Rate (CTR) of ${ctr}%.`
                    : `No campaigns have been opened yet. Customizing subject lines with client company names can help boost engagement.`
                  }
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Leaderboard 1: Top Recommended Products */}
        <div className="chart-card card">
          <h3><Package size={18} /> Top Recommended Products</h3>
          {data?.topProducts?.length === 0 ? <p className="no-data">No data yet</p> : (
            <div className="top-list">
              {data?.topProducts?.map((p, i) => (
                <div className="top-item" key={i}>
                  <span className="top-rank">#{i + 1}</span>
                  <div className="top-info">
                    <span className="top-name">{p.productName}</span>
                    <span className="top-sub">SKU: {p.sku}</span>
                  </div>
                  <span className="top-count">{p.count} recs</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Leaderboard 2: Top Industries */}
        <div className="chart-card card">
          <h3><Factory size={18} /> Top Target Industry Sectors</h3>
          {data?.topIndustries?.length === 0 ? <p className="no-data">No data yet</p> : (
            <div className="top-list">
              {data?.topIndustries?.map((ind, i) => (
                <div className="top-item" key={i}>
                  <span className="top-rank">#{i + 1}</span>
                  <div className="top-info">
                    <span className="top-name">{ind.industry}</span>
                  </div>
                  <span className="top-count">{ind.count} recs</span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Analytics;
