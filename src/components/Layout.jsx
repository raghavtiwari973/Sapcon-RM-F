import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, Users, FileText, BarChart3, LogOut, Settings, Mail, ShieldAlert, PanelLeftClose, PanelLeftOpen, Sun, Moon, MessageSquare, Briefcase } from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '../services/api';
import NotificationBell from './NotificationBell';
import NotificationPanel from './NotificationPanel';
import NotificationToast from './NotificationToast';
import './Layout.css';

const hasPermission = (user, permissionKey) => {
  if (!user || !user.role) return false;

  let perms = [];
  try {
    if (typeof user.role.permissions === 'string') {
      perms = JSON.parse(user.role.permissions || '[]');
    } else if (Array.isArray(user.role.permissions)) {
      perms = user.role.permissions;
    }
  } catch (e) {
    perms = [];
  }

  return perms.includes('all') || perms.includes(permissionKey);
};

const Layout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [user, setUser] = useState(null);

  // Theme Mode
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });

  useEffect(() => {
    document.body.className = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    const fetchLatestProfile = async () => {
      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) setUser(JSON.parse(storedUser));
        
        // Fetch latest profile to sync roles & permissions
        const res = await api.get('/auth/profile');
        const latestUser = res?.data?.data?.user || res?.data?.user;
        if (latestUser) {
          setUser(latestUser);
          localStorage.setItem('user', JSON.stringify(latestUser));
        }
      } catch (err) {
        console.error("Failed to fetch latest profile", err);
      }
    };
    fetchLatestProfile();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
    { name: 'Products', path: '/products', icon: <Package size={20} />, permission: 'manage_inventory' },
    { name: 'Customers', path: '/customers', icon: <Users size={20} />, permission: 'manage_customers' },
    { name: 'Leads', path: '/quotes', icon: <Briefcase size={20} />, permission: 'manage_customers' },
    { name: 'Recommendations', path: '/recommendations', icon: <FileText size={20} />, permission: 'generate_recommendations' },
    { name: 'PDF Catalog', path: '/pdf-generator', icon: <FileText size={20} />, permission: 'generate_recommendations' },
    { name: 'Email', path: '/email-marketing', icon: <Mail size={20} />, permission: 'manage_email_campaigns' },
    { name: 'Analytics', path: '/analytics', icon: <BarChart3 size={20} />, permission: 'view_reports' },
    { name: 'Settings', path: '/settings', icon: <Settings size={20} /> },
  ];

  // Filter sidebar tabs based on user permissions
  const filteredNavItems = navItems.filter(item => {
    if (!item.permission) return true;
    return hasPermission(user, item.permission);
  });

  const getInitial = () => {
    if (user?.profileImage) {
      const baseUrl = import.meta.env.VITE_API_URL || '';
      const imgUrl = user.profileImage.startsWith('http') 
        ? user.profileImage 
        : `${baseUrl.replace('/api/v1', '')}/${user.profileImage}`;
      return <img src={imgUrl} alt="Profile" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />;
    }
    if (user?.name) return user.name.charAt(0).toUpperCase();
    return 'U';
  };



  // Route guarding check for URL direct hits
  const isAuthorizedPath = () => {
    const path = location.pathname;
    if (path === '/' || path === '/settings') return true;
    if (path === '/products') return hasPermission(user, 'manage_inventory');
    if (path === '/customers') return hasPermission(user, 'manage_customers');
    if (path === '/recommendations') return hasPermission(user, 'generate_recommendations');
    if (path === '/pdf-generator') return hasPermission(user, 'generate_recommendations');
    if (path === '/analytics') return hasPermission(user, 'view_reports');
    if (path === '/chat') return true;
    if (path.startsWith('/email-marketing') || path.startsWith('/create-new-campaign') || path.startsWith('/email-builder')) return hasPermission(user, 'manage_email_campaigns');
    return true;
  };

  const isAuthorized = isAuthorizedPath();

  return (
    <div className="layout-container">
      {/* Topbar */}
      <header className="topbar">
        <div className="topbar-brand logo-container">
          <img src="/sapcon_logo.png" alt="Sapcon Logo" style={{ width: '64px', height: '48px', objectFit: 'contain', borderRadius: 'var(--radius-md)' }} />
          <span className="logo-text">SAPCON INSTRUMENTS</span>
        </div>
        <div className="topbar-actions">
          <NotificationBell />

          <button
            className="theme-toggle-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          <div className="topbar-user">
            <div className="avatar">
              {getInitial()}
            </div>
            <div className="user-info">
              <span className="user-name">{user?.name || 'User'}</span>
              <span className="user-role">{user?.role?.name || ''}</span>
            </div>
          </div>
        </div>
      </header>

      <div className="main-layout">
        {/* Sidebar */}
        <aside className={`sidebar animate-fade-in ${isSidebarOpen ? 'open' : 'closed'}`}>
          <div className="sidebar-toggle-header">
            <button className="nav-item toggle-btn-top" onClick={() => setIsSidebarOpen(!isSidebarOpen)} title={isSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}>
              {isSidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
            </button>
          </div>

          <nav className="sidebar-nav">
            {filteredNavItems.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              >
                {item.icon}
                {isSidebarOpen && <span className="nav-text">{item.name}</span>}
              </Link>
            ))}
          </nav>

          <div className="sidebar-footer">
            <button className="nav-item logout-btn" onClick={handleLogout}>
              <LogOut size={20} />
              {isSidebarOpen && <span className="nav-text">Logout</span>}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="main-content">
          <div className="content-area">
            {isAuthorized ? (
              <Outlet />
            ) : (
              <div className="access-denied-container animate-fade-in">
                <div className="access-denied-card card">
                  <ShieldAlert size={48} className="denied-icon" />
                  <h2>Access Denied</h2>
                  <p>You do not have the required permissions to access this feature.</p>
                  <p className="denied-hint">Please contact your Admin to request policy updates.</p>
                  <button className="btn btn-primary" onClick={() => navigate('/')}>
                    Go to Dashboard
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Global Notification Center Overlays */}
      <NotificationPanel />
      <NotificationToast />
    </div>
  );
};

export default Layout;
