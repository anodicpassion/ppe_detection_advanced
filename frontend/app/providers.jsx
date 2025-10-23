"use client";

import { ThemeProvider } from 'next-themes';
import { ToastProvider } from '../components/ToastProvider.jsx';

export default function Providers({ children }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <ToastProvider>
        {children}
      </ToastProvider>
    </ThemeProvider>
  );
}

