import { Bell } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import './NotificationCenter.css';

const NotificationBell = () => {
  const { unreadCount, isPanelOpen, setIsPanelOpen } = useNotifications() || {};

  return (
    <button
      className={`notification-bell-btn ${isPanelOpen ? 'active' : ''}`}
      onClick={() => setIsPanelOpen?.(!isPanelOpen)}
      title="Notification Center"
      aria-label="Open notifications"
    >
      <Bell size={20} />
      {unreadCount > 0 && (
        <span className="unread-badge animate-pulse">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );
};

export default NotificationBell;
