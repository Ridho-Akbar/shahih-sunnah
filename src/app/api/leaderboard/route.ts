import { NextResponse } from 'next/server';
import { listLeaderboard } from '../../../db/queries.ts';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const leaderboard = await listLeaderboard();
    return NextResponse.json({ leaderboard });
  } catch (error) {
    console.error('[API /api/leaderboard] Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
