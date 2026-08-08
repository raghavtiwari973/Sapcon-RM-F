import React from 'react';

/**
 * A wrapper component that conditionally renders its children based on the current user's permissions.
 * 
 * @param {string} required - The permission key required to view this content (e.g. 'manage_email_campaigns')
 * @param {React.ReactNode} fallback - Optional component to render if access is denied.
 */
const HasPermission = ({ required, children, fallback = null }) => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  
  if (!user || !user.role) return fallback;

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

  if (perms.includes('all') || perms.includes(required)) {
    return <>{children}</>;
  }

  return fallback;
};

export default HasPermission;
