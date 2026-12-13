import { redirect } from 'next/navigation';
import { LoginPage } from '@/components/admin/LoginPage';

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
  return (
    url.startsWith('https://') &&
    !url.includes('your-project-ref') &&
    anonKey.length > 20 &&
    !anonKey.includes('your-supabase')
  );
}

export default function AdminRootPage() {
  if (isSupabaseConfigured()) {
    redirect('/admin/dashboard');
  }

  return <LoginPage />;
}
