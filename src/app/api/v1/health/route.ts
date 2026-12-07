import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/server/supabase/admin';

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

/**
 * Health check & Supabase Free Tier 7-day auto-pause keep-alive endpoint.
 */
export async function GET() {
  const timestamp = new Date().toISOString();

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
        { status: 'degraded', error: error.message, timestamp },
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
        error: err instanceof Error ? err.message : 'Unknown error',
        timestamp,
      },
      { status: 500 }
    );
  }
}
