import type { Metadata } from 'next';
import { AdminProvider } from '@/components/admin/AdminContext';

export const metadata: Metadata = {
  title: 'Sirkula Intelligence — Admin & Material Hub',
  description: 'Dashboard Pengelolaan Material & Operasional Smart RVM Berbasis AIoT.',
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="sirkula-admin">
      <AdminProvider>{children}</AdminProvider>
    </div>
  );
}
