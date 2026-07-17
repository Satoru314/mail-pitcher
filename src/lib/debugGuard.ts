import { notFound } from 'next/navigation';
import { NextResponse } from 'next/server';
import { isProd } from './devState';

// デバッグ用のページ/APIは本番(NODE_ENV=production)では絶対に到達不可にする。

export function guardDebugPage(): void {
  if (isProd) notFound();
}

export function guardDebugRoute(): NextResponse | null {
  if (isProd) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }
  return null;
}
