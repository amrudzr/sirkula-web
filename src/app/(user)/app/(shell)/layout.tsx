import { AppLayout } from '@/components/user/AppLayout';

export default function UserAppShellLayout({ children }: { children: React.ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}
