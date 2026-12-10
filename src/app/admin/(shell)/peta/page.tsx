import { redirect } from 'next/navigation';

export default function AdminPetaRedirectPage() {
  redirect('/admin/mesin?view=map');
}
