import { Suspense } from 'react';
import { ScanPage } from '@/components/user/ScanPage';

export default function UserScanPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-zinc-950" />}>
      <ScanPage />
    </Suspense>
  );
}
