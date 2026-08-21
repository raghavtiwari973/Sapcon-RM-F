import { useState, useEffect, useRef } from 'react';
import {
  Settings as SettingsIcon, User, Mail, Lock, Bell, Palette,
  Shield, Eye, EyeOff, Save, CheckCircle, AlertCircle,
  Edit3, Phone, AtSign, Calendar, Award, Globe, Building,
  Sliders, Key, ToggleLeft, ToggleRight, Loader, Plus, Trash2, Check, X, ShieldAlert, FileText, ListFilter, Sparkles, Package, Camera
} from 'lucide-react';
import api from '../services/api';
import ImageCropperModal from '../components/ImageCropperModal';
import './Settings.css';

const DEFAULT_TABS = [
  { id: 'profile', label: 'Profile', icon: <User size={16} /> },
  { id: 'smtp', label: 'Email / SMTP', icon: <Mail size={16} /> },
  { id: 'branding', label: 'Branding', icon: <Palette size={16} /> },
  { id: 'notifications', label: 'Notifications', icon: <Bell size={16} /> },
];

const IAM_POLICY_GROUPS = [
  {
    groupName: "System Administration",
    policies: [
      { key: 'manage_users', name: 'Manage Users', desc: 'Control employee accounts, including onboarding, editing details, and disabling access.' },
      { key: 'manage_roles', name: 'Manage IAM Roles', desc: 'Create custom roles and define exactly which features they can access.' },
      { key: 'manage_settings', name: 'System Settings', desc: 'Modify company branding, SMTP email configurations, and global application preferences.' },
    ]
  },
  {
    groupName: "Sales & Catalog",
    policies: [
      { key: 'manage_inventory', name: 'Manage Inventory', desc: 'Add, update, or remove products, categories, and compatibility rules in the system.' },
      { key: 'manage_customers', name: 'Manage Customers', desc: 'Create and edit customer profiles, and manage the CRM database.' },
      { key: 'generate_recommendations', name: 'Product Recommendations', desc: 'Generate PDF catalogs, view leads, and run compatibility matrices for clients.' },
    ]
  },
  {
    groupName: "Email Marketing",
    policies: [
      { key: 'manage_email_campaigns', name: 'Edit & Send Emails', desc: 'Access the Email Builder to modify existing templates and send live email campaigns.' },
      { key: 'create_email_campaigns', name: 'Create Templates', desc: 'Start brand new email campaigns from scratch or generate templates using the AI Assistant.' },
      { key: 'delete_email_campaigns', name: 'Delete Templates', desc: 'Permanently remove email templates from the system.' }
    ]
  },
  {
    groupName: "Analytics",
    policies: [
      { key: 'view_reports', name: 'View Reports', desc: 'Access dashboard metrics, download activity logs, and view recommendation history.' },
    ]
  }
];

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

