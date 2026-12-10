import type { Metadata } from 'next';
import { UserThemeWrapper } from '@/components/user/UserThemeWrapper';

export const metadata: Metadata = {
  title: 'Sirkula Intelligence — User App',
  description: 'Aplikasi Penyetoran Kemasan Smart RVM Berbasis AIoT & Ekonomi Sirkular Berkelanjutan.',
};

export default function UserRootLayout({ children }: { children: React.ReactNode }) {
  return <UserThemeWrapper>{children}</UserThemeWrapper>;
}
