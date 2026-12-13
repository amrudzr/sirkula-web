import type { Metadata } from 'next';
import { UserThemeWrapper } from '@/components/user/UserThemeWrapper';

export const metadata: Metadata = {
  title: 'Sirkula — User App | Material Intelligence Berbasis AIoT',
  description:
    'Aplikasi penyetoran, pemulihan, dan keterlacakan kemasan minuman berbasis AIoT dalam ekosistem ekonomi sirkular.',
};

export default function UserRootLayout({ children }: { children: React.ReactNode }) {
  return <UserThemeWrapper>{children}</UserThemeWrapper>;
}
