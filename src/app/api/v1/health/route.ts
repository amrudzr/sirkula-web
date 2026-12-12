import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/server/supabase/admin';
import { constantTimeEqual } from '@/server/utils/hmac';

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  return (
    url.startsWith('https://') &&
    !url.includes('your-project-ref') &&
    serviceKey.length > 20 &&
    !serviceKey.includes('your-supabase')
  );
}

function isAuthorizedCronRequest(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET ?? '';
  const hasConfiguredSecret =
    cronSecret.length > 0 && !cronSecret.startsWith('replace-with-');

  if (!authHeader || !hasConfiguredSecret) {
    return true;
  }

  const expected = `Bearer ${cronSecret}`;
  return constantTimeEqual(authHeader.trim(), expected);
}

/**
 * Health check & Supabase Free Tier 7-day auto-pause keep-alive endpoint.
 */
export async function GET(request: NextRequest) {
  const timestamp = new Date().toISOString();

  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json(
      {
        error: 'UNAUTHORIZED',
        message: 'Token Authorization CRON_SECRET tidak valid.',
      },
      { status: 401 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        status: 'unconfigured',
        message: 'Supabase environment variables are still placeholders in .env.local.',
        timestamp,
      },
      { status: 200 }
    );
  }

  try {
    const supabase = createAdminSupabaseClient();
    const { error } = await supabase.from('machines').select('id').limit(1);

    if (error) {
      return NextResponse.json(
        { status: 'degraded', message: error.message, timestamp },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { status: 'ok', database: 'connected', timestamp },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        status: 'error',
        message: err instanceof Error ? err.message : 'Unknown error',
        timestamp,
      },
      { status: 500 }
    );
  }
}
