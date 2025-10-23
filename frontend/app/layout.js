export const metadata = {
  title: 'PPE Detection Dashboard',
  description: 'Next.js frontend for Flask Socket.IO PPE detector',
};

import './globals.css';
import Providers from './providers.jsx';

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet" />
      </head>
      <body className="min-h-screen bg-grid">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

