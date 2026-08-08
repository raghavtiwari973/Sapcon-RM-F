import React from 'react';

/**
 * A wrapper component that conditionally renders its children based on the current user's role.
 * 
 * @param {string[]} allowed - Array of role names that are allowed to see this content.
 *                             Example: ['Super Admin', 'Admin']
 * @param {boolean} fallback - Optional component to render if access is denied.
 */
const HasRole = ({ allowed, children, fallback = null }) => {
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  const userRole = currentUser?.role?.name || currentUser?.role || 'Guest';

  // If the user's role is in the allowed list, or if the user is a Super Admin (they generally have all access)
  if (allowed.includes(userRole) || userRole === 'Super Admin') {
    return <>{children}</>;
  }

  return fallback;
};

export default HasRole;
