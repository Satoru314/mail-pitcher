import { NextResponse } from 'next/server';
import { guardDebugRoute } from '@/lib/debugGuard';
import { mockOutbox, mockRedis } from '@/lib/devState';
import { isUsingMockStore } from '@/lib/redis';

export const runtime = 'nodejs';

export async function GET() {
  const blocked = guardDebugRoute();
  if (blocked) return blocked;

  return NextResponse.json({
    usingMockRedis: isUsingMockStore(),
    lineOutbox: mockOutbox.listLine(),
    emailOutbox: mockOutbox.listEmail(),
    kv: mockRedis.dump(),
    env: {
      LINE_CHANNEL_ACCESS_TOKEN: Boolean(process.env.LINE_CHANNEL_ACCESS_TOKEN),
      LINE_LOGIN_CHANNEL_ID: Boolean(process.env.LINE_LOGIN_CHANNEL_ID),
      POSTMARK_SERVER_TOKEN: Boolean(process.env.POSTMARK_SERVER_TOKEN),
      UPSTASH_REDIS_REST_URL: Boolean(process.env.UPSTASH_REDIS_REST_URL),
      UPSTASH_REDIS_REST_TOKEN: Boolean(process.env.UPSTASH_REDIS_REST_TOKEN),
      ALLOWED_SENDER: process.env.ALLOWED_SENDER ?? null,
      ALLOWED_USER_DOMAIN: process.env.ALLOWED_USER_DOMAIN ?? null,
    },
  });
}
