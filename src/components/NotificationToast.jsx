import { useEffect } from 'react';
import { CheckCircle, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import './NotificationCenter.css';

const NotificationToast = () => {
  const { activeToast, dismissToast } = useNotifications() || {};

  useEffect(() => {
    if (activeToast) {
      const timer = setTimeout(() => {
        dismissToast?.();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [activeToast, dismissToast]);

  if (!activeToast) return null;

  const getTypeIcon = (type) => {
    switch (type?.toLowerCase()) {
      case 'success':
        return <CheckCircle size={20} className="toast-icon-success" />;
      case 'warning':
        return <AlertTriangle size={20} className="toast-icon-warning" />;
      case 'error':
        return <AlertCircle size={20} className="toast-icon-danger" />;
      default:
        return <Info size={20} className="toast-icon-info" />;
    }
  };

  return (
    <div className={`notification-toast card toast-type-${activeToast.type?.toLowerCase() || 'info'} animate-slide-up`}>
      <div className="toast-left">
        {getTypeIcon(activeToast.type)}
      </div>

      <div className="toast-body">
        <h4 className="toast-title">{activeToast.title}</h4>
        <p className="toast-msg">{activeToast.message}</p>
      </div>

      <button className="toast-close-btn" onClick={dismissToast} title="Dismiss notification">
        <X size={14} />
      </button>
    </div>
  );
};

export default NotificationToast;
