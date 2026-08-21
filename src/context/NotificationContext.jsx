import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [activeToast, setActiveToast] = useState(null);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchNotifications = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) return; // Do not fetch notifications if not logged in

    try {
      setLoading(true);
      const params = {};
      if (categoryFilter !== 'All') params.category = categoryFilter;
      if (typeFilter !== 'All') params.type = typeFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await api.get('/notifications', { params });
      const data = res.data.data;
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      /* ignore background fetch error */
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, typeFilter, searchQuery]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Connect Server-Sent Events (SSE) for Real-Time Notification Stream
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    let eventSource;
    try {
      const baseUrl = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api/v1` : 'http://localhost:5000/api/v1';
      eventSource = new EventSource(`${baseUrl}/notifications/stream`);

      eventSource.onmessage = (event) => {
        try {
          const newNotif = JSON.parse(event.data);
          if (newNotif && newNotif.id) {
            const currentUser = JSON.parse(localStorage.getItem('user'));
            if (newNotif.userId === null || (currentUser && newNotif.userId === currentUser.id)) {
              setNotifications(prev => [newNotif, ...prev.filter(n => n.id !== newNotif.id)]);
              if (!newNotif.isRead) {
                setUnreadCount(prev => prev + 1);
              }
              
              const currentPath = window.location.pathname;
              const isChatMessage = newNotif.title === 'New Customer Message';
              const isViewingChat = isChatMessage && (currentPath === newNotif.actionUrl || currentPath === `/quotes/${newNotif.relatedEntityId}`);
              
              if (!isViewingChat) {
                toast(newNotif.title + '\n' + newNotif.message, { icon: '🔔' });
                setActiveToast(newNotif);
              }
            }
          }
        } catch {
          /* ignore SSE parse error */
        }
      };
    } catch {
      /* ignore SSE connection error */
    }

    return () => {
      if (eventSource) eventSource.close();
    };
  }, []);

  const markAsRead = async (id, isRead = true) => {
    try {
      const res = await api.put(`/notifications/${id}/read`, { isRead });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead, readAt: isRead ? new Date() : null } : n));
      setUnreadCount(res.data.data.unreadCount ?? unreadCount);
    } catch {
      /* ignore */
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      /* ignore */
    }
  };

  const deleteNotification = async (id) => {
    try {
      const res = await api.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n.id !== id));
      setUnreadCount(res.data.data.unreadCount ?? unreadCount);
    } catch {
      /* ignore */
    }
  };

  const clearAllNotifications = async () => {
    try {
      await api.delete('/notifications/clear-all');
      setNotifications([]);
      setUnreadCount(0);
    } catch {
      /* ignore */
    }
  };

  const retryFailedEmail = async (emailLogId) => {
    try {
      await api.post(`/emails/retry/${emailLogId}`);
      fetchNotifications();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to trigger email retry.');
    }
  };

  const dismissToast = () => setActiveToast(null);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        isPanelOpen,
        setIsPanelOpen,
        activeToast,
        dismissToast,
        categoryFilter,
        setCategoryFilter,
        typeFilter,
        setTypeFilter,
        searchQuery,
        setSearchQuery,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAllNotifications,
        retryFailedEmail,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
