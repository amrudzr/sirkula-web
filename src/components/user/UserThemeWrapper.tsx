'use client';

import React, { useEffect } from 'react';

export const UserThemeWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useEffect(() => {
    const saved = localStorage.getItem('sirkula_theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (saved === 'light') {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  return (
    <div className="sirkula-user min-h-screen bg-[#F1F5F9] dark:bg-zinc-950">
      {children}
    </div>
  );
};
