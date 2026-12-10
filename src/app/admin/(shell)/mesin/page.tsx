import { Suspense } from 'react';
import { MachinesPage } from '@/components/admin/MachinesPage';

export default function AdminMachinesPage() {
  return (
    <Suspense fallback={null}>
      <MachinesPage />
    </Suspense>
  );
}
