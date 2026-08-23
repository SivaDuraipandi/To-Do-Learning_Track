import React from 'react';
import './PageContainer.css';

/**
 * PageContainer — wraps all page content with consistent padding and fade-in
 */
const PageContainer = ({ children, className = '' }) => {
  return (
    <main className={`page-container fade-in ${className}`}>
      {children}
    </main>
  );
};

export default PageContainer;