const Settings = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const [user, setUser] = useState(null);
  const fileInputRef = useRef(null);

  // Profile state
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [profileEditing, setProfileEditing] = useState(false);

  // Avatar upload and crop state
  const [cropperModalOpen, setCropperModalOpen] = useState(false);
  const [imageToCrop, setImageToCrop] = useState(null);

  const onSelectFile = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImageToCrop(reader.result);
        setCropperModalOpen(true);
      });
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleAvatarCropComplete = async (croppedBlob) => {
    setCropperModalOpen(false);
    setImageToCrop(null);
    if (!croppedBlob) return;

    const file = new File([croppedBlob], `avatar-${Date.now()}.jpg`, { type: 'image/jpeg' });
    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const res = await api.post('/users/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const updatedUser = res.data.data.user;
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setProfileMsg({ type: 'success', text: 'Profile picture updated successfully!' });
      setTimeout(() => window.location.reload(), 1500); // Reload to sync navbar
    } catch (err) {
      console.error('Failed to update avatar:', err);
      setProfileMsg({ type: 'error', text: 'Failed to update profile picture.' });
    }
  };

  // Change password state
  const [pwForm, setPwForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);

  // SMTP state
  const [smtpForm, setSmtpForm] = useState({
    SMTP_HOST: '', SMTP_PORT: '2525', SMTP_USER: '', SMTP_PASS: '', SMTP_FROM_EMAIL: '', SMTP_FROM_NAME: ''
  });
  const [smtpSaving, setSmtpSaving] = useState(false);
  const [smtpMsg, setSmtpMsg] = useState({ type: '', text: '' });
  const [showSmtpPass, setShowSmtpPass] = useState(false);

  // Branding state
  const [brandForm, setBrandForm] = useState({
    COMPANY_NAME: '', BRAND_PRIMARY_COLOR: '#0f172a', BRAND_SECONDARY_COLOR: '#3b82f6',
    COMPANY_EMAIL: '', COMPANY_PHONE: '', COMPANY_WEBSITE: ''
  });
  const [brandSaving, setBrandSaving] = useState(false);
  const [brandMsg, setBrandMsg] = useState({ type: '', text: '' });

  // Notification settings
  const [notifSettings, setNotifSettings] = useState({
    EMAIL_NOTIFICATIONS: 'true',
    AUTO_EMAIL_ON_RECOMMENDATION: 'true',
    DAILY_DIGEST: 'false',
    ALERT_ON_FAILURE: 'true',
  });
  const [notifSaving, setNotifSaving] = useState(false);
  const [notifMsg, setNotifMsg] = useState({ type: '', text: '' });

  // ===== IAM State =====
  const [employees, setEmployees] = useState([]);
  const [roles, setRoles] = useState([]);
  const [iamSubTab, setIamSubTab] = useState('employees'); // 'employees' | 'roles'
  const [iamLoading, setIamLoading] = useState(false);
  const [iamMsg, setIamMsg] = useState({ type: '', text: '' });

  // User modals
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [createUserForm, setCreateUserForm] = useState({ name: '', email: '', phone: '', password: '', roleId: '' });
  const [createUserSaving, setCreateUserSaving] = useState(false);
  const [createUserError, setCreateUserError] = useState('');

  // Edit User modals
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editUserForm, setEditUserForm] = useState({ id: '', name: '', email: '', phone: '', roleId: '', status: 'Active' });
  const [editUserSaving, setEditUserSaving] = useState(false);
  const [editUserError, setEditUserError] = useState('');

  // Role modals
  const [showCreateRoleModal, setShowCreateRoleModal] = useState(false);
  const [createRoleForm, setCreateRoleForm] = useState({ name: '', description: '', permissions: [] });
  const [createRoleSaving, setCreateRoleSaving] = useState(false);
  const [createRoleError, setCreateRoleError] = useState('');

  // Policy editor
  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [selectedRolePerms, setSelectedRolePerms] = useState([]);
  const [roleSaving, setRoleSaving] = useState(false);

  // Load profile on mount
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await api.get('/auth/profile');
        const u = res.data.data.user;
        setUser(u);
        setProfileForm({ name: u.name || '', phone: u.phone || '' });
      } catch {
        try {
          const stored = JSON.parse(localStorage.getItem('user') || '{}');
          setUser(stored);
          setProfileForm({ name: stored.name || '', phone: stored.phone || '' });
        } catch { /* ignore */ }
      }
    };
    loadProfile();
  }, []);

  // Load settings when SMTP/Branding/Notifications tab is opened
  useEffect(() => {
    if (activeTab === 'smtp' || activeTab === 'branding' || activeTab === 'notifications') {
      loadSettings();
    } else if (activeTab === 'iam') {
      loadIamData();
    }
  }, [activeTab]);

  // Tab guard redirect for permission-based settings tabs
  useEffect(() => {
    if (user) {
      const allowedTabs = ['profile'];
      if (hasPermission(user, 'manage_settings')) {
        allowedTabs.push('smtp', 'branding', 'notifications');
      }
      if (user.role && (hasPermission(user, 'manage_roles') || hasPermission(user, 'manage_users'))) {
        allowedTabs.push('iam');
      }
      if (!allowedTabs.includes(activeTab)) {
        setActiveTab('profile');
      }
    }
  }, [activeTab, user]);

  // Synchronize IAM sub-tab based on permissions when entering IAM tab
  useEffect(() => {
    if (activeTab === 'iam' && user) {
      const canUsers = hasPermission(user, 'manage_users');
      const canRoles = hasPermission(user, 'manage_roles');
      if (canUsers && !canRoles) {
        setIamSubTab('employees');
      } else if (!canUsers && canRoles) {
        setIamSubTab('roles');
      }
    }
  }, [activeTab, user]);

  const loadSettings = async () => {
    try {
      const res = await api.get('/settings');
      const s = res.data.data.settings;
      if (s) {
        setSmtpForm(prev => ({
          ...prev,
          SMTP_HOST: s.SMTP_HOST?.value || '',
          SMTP_PORT: s.SMTP_PORT?.value || '2525',
          SMTP_USER: s.SMTP_USER?.value || '',
          SMTP_PASS: s.SMTP_PASS?.value || '',
          SMTP_FROM_EMAIL: s.SMTP_FROM_EMAIL?.value || '',
          SMTP_FROM_NAME: s.SMTP_FROM_NAME?.value || '',
        }));
        setBrandForm(prev => ({
          ...prev,
          COMPANY_NAME: s.COMPANY_NAME?.value || '',
          BRAND_PRIMARY_COLOR: s.BRAND_PRIMARY_COLOR?.value || '#0f172a',
          BRAND_SECONDARY_COLOR: s.BRAND_SECONDARY_COLOR?.value || '#3b82f6',
          COMPANY_EMAIL: s.COMPANY_EMAIL?.value || '',
          COMPANY_PHONE: s.COMPANY_PHONE?.value || '',
          COMPANY_WEBSITE: s.COMPANY_WEBSITE?.value || '',
        }));
        setNotifSettings(prev => ({
          ...prev,
          EMAIL_NOTIFICATIONS: s.EMAIL_NOTIFICATIONS?.value || 'true',
          AUTO_EMAIL_ON_RECOMMENDATION: s.AUTO_EMAIL_ON_RECOMMENDATION?.value || 'true',
          DAILY_DIGEST: s.DAILY_DIGEST?.value || 'false',
          ALERT_ON_FAILURE: s.ALERT_ON_FAILURE?.value || 'true',
        }));
      }
    } catch { /* use defaults */ }
  };

  const loadIamData = async () => {
    try {
      setIamLoading(true);
      setIamMsg({ type: '', text: '' });

      const promises = [];
      const canUsers = hasPermission(user, 'manage_users');
      const canRoles = hasPermission(user, 'manage_roles') || hasPermission(user, 'manage_users');

      if (canUsers) {
        promises.push(api.get('/users').then(res => ({ type: 'users', data: res.data.data.users || [] })));
      } else {
        promises.push(Promise.resolve({ type: 'users', data: [] }));
      }

      if (canRoles) {
        promises.push(api.get('/users/roles').then(res => ({ type: 'roles', data: res.data.data.roles || [] })));
      } else {
        promises.push(Promise.resolve({ type: 'roles', data: [] }));
      }

      const results = await Promise.all(promises);
      results.forEach(res => {
        if (res.type === 'users') {
          setEmployees(res.data);
        } else if (res.type === 'roles') {
          setRoles(res.data);
        }
      });
    } catch (err) {
      setIamMsg({ type: 'error', text: err.response?.data?.message || 'Failed to fetch access management data' });
    } finally {
      setIamLoading(false);
    }
  };

  const saveProfileForm = async () => {
    try {
      setProfileSaving(true);
      setProfileMsg({ type: '', text: '' });
      const res = await api.put('/auth/profile', profileForm);
      const updated = res.data.data.user;
      setUser(updated);
      localStorage.setItem('user', JSON.stringify(updated));
      setProfileMsg({ type: 'success', text: 'Profile updated successfully!' });
      setProfileEditing(false);
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.response?.data?.message || 'Failed to update profile' });
    } finally {
      setProfileSaving(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMsg({ type: 'error', text: 'New passwords do not match' });
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwMsg({ type: 'error', text: 'New password must be at least 6 characters' });
      return;
    }
    try {
      setPwSaving(true);
      setPwMsg({ type: '', text: '' });
      await api.put('/auth/change-password', { oldPassword: pwForm.oldPassword, newPassword: pwForm.newPassword });
      setPwMsg({ type: 'success', text: 'Password changed successfully!' });
      setPwForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwMsg({ type: 'error', text: err.response?.data?.message || 'Failed to change password' });
    } finally {
      setPwSaving(false);
    }
  };

  const saveSettings = async (fields, category, setSaving, setMsg) => {
    try {
      setSaving(true);
      setMsg({ type: '', text: '' });
      const settingsArray = Object.entries(fields).map(([key, value]) => ({ key, value, category }));
      await api.put('/settings', { settings: settingsArray });
      setMsg({ type: 'success', text: 'Settings saved successfully!' });
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  const toggleNotif = (key) => {
    setNotifSettings(prev => ({
      ...prev,
      [key]: prev[key] === 'true' ? 'false' : 'true',
    }));
  };

  // ===== IAM Employee Handlers =====
  const openCreateUserModal = () => {
    setCreateUserForm({ name: '', email: '', phone: '', password: '', roleId: roles[0]?.id || '' });
    setCreateUserError('');
    setShowCreateUserModal(true);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      setCreateUserSaving(true);
      setCreateUserError('');
      await api.post('/users', {
        ...createUserForm,
        roleId: parseInt(createUserForm.roleId)
      });
      setShowCreateUserModal(false);
      loadIamData();
    } catch (err) {
      setCreateUserError(err.response?.data?.message || 'Failed to create employee profile');
    } finally {
      setCreateUserSaving(false);
    }
  };

  const toggleEmployeeStatus = async (emp) => {
    if (emp.role?.name === 'Admin') return;
    try {
      const nextStatus = emp.status === 'Active' ? 'Inactive' : 'Active';
      await api.put(`/users/${emp.id}`, { status: nextStatus });
      loadIamData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to change employee status');
    }
  };

  const openEditUserModal = (emp) => {
    setEditUserForm({
      id: emp.id,
      name: emp.name || '',
      email: emp.email || '',
      phone: emp.phone || '',
      roleId: emp.roleId || emp.role?.id || '',
      status: emp.status || 'Active'
    });
    setEditUserError('');
    setShowEditUserModal(true);
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    try {
      setEditUserSaving(true);
      setEditUserError('');
      await api.put(`/users/${editUserForm.id}`, {
        name: editUserForm.name,
        phone: editUserForm.phone,
        roleId: parseInt(editUserForm.roleId),
        status: editUserForm.status
      });
      setShowEditUserModal(false);
      loadIamData();
    } catch (err) {
      setEditUserError(err.response?.data?.message || 'Failed to update employee profile');
    } finally {
      setEditUserSaving(false);
    }
  };

  const deleteEmployee = async (id) => {
    if (!window.confirm('Are you sure you want to deactivate and remove this employee account?')) return;
    try {
      await api.delete(`/users/${id}`);
      loadIamData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove employee');
    }
  };

  // ===== IAM Role Policy Handlers =====
  const openCreateRoleModal = () => {
    setCreateRoleForm({ name: '', description: '', permissions: [] });
    setCreateRoleError('');
    setShowCreateRoleModal(true);
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    try {
      setCreateRoleSaving(true);
      setCreateRoleError('');
      await api.post('/users/roles', createRoleForm);
      setShowCreateRoleModal(false);
      loadIamData();
    } catch (err) {
      setCreateRoleError(err.response?.data?.message || 'Failed to create role');
    } finally {
      setCreateRoleSaving(false);
    }
  };

  const selectRoleForEditing = (role) => {
    setSelectedRoleId(role.id);
    setSelectedRolePerms(role.permissions || []);
  };

  const handleTogglePolicyPermission = (permKey) => {
    setSelectedRolePerms(prev => {
      if (prev.includes(permKey)) {
        return prev.filter(k => k !== permKey);
      } else {
        return [...prev, permKey];
      }
    });
  };

  const handleSaveRolePolicies = async () => {
    try {
      setRoleSaving(true);
      await api.put(`/users/roles/${selectedRoleId}`, {
        permissions: selectedRolePerms
      });
      setIamMsg({ type: 'success', text: 'IAM Policies updated successfully!' });
      setSelectedRoleId(null);
      loadIamData();
    } catch (err) {
      setIamMsg({ type: 'error', text: err.response?.data?.message || 'Failed to save policies' });
    } finally {
      setRoleSaving(false);
    }
  };

  // Permissions gate check
  const isAuthorizedForIam = !!user?.role;

  const visibleTabs = [
    { id: 'profile', label: 'Profile', icon: <User size={16} /> },
    ...(hasPermission(user, 'manage_settings') ? [
      { id: 'smtp', label: 'Email / SMTP', icon: <Mail size={16} /> },
      { id: 'branding', label: 'Branding', icon: <Palette size={16} /> },
      { id: 'notifications', label: 'Notifications', icon: <Bell size={16} /> }
    ] : []),
    ...(user?.role && (hasPermission(user, 'manage_roles') || hasPermission(user, 'manage_users')) ? [
      { id: 'iam', label: 'Roles & Policies', icon: <Shield size={16} /> }
    ] : [])
  ];

  const getInitials = (name) => name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'U';

  const MsgBanner = ({ msg }) => {
    if (!msg.text) return null;
    return (
      <div className={`settings-msg ${msg.type}`}>
        {msg.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
        {msg.text}
      </div>
    );
  };

  return (
    <div className="settings-page animate-fade-in">
      <div className="settings-page-header">
        <div>
          <h1><SettingsIcon size={24} /> Settings</h1>
          {/* <p>Manage your account, email, branding and system preferences</p> */}
        </div>
      </div>

      <div className="settings-layout">
        {/* Sidebar Tabs */}
        <nav className="settings-nav">
          {visibleTabs.map(tab => (
            <button
              key={tab.id}
              className={`settings-nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {activeTab === tab.id && <div className="active-indicator" />}
            </button>
          ))}
        </nav>

        {/* Content Panel */}
        <div className="settings-content">

          {/* ===== PROFILE TAB ===== */}
          {activeTab === 'profile' && (
            <div className="settings-panel animate-fade-in">
              <div className="profile-hero card">
                <div 
                  className="profile-avatar-xl"
                  style={{ position: 'relative' }}
                >
                  {user?.profileImage ? (
                    <img 
                      src={user.profileImage.startsWith('http') ? user.profileImage : `${(import.meta.env.VITE_API_URL || 'http://localhost:5000').replace('/api/v1', '')}/${user.profileImage}`} 
                      alt="Profile" 
                      style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} 
                    />
                  ) : (
                    getInitials(user?.name)
                  )}
                  <div className="avatar-ring" />
                  {profileEditing && (
                    <div 
                      className="avatar-edit-overlay" 
                      onClick={() => fileInputRef.current?.click()}
                      title="Change Profile Picture"
                      style={{
                        position: 'absolute',
                        bottom: '5px',
                        right: '5px',
                        background: 'var(--primary)',
                        color: 'white',
                        borderRadius: '50%',
                        width: '32px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        border: '2px solid var(--card-bg)',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                      }}
                    >
                      <Camera size={16} />
                    </div>
                  )}
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={onSelectFile} 
                    accept="image/*" 
                    style={{ display: 'none' }} 
                  />
                </div>
                <div className="profile-hero-info">
                  <h2>{user?.name || 'Unknown User'}</h2>
                  <span className="profile-role-badge">
                    <Award size={14} /> {user?.role?.name || 'User'}
                  </span>
                  <p className="profile-email"><AtSign size={13} /> {user?.email}</p>
                  {user?.lastLogin && (
                    <p className="profile-last-login">
                      <Calendar size={13} /> Last login: {new Date(user.lastLogin).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  )}
                </div>
                <button
                  className={`btn ${profileEditing ? 'btn-secondary' : 'btn-primary'} edit-profile-btn`}
                  onClick={() => {
                    if (profileEditing) {
                      setProfileEditing(false);
                      setProfileForm({ name: user?.name || '', phone: user?.phone || '' });
                    } else {
                      setProfileEditing(true);
                    }
                  }}
                >
                  <Edit3 size={16} /> {profileEditing ? 'Cancel' : 'Edit Profile'}
                </button>
              </div>

              <div className="settings-card card">
                <h3 className="settings-card-title"><User size={18} /> Personal Information</h3>
                <MsgBanner msg={profileMsg} />
                <div className="settings-form-grid">
                  <div className="settings-field">
                    <label>Full Name</label>
                    <input
                      className={`input ${!profileEditing ? 'input-readonly' : ''}`}
                      value={profileForm.name}
                      readOnly={!profileEditing}
                      onChange={e => setProfileForm(p => ({ ...p, name: e.target.value }))}
                      placeholder="Your full name"
                    />
                  </div>
                  <div className="settings-field">
                    <label>Email Address</label>
                    <input className="input input-readonly" value={user?.email || ''} readOnly />
                    <span className="field-hint">Email cannot be changed</span>
                  </div>
                  <div className="settings-field">
                    <label><Phone size={13} /> Phone Number</label>
                    <input
                      className={`input ${!profileEditing ? 'input-readonly' : ''}`}
                      value={profileForm.phone}
                      readOnly={!profileEditing}
                      onChange={e => setProfileForm(p => ({ ...p, phone: e.target.value }))}
                      placeholder="+91 98765 43210"
                    />
                  </div>
                  <div className="settings-field">
                    <label>Role</label>
                    <input className="input input-readonly" value={user?.role?.name || ''} readOnly />
                  </div>
                  <div className="settings-field">
                    <label>Account Status</label>
                    <div className="status-indicator-row">
                      <span className="status-dot active" />
                      <span>{user?.status || 'Active'}</span>
                    </div>
                  </div>
                  <div className="settings-field">
                    <label>Member Since</label>
                    <input
                      className="input input-readonly"
                      value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { dateStyle: 'long' }) : '—'}
                      readOnly
                    />
                  </div>
                </div>
                {profileEditing && (
                  <div className="settings-actions">
                    <button className="btn btn-primary" onClick={saveProfileForm} disabled={profileSaving}>
                      {profileSaving ? <Loader size={16} className="spin" /> : <Save size={16} />}
                      {profileSaving ? 'Saving…' : 'Save Changes'}
                    </button>
                  </div>
                )}
              </div>
              
              {cropperModalOpen && (
                <ImageCropperModal 
                  imageSrc={imageToCrop} 
                  onComplete={handleAvatarCropComplete} 
                  onCancel={() => {
                    setCropperModalOpen(false);
                    setImageToCrop(null);
                  }} 
                />
              )}

              <div className="settings-card card">
                <h3 className="settings-card-title"><Lock size={18} /> Change Password</h3>
                <MsgBanner msg={pwMsg} />
                <form onSubmit={savePassword} className="settings-form-grid">
                  <div className="settings-field full-span">
                    <label>Current Password</label>
                    <div className="password-field">
                      <input
                        className="input"
                        type={showOld ? 'text' : 'password'}
                        value={pwForm.oldPassword}
                        onChange={e => setPwForm(p => ({ ...p, oldPassword: e.target.value }))}
                        placeholder="Enter current password"
                        required
                      />
                      <button type="button" className="pw-toggle" onClick={() => setShowOld(v => !v)}>
                        {showOld ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <div className="settings-field">
                    <label>New Password</label>
                    <div className="password-field">
                      <input
                        className="input"
                        type={showNew ? 'text' : 'password'}
                        value={pwForm.newPassword}
                        onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))}
                        placeholder="Min. 6 characters"
                        required
                      />
                      <button type="button" className="pw-toggle" onClick={() => setShowNew(v => !v)}>
                        {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <div className="settings-field">
                    <label>Confirm New Password</label>
                    <div className="password-field">
                      <input
                        className="input"
                        type="password"
                        value={pwForm.confirmPassword}
                        onChange={e => setPwForm(p => ({ ...p, confirmPassword: e.target.value }))}
                        placeholder="Re-enter new password"
                        required
                      />
                    </div>
                  </div>
                  <div className="settings-actions full-span">
                    <button type="submit" className="btn btn-primary" disabled={pwSaving}>
                      {pwSaving ? <Loader size={16} className="spin" /> : <Key size={16} />}
                      {pwSaving ? 'Updating…' : 'Update Password'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ===== SMTP TAB ===== */}
          {activeTab === 'smtp' && (
            <div className="settings-panel animate-fade-in">
              <div className="settings-card card">
                <h3 className="settings-card-title"><Mail size={18} /> SMTP / Email Configuration</h3>
                <p className="settings-card-desc">Configure outgoing email server settings for recommendation emails and alerts.</p>
                <MsgBanner msg={smtpMsg} />
                <div className="settings-form-grid">
                  <div className="settings-field">
                    <label>SMTP Host</label>
                    <input className="input" value={smtpForm.SMTP_HOST} onChange={e => setSmtpForm(p => ({ ...p, SMTP_HOST: e.target.value }))} placeholder="smtp.mailtrap.io" />
                  </div>
                  <div className="settings-field">
                    <label>SMTP Port</label>
                    <input className="input" type="number" value={smtpForm.SMTP_PORT} onChange={e => setSmtpForm(p => ({ ...p, SMTP_PORT: e.target.value }))} placeholder="2525" />
                  </div>
                  <div className="settings-field">
                    <label>SMTP Username</label>
                    <input className="input" value={smtpForm.SMTP_USER} onChange={e => setSmtpForm(p => ({ ...p, SMTP_USER: e.target.value }))} placeholder="your-smtp-username" />
                  </div>
                  <div className="settings-field">
                    <label>SMTP Password</label>
                    <div className="password-field">
                      <input
                        className="input"
                        type={showSmtpPass ? 'text' : 'password'}
                        value={smtpForm.SMTP_PASS}
                        onChange={e => setSmtpForm(p => ({ ...p, SMTP_PASS: e.target.value }))}
                        placeholder="••••••••"
                      />
                      <button type="button" className="pw-toggle" onClick={() => setShowSmtpPass(v => !v)}>
                        {showSmtpPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <div className="settings-field">
                    <label>From Email</label>
                    <input className="input" type="email" value={smtpForm.SMTP_FROM_EMAIL} onChange={e => setSmtpForm(p => ({ ...p, SMTP_FROM_EMAIL: e.target.value }))} placeholder="noreply@yourcompany.com" />
                  </div>
                  <div className="settings-field">
                    <label>From Name</label>
                    <input className="input" value={smtpForm.SMTP_FROM_NAME} onChange={e => setSmtpForm(p => ({ ...p, SMTP_FROM_NAME: e.target.value }))} placeholder="Sapcon Instruments Pvt Ltd" />
                  </div>
                </div>
                <div className="settings-actions">
                  <button className="btn btn-primary" onClick={() => saveSettings(smtpForm, 'SMTP', setSmtpSaving, setSmtpMsg)} disabled={smtpSaving}>
                    {smtpSaving ? <Loader size={16} className="spin" /> : <Save size={16} />}
                    {smtpSaving ? 'Saving…' : 'Save SMTP Settings'}
                  </button>
                </div>
              </div>

              <div className="settings-info-card card">
                <h4><Sliders size={16} /> Tips</h4>
                <ul>
                  <li>Use <strong>Mailtrap</strong> for testing (port 2525).</li>
                  <li>For Gmail use <strong>smtp.gmail.com</strong> port <strong>587</strong>.</li>
                  <li>Port <strong>465</strong> uses SSL; others use STARTTLS.</li>
                </ul>
              </div>
            </div>
          )}

          {/* ===== BRANDING TAB ===== */}
          {activeTab === 'branding' && (
            <div className="settings-panel animate-fade-in">
              <div className="settings-card card">
                <h3 className="settings-card-title"><Building size={18} /> Company & Branding</h3>
                <p className="settings-card-desc">These values appear in the PDF catalog header, footer, and email signatures.</p>
                <MsgBanner msg={brandMsg} />
                <div className="settings-form-grid">
                  <div className="settings-field full-span">
                    <label>Company Name</label>
                    <input className="input" value={brandForm.COMPANY_NAME} onChange={e => setBrandForm(p => ({ ...p, COMPANY_NAME: e.target.value }))} placeholder="Sapcon Instruments Pvt Ltd" />
                  </div>
                  <div className="settings-field">
                    <label>Company Email</label>
                    <input className="input" type="email" value={brandForm.COMPANY_EMAIL} onChange={e => setBrandForm(p => ({ ...p, COMPANY_EMAIL: e.target.value }))} placeholder="info@company.com" />
                  </div>
                  <div className="settings-field">
                    <label>Company Phone</label>
                    <input className="input" value={brandForm.COMPANY_PHONE} onChange={e => setBrandForm(p => ({ ...p, COMPANY_PHONE: e.target.value }))} placeholder="+91 98765 43210" />
                  </div>
                  <div className="settings-field full-span">
                    <label><Globe size={13} /> Company Website</label>
                    <input className="input" value={brandForm.COMPANY_WEBSITE} onChange={e => setBrandForm(p => ({ ...p, COMPANY_WEBSITE: e.target.value }))} placeholder="www.yourcompany.com" />
                  </div>
                  <div className="settings-field">
                    <label>Primary Color <span className="color-preview-box" style={{ background: brandForm.BRAND_PRIMARY_COLOR }} /></label>
                    <div className="color-input-row">
                      <input className="input" type="text" value={brandForm.BRAND_PRIMARY_COLOR} onChange={e => setBrandForm(p => ({ ...p, BRAND_PRIMARY_COLOR: e.target.value }))} placeholder="#0f172a" />
                      <input type="color" className="color-swatch" value={brandForm.BRAND_PRIMARY_COLOR} onChange={e => setBrandForm(p => ({ ...p, BRAND_PRIMARY_COLOR: e.target.value }))} />
                    </div>
                  </div>
                  <div className="settings-field">
                    <label>Secondary / Accent Color <span className="color-preview-box" style={{ background: brandForm.BRAND_SECONDARY_COLOR }} /></label>
                    <div className="color-input-row">
                      <input className="input" type="text" value={brandForm.BRAND_SECONDARY_COLOR} onChange={e => setBrandForm(p => ({ ...p, BRAND_SECONDARY_COLOR: e.target.value }))} placeholder="#3b82f6" />
                      <input type="color" className="color-swatch" value={brandForm.BRAND_SECONDARY_COLOR} onChange={e => setBrandForm(p => ({ ...p, BRAND_SECONDARY_COLOR: e.target.value }))} />
                    </div>
                  </div>
                </div>

                <div className="brand-preview">
                  <label>PDF Cover Preview</label>
                  <div className="pdf-preview-card" style={{ '--brand-primary': brandForm.BRAND_PRIMARY_COLOR, '--brand-secondary': brandForm.BRAND_SECONDARY_COLOR }}>
                    <div className="pdf-preview-header">
                      <span>{brandForm.COMPANY_NAME || 'Your Company Name'}</span>
                    </div>
                    <div className="pdf-preview-accent" />
                    <div className="pdf-preview-body">
                      <p className="pdf-preview-title">PRODUCT RECOMMENDATION</p>
                      <p className="pdf-preview-sub">Technical Compatibility & Accessory Analysis</p>
                    </div>
                    <div className="pdf-preview-footer">
                      <span>{brandForm.COMPANY_WEBSITE || 'www.yourcompany.com'} | {brandForm.COMPANY_EMAIL || 'info@company.com'}</span>
                    </div>
                  </div>
                </div>

                <div className="settings-actions">
                  <button className="btn btn-primary" onClick={() => saveSettings(brandForm, 'Branding', setBrandSaving, setBrandMsg)} disabled={brandSaving}>
                    {brandSaving ? <Loader size={16} className="spin" /> : <Save size={16} />}
                    {brandSaving ? 'Saving…' : 'Save Branding'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ===== NOTIFICATIONS TAB ===== */}
          {activeTab === 'notifications' && (
            <div className="settings-panel animate-fade-in">
              <div className="settings-card card">
                <h3 className="settings-card-title"><Bell size={18} /> Central Notification Preferences</h3>
                <p className="settings-card-desc">Configure real-time in-app alerts, email notifications, and daily summaries by category.</p>
                <MsgBanner msg={notifMsg} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1rem' }}>
                  {/* Email Notifications */}
                  <div>
                    <h4 style={{ fontSize: '0.92rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Mail size={15} /> Email Notifications
                    </h4>
                    <div className="notif-list">
                      {[
                        { key: 'EMAIL_NOTIFICATIONS', label: 'Receive all system email notifications', desc: 'Global toggle for email dispatch' },
                        { key: 'NOTIF_EMAIL_SENT', label: 'Email sent successfully', desc: 'Get notified when emails are dispatched to customers' },
                        { key: 'NOTIF_EMAIL_DELIVERED', label: 'Email delivery confirmation', desc: 'Get notified when recipient server confirms delivery' },
                        { key: 'NOTIF_EMAIL_FAILED', label: 'Email failed', desc: 'Alert immediately when email sending encounters an error' },
                        { key: 'NOTIF_RETRY_ATTEMPTS', label: 'Retry attempts', desc: 'Notify on automatic email retry attempts' },
                        { key: 'NOTIF_BOUNCE_ALERTS', label: 'Bounce notifications', desc: 'Alert when recipient mailbox bounces or rejects email' },
                        { key: 'NOTIF_SMTP_ERRORS', label: 'SMTP connection errors', desc: 'Alert when SMTP credentials or server fails' },
                        { key: 'DAILY_DIGEST', label: 'Daily email summary', desc: 'Receive a daily activity digest summary email' },
                      ].map(item => (
                        <div key={item.key} className="notif-item">
                          <div className="notif-item-info">
                            <p className="notif-label">{item.label}</p>
                            <p className="notif-desc">{item.desc}</p>
                          </div>
                          <button
                            className={`toggle-switch ${notifSettings[item.key] === 'false' ? 'off' : 'on'}`}
                            onClick={() => toggleNotif(item.key)}
                            type="button"
                          >
                            <span className="toggle-knob" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recommendation Notifications */}
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
                    <h4 style={{ fontSize: '0.92rem', fontWeight: '700', color: '#a855f7', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Sparkles size={15} /> Recommendation Notifications
                    </h4>
                    <div className="notif-list">
                      {[
                        { key: 'NOTIF_REC_GENERATED', label: 'Notify when AI recommendation is generated', desc: 'Real-time alert when compatibility analysis completes' },
                        { key: 'NOTIF_SCORE_CHANGED', label: 'Notify when compatibility score changes', desc: 'Alert when matching percentage updates' },
                        { key: 'NOTIF_REC_APPROVED', label: 'Notify after recommendation approval', desc: 'Get notified when sales executive accepts recommendation' },
                        { key: 'NOTIF_CLIENT_PDF_DOWNLOAD', label: 'Notify when customer downloads PDF', desc: 'Alert when client views or downloads exported catalog' },
                      ].map(item => (
                        <div key={item.key} className="notif-item">
                          <div className="notif-item-info">
                            <p className="notif-label">{item.label}</p>
                            <p className="notif-desc">{item.desc}</p>
                          </div>
                          <button
                            className={`toggle-switch ${notifSettings[item.key] === 'false' ? 'off' : 'on'}`}
                            onClick={() => toggleNotif(item.key)}
                            type="button"
                          >
                            <span className="toggle-knob" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* PDF Notifications */}
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
                    <h4 style={{ fontSize: '0.92rem', fontWeight: '700', color: '#ec4899', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <FileText size={15} /> PDF Catalog Notifications
                    </h4>
                    <div className="notif-list">
                      {[
                        { key: 'NOTIF_PDF_GENERATED', label: 'PDF generated', desc: 'Alert when dynamic catalog PDF compilation completes' },
                        { key: 'NOTIF_PDF_FAILED', label: 'PDF generation failed', desc: 'Alert if template compilation throws error' },
                        { key: 'NOTIF_PDF_DOWNLOADED', label: 'PDF downloaded', desc: 'Track when users download PDF catalogs' },
                      ].map(item => (
                        <div key={item.key} className="notif-item">
                          <div className="notif-item-info">
                            <p className="notif-label">{item.label}</p>
                            <p className="notif-desc">{item.desc}</p>
                          </div>
                          <button
                            className={`toggle-switch ${notifSettings[item.key] === 'false' ? 'off' : 'on'}`}
                            onClick={() => toggleNotif(item.key)}
                            type="button"
                          >
                            <span className="toggle-knob" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Customer & Product Notifications */}
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
                    <h4 style={{ fontSize: '0.92rem', fontWeight: '700', color: '#10b981', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Package size={15} /> Customer & Product Catalog Notifications
                    </h4>
                    <div className="notif-list">
                      {[
                        { key: 'NOTIF_CUST_CREATED', label: 'New customer created', desc: 'Alert when a new client account is added' },
                        { key: 'NOTIF_PROD_ADDED', label: 'Product added to catalog', desc: 'Alert when new inventory product is created' },
                        { key: 'NOTIF_PROD_UPDATED', label: 'Product updated', desc: 'Alert on inventory/stock updates' },
                      ].map(item => (
                        <div key={item.key} className="notif-item">
                          <div className="notif-item-info">
                            <p className="notif-label">{item.label}</p>
                            <p className="notif-desc">{item.desc}</p>
                          </div>
                          <button
                            className={`toggle-switch ${notifSettings[item.key] === 'false' ? 'off' : 'on'}`}
                            onClick={() => toggleNotif(item.key)}
                            type="button"
                          >
                            <span className="toggle-knob" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="settings-actions" style={{ marginTop: '1.5rem' }}>
                  <button className="btn btn-primary" onClick={() => saveSettings(notifSettings, 'Notifications', setNotifSaving, setNotifMsg)} disabled={notifSaving}>
                    {notifSaving ? <Loader size={16} className="spin" /> : <Save size={16} />}
                    {notifSaving ? 'Saving…' : 'Save Notification Preferences'}
                  </button>
                </div>
              </div>
            </div>
          )}


          {/* ===== IAM / ACCESS CONTROL TAB ===== */}
          {activeTab === 'iam' && isAuthorizedForIam && (
            <div className="settings-panel iam-panel animate-fade-in">
              {/* IAM Sub tabs */}
              <div className="iam-header-row card">
                <div className="iam-branding-title">
                  <ShieldAlert size={20} className="iam-shield-icon" />
                  <div>
                    <h3>IAM Identity & Access Management</h3>
                    <p>Create employee user logins and configure granular access control policies.</p>
                  </div>
                </div>

                <div className="iam-sub-tabs">
                  {hasPermission(user, 'manage_users') && (
                    <button className={`iam-sub-tab ${iamSubTab === 'employees' ? 'active' : ''}`} onClick={() => setIamSubTab('employees')}>
                      Employees
                    </button>
                  )}
                  {hasPermission(user, 'manage_roles') && (
                    <button className={`iam-sub-tab ${iamSubTab === 'roles' ? 'active' : ''}`} onClick={() => setIamSubTab('roles')}>
                      Roles & Policies
                    </button>
                  )}
                </div>
              </div>

              <MsgBanner msg={iamMsg} />

              {iamLoading ? (
                <div className="loading-container"><div className="spinner" /><p>Fetching IAM data...</p></div>
              ) : (
                <>
                  {/* SUBTAB: Employees */}
                  {iamSubTab === 'employees' && hasPermission(user, 'manage_users') && (
                    <div className="settings-card card animate-fade-in">
                      <div className="table-header-action">
                        <h4>Active Employees ({employees.length})</h4>
                        <button className="btn btn-primary btn-sm" onClick={openCreateUserModal}>
                          <Plus size={15} /> Add Employee Login
                        </button>
                      </div>

                      <div className="table-container">
                        <table>
                          <thead>
                            <tr>
                              <th>Employee</th>
                              <th>Email</th>
                              <th>Role</th>
                              <th>Status</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {employees.map(emp => (
                              <tr key={emp.id}>
                                <td>
                                  <div className="emp-profile-row">
                                    <div className="emp-avatar">{getInitials(emp.name)}</div>
                                    <span>{emp.name}</span>
                                  </div>
                                </td>
                                <td>{emp.email}</td>
                                <td>
                                  <span className="role-chip">{emp.role?.name}</span>
                                </td>
                                <td>
                                  <button
                                    className={`toggle-switch btn-toggle-switch ${emp.status === 'Active' ? 'on' : 'off'}`}
                                    onClick={() => toggleEmployeeStatus(emp)}
                                    title="Toggle account status"
                                  >
                                    <span className="toggle-knob" />
                                  </button>
                                </td>
                                <td>
                                  <div className="action-btns" style={{ display: 'flex', gap: '0.4rem' }}>
                                    <button className="btn-icon text-primary" title="Edit employee" onClick={() => openEditUserModal(emp)}>
                                      <Edit3 size={14} />
                                    </button>
                                    <button className="btn-icon text-danger" title="Delete employee" onClick={() => deleteEmployee(emp.id)}>
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* SUBTAB: Roles & Policies */}
                  {iamSubTab === 'roles' && hasPermission(user, 'manage_roles') && (
                    <div className="iam-roles-section animate-fade-in">
                      <div className="iam-roles-grid">

                        {/* Left column: Roles List */}
                        <div className="iam-roles-sidebar card">
                          <div className="table-header-action">
                            <h4>Roles / Policies</h4>
                            <button className="btn btn-outline-primary btn-sm" onClick={openCreateRoleModal}>
                              <Plus size={14} /> Custom Role
                            </button>
                          </div>

                          <div className="roles-list-group">
                            {roles.map(r => (
                              <button
                                key={r.id}
                                className={`role-sidebar-item ${selectedRoleId === r.id ? 'active' : ''}`}
                                onClick={() => selectRoleForEditing(r)}
                              >
                                <div>
                                  <span className="rs-name">{r.name}</span>
                                  <span className="rs-desc">{r.description || 'No description provided'}</span>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Right column: Permissions mapping checklist (AWS IAM style) */}
                        <div className="iam-policies-editor card">
                          {selectedRoleId ? (
                            (() => {
                              const activeRole = roles.find(r => r.id === selectedRoleId);
                              return (
                                <>
                                  <div className="editor-header">
                                    <div>
                                      <h4>Configure Policy Permissions</h4>
                                      <p>Role: <strong>{activeRole?.name}</strong></p>
                                    </div>
                                    <button className="btn btn-primary btn-sm" onClick={handleSaveRolePolicies} disabled={roleSaving}>
                                      {roleSaving ? <Loader size={14} className="spin" /> : <Save size={14} />} Save Policies
                                    </button>
                                  </div>

                                    <div className="policy-groups-container">
                                      {IAM_POLICY_GROUPS.map((group, idx) => (
                                        <div key={idx} className="policy-group">
                                          <h5 className="policy-group-title">{group.groupName}</h5>
                                          <div className="policy-checkboxes-list">
                                            {group.policies.map(policy => {
                                              const isGranted = selectedRolePerms.includes(policy.key) || selectedRolePerms.includes('all');
                                              return (
                                                <div key={policy.key} className={`policy-checkbox-card ${isGranted ? 'granted' : ''}`} onClick={() => handleTogglePolicyPermission(policy.key)}>
                                                  <div className="policy-check-control">
                                                    <div className={`premium-toggle ${isGranted ? 'active' : ''}`}>
                                                      <div className="premium-toggle-knob" />
                                                    </div>
                                                  </div>
                                                  <div className="policy-check-info">
                                                    <p className="policy-title">{policy.name}</p>
                                                    <p className="policy-desc">{policy.desc}</p>
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                </>
                              );
                            })()
                          ) : (
                            <div className="editor-placeholder">
                              <Shield size={36} />
                              <p>Select a Role to view and customize its IAM policies.</p>
                            </div>
                          )}
                        </div>

                      </div>
                    </div>
                  )}

                  {!hasPermission(user, 'manage_users') && !hasPermission(user, 'manage_roles') && (
                    <div className="settings-card card text-center animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3rem', textAlign: 'center', gap: '1rem' }}>
                      <ShieldAlert size={48} className="text-danger" style={{ opacity: 0.6 }} />
                      <h4 style={{ margin: 0 }}>No IAM Administrative Privileges</h4>
                      <p className="text-muted" style={{ maxWidth: '400px', margin: 0 }}>You do not have permissions to manage users or edit roles & policies. Please contact your Admin for access.</p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

        </div>
      </div>

      {/* ===== CREATE EMPLOYEE MODAL ===== */}
      {showCreateUserModal && (
        <div className="modal-overlay" onClick={() => setShowCreateUserModal(false)}>
          <div className="modal-content card max-w-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2><Plus size={18} /> Create Employee Account</h2>
              <button className="btn-icon" onClick={() => setShowCreateUserModal(false)}><X size={20} /></button>
            </div>

            {createUserError && <div className="error-message">{createUserError}</div>}

            <form onSubmit={handleCreateUser} className="create-user-form">
              <div className="form-group">
                <label>Full Name *</label>
                <input className="input" placeholder="e.g. Alice Smith" value={createUserForm.name} onChange={e => setCreateUserForm(p => ({ ...p, name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label>Email Address *</label>
                <input className="input" type="email" placeholder="alice@company.com" value={createUserForm.email} onChange={e => setCreateUserForm(p => ({ ...p, email: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label>Phone Number (optional)</label>
                <input className="input" placeholder="+91 99999 88888" value={createUserForm.phone} onChange={e => setCreateUserForm(p => ({ ...p, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Password *</label>
                <input className="input" type="password" placeholder="At least 6 characters" value={createUserForm.password} onChange={e => setCreateUserForm(p => ({ ...p, password: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label>Assigned Role *</label>
                <select className="input" value={createUserForm.roleId} onChange={e => setCreateUserForm(p => ({ ...p, roleId: e.target.value }))} required>
                  {roles.map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateUserModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={createUserSaving}>
                  {createUserSaving ? 'Saving...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== CREATE CUSTOM ROLE MODAL ===== */}
      {showCreateRoleModal && (
        <div className="modal-overlay" onClick={() => setShowCreateRoleModal(false)}>
          <div className="modal-content card max-w-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2><Plus size={18} /> Create Custom Role Policy</h2>
              <button className="btn-icon" onClick={() => setShowCreateRoleModal(false)}><X size={20} /></button>
            </div>

            {createRoleError && <div className="error-message">{createRoleError}</div>}

            <form onSubmit={handleCreateRole} className="create-user-form">
              <div className="form-group">
                <label>Role Name *</label>
                <input className="input" placeholder="e.g. Compliance Auditor" value={createRoleForm.name} onChange={e => setCreateRoleForm(p => ({ ...p, name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label>Role Description</label>
                <textarea className="input textarea" rows="2" placeholder="Describe the permissions of this role..." value={createRoleForm.description} onChange={e => setCreateRoleForm(p => ({ ...p, description: e.target.value }))} />
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateRoleModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={createRoleSaving}>
                  {createRoleSaving ? 'Creating...' : 'Create Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== EDIT EMPLOYEE MODAL ===== */}
      {showEditUserModal && (
        <div className="modal-overlay" onClick={() => setShowEditUserModal(false)}>
          <div className="modal-content card max-w-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2><Edit3 size={18} /> Edit Employee Profile</h2>
              <button className="btn-icon" onClick={() => setShowEditUserModal(false)}><X size={20} /></button>
            </div>

            {editUserError && <div className="error-message">{editUserError}</div>}

            <form onSubmit={handleEditUser} className="create-user-form">
              <div className="form-group">
                <label>Full Name *</label>
                <input className="input" placeholder="e.g. Alice Smith" value={editUserForm.name} onChange={e => setEditUserForm(p => ({ ...p, name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input className="input input-readonly" type="email" value={editUserForm.email} readOnly />
                <span className="field-hint">Email cannot be changed</span>
              </div>
              <div className="form-group">
                <label>Phone Number (optional)</label>
                <input className="input" placeholder="+91 99999 88888" value={editUserForm.phone} onChange={e => setEditUserForm(p => ({ ...p, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Assigned Role *</label>
                <select className="input" value={editUserForm.roleId} onChange={e => setEditUserForm(p => ({ ...p, roleId: e.target.value }))} required>
                  {roles.map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Status *</label>
                <select className="input" value={editUserForm.status} onChange={e => setEditUserForm(p => ({ ...p, status: e.target.value }))} required>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditUserModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={editUserSaving}>
                  {editUserSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Settings;
