import { NextResponse } from 'next/server';
import { guardDebugRoute } from '@/lib/debugGuard';
import { mockOutbox, mockRedis } from '@/lib/devState';

export const runtime = 'nodejs';

export async function POST() {
  const blocked = guardDebugRoute();
  if (blocked) return blocked;

  mockOutbox.clear();
  mockRedis.clear();
  return NextResponse.json({ ok: true });
}
