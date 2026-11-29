import { NextResponse } from 'next/server';
import { listFigures } from '../../../db/queries.ts';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const figures = await listFigures({ includeUnpublished: false });
    return NextResponse.json({ figures });
  } catch (error) {
    console.error('[API /api/figures] Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
