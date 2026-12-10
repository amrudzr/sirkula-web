import { Suspense } from 'react';
import { TransactionDetailPage } from '@/components/user/TransactionDetailPage';

export default function UserTransactionDetailPage() {
  return (
    <Suspense fallback={null}>
      <TransactionDetailPage />
    </Suspense>
  );
}
