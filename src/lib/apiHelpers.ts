import { NextRequest, NextResponse } from 'next/server';

export async function parseJsonBody<T>(req: NextRequest): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

export function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json({ ok: false, code, message }, { status });
}

export const INVALID_REQUEST = () => errorResponse(400, 'INVALID_REQUEST', '不正なリクエストです');
