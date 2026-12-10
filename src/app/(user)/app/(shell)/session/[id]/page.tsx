import { Suspense } from 'react';
import { SessionPage } from '@/components/user/SessionPage';

export default function UserSessionPage() {
  return (
    <Suspense fallback={null}>
      <SessionPage />
    </Suspense>
  );
}
