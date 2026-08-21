import { useNavigate } from 'react-router-dom';
import {
  X, CheckCircle, AlertTriangle, AlertCircle, Info, RefreshCw, Trash2, Check,
  Search, Sliders, ExternalLink, Mail, FileText, Sparkles, User, Package, Settings, Database
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import './NotificationCenter.css';

const NotificationPanel = () => {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    loading,
    isPanelOpen,
    setIsPanelOpen,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
    retryFailedEmail,
  } = useNotifications() || {};

  if (!isPanelOpen) return null;

  const categories = [
    { id: 'All', label: 'All' },
    { id: 'Unread', label: `Unread (${unreadCount})` },
    { id: 'Email', label: 'Emails' },
    { id: 'PDF', label: 'PDFs' },
    { id: 'Recommendation', label: 'Recommendations' },
    { id: 'Customer', label: 'Customers' },
    { id: 'Product', label: 'Products' },
    { id: 'System', label: 'System' },
    { id: 'Error', label: 'Errors' },
  ];

  const getTypeIcon = (type) => {
    switch (type?.toLowerCase()) {
      case 'success':
        return <CheckCircle size={18} className="icon-success" />;
      case 'warning':
        return <AlertTriangle size={18} className="icon-warning" />;
      case 'error':
        return <AlertCircle size={18} className="icon-danger" />;
      default:
        return <Info size={18} className="icon-info" />;
    }
  };

  const getCategoryBadge = (category) => {
    switch (category?.toLowerCase()) {
      case 'email':
        return <span className="cat-badge cat-email"><Mail size={10} /> EMAIL</span>;
      case 'pdf':
        return <span className="cat-badge cat-pdf"><FileText size={10} /> PDF</span>;
      case 'recommendation':
        return <span className="cat-badge cat-rec"><Sparkles size={10} /> RECOMMENDATION</span>;
      case 'customer':
        return <span className="cat-badge cat-customer"><User size={10} /> CUSTOMER</span>;
      case 'product':
        return <span className="cat-badge cat-product"><Package size={10} /> PRODUCT</span>;
      default:
        return <span className="cat-badge cat-system"><Database size={10} /> SYSTEM</span>;
    }
  };

  const formatTimeAgo = (dateStr) => {
    if (!dateStr) return 'Just now';
    const date = new Date(dateStr);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const filteredNotifications = notifications.filter(n => {
    if (categoryFilter === 'Unread') return !n.isRead;
    if (categoryFilter === 'Error') return n.type?.toLowerCase() === 'error';
    if (categoryFilter !== 'All' && n.category?.toLowerCase() !== categoryFilter.toLowerCase()) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return n.title?.toLowerCase().includes(q) || n.message?.toLowerCase().includes(q);
    }
    return true;
  });

  const handleActionNavigate = (notif) => {
    setIsPanelOpen(false);
    deleteNotification(notif.id);
    if (notif.actionUrl) {
      navigate(notif.actionUrl);
    } else {
      switch (notif.category?.toLowerCase()) {
        case 'email': navigate('/email'); break;
        case 'pdf': navigate('/pdf-generator'); break;
        case 'recommendation': navigate('/recommendations'); break;
        case 'customer': navigate('/customers'); break;
        case 'product': navigate('/products'); break;
        default: navigate('/settings'); break;
      }
    }
  };

  return (
    <div className="notification-panel-overlay" onClick={() => setIsPanelOpen(false)}>
      <div className="notification-panel card animate-slide-left" onClick={(e) => e.stopPropagation()}>
        {/* Panel Header */}
        <div className="panel-header">
          <div className="panel-header-title">
            <h2>Notifications</h2>
            {unreadCount > 0 && <span className="header-unread-count">{unreadCount} unread</span>}
          </div>

          <div className="panel-header-actions">
            <button
              className="btn-icon-sm"
              title="Refresh Notifications"
              onClick={fetchNotifications}
            >
              <RefreshCw size={15} />
            </button>
            <button
              className="btn-icon-sm"
              title="Configure Notification Preferences"
              onClick={() => { setIsPanelOpen(false); navigate('/settings', { state: { activeTab: 'notifications' } }); }}
            >
              <Settings size={15} />
            </button>
            <button
              className="btn-icon-sm close-panel-btn"
              onClick={() => setIsPanelOpen(false)}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="panel-search-bar">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            placeholder="Search notifications by keyword, customer, product..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className="clear-search-btn" onClick={() => setSearchQuery('')}>
              <X size={12} />
            </button>
          )}
        </div>

        {/* Filter Category Tabs */}
        <div className="panel-tabs-scroll">
          {categories.map((cat) => (
            <button
              key={cat.id}
              className={`panel-tab-btn ${categoryFilter === cat.id ? 'active' : ''}`}
              onClick={() => setCategoryFilter(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Action Toolbar */}
        <div className="panel-toolbar">
          <button className="toolbar-link" onClick={markAllAsRead}>
            <Check size={14} /> Mark all as read
          </button>
          <button className="toolbar-link danger" onClick={clearAllNotifications}>
            <Trash2 size={14} /> Clear all
          </button>
        </div>

        {/* Notification List */}
        <div className="panel-list-content">
          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading real-time notifications...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="empty-notifications">
              <CheckCircle size={40} className="empty-icon" />
              <h3>All Caught Up!</h3>
              <p>No notifications matching your current search or filter criteria.</p>
            </div>
          ) : (
            filteredNotifications.map((notif) => (
              <div
                key={notif.id}
                className={`notification-item ${!notif.isRead ? 'unread' : ''} type-${notif.type?.toLowerCase() || 'info'}`}
                onClick={() => handleActionNavigate(notif)}
              >
                <div className="item-left-icon">
                  {getTypeIcon(notif.type)}
                </div>

                <div className="item-body">
                  <div className="item-title-row">
                    <span className="item-title">{notif.title}</span>
                    {getCategoryBadge(notif.category)}
                  </div>

                  <p className="item-message">{notif.message}</p>

                  <div className="item-footer">
                    <span className="item-time">{formatTimeAgo(notif.createdAt)}</span>

                    <div className="item-actions" onClick={(e) => e.stopPropagation()}>
                      {notif.category?.toLowerCase() === 'email' && notif.type?.toLowerCase() === 'error' && (
                        <button
                          className="item-btn btn-retry"
                          title="Retry Email Sending"
                          onClick={() => retryFailedEmail(notif.relatedEntityId || notif.id)}
                        >
                          <RefreshCw size={12} /> Retry
                        </button>
                      )}

                      <button
                        className="item-btn"
                        title={notif.isRead ? 'Mark as Unread' : 'Mark as Read'}
                        onClick={() => markAsRead(notif.id, !notif.isRead)}
                      >
                        <Check size={12} /> {notif.isRead ? 'Unread' : 'Read'}
                      </button>

                      <button
                        className="item-btn btn-delete"
                        title="Delete Notification"
                        onClick={() => deleteNotification(notif.id)}
                      >
                        <Trash2 size={12} />
                      </button>

                      <button
                        className="item-btn btn-open"
                        title="View Record Details"
                        onClick={() => handleActionNavigate(notif)}
                      >
                        <ExternalLink size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationPanel;
