import { exportAdminTransactionsCsv } from '@/server/services/admin-analytics-service';
import { handleApiError } from '@/server/utils/api-response';
import { requireAdmin } from '@/server/utils/auth-guard';

export async function GET() {
  try {
    const ctx = await requireAdmin();
    const csv = await exportAdminTransactionsCsv(ctx.adminSupabase);
    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="sirkula-transactions-${dateStamp}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
