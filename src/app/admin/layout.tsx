import type { Metadata } from 'next';
import { AdminProvider } from '@/components/admin/AdminContext';

export const metadata: Metadata = {
  title: 'Sirkula — Admin & Material Intelligence Hub',
  description:
    'Panel kendali AIoT untuk pemulihan dan keterlacakan kemasan minuman dalam ekosistem ekonomi sirkular.',
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="sirkula-admin">
      <AdminProvider>{children}</AdminProvider>
    </div>
  );
}
