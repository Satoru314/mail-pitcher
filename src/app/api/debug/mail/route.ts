import { NextRequest, NextResponse } from 'next/server';
import { guardDebugRoute } from '@/lib/debugGuard';
import { handleInboundEmail, type PostmarkInboundPayload } from '@/mail/receive';
import { parseJsonBody, INVALID_REQUEST } from '@/lib/apiHelpers';

export const runtime = 'nodejs';

interface DebugMailBody {
  from?: string;
  to?: string;
  subject?: string;
  textBody?: string;
  messageId?: string;
}

export async function POST(req: NextRequest) {
  const blocked = guardDebugRoute();
  if (blocked) return blocked;

  const body = await parseJsonBody<DebugMailBody>(req);
  if (!body?.from || !body.to || !body.textBody) {
    return INVALID_REQUEST();
  }

  const payload: PostmarkInboundPayload = {
    MessageID: body.messageId || `debug-${Date.now()}`,
    Subject: body.subject ?? '(件名なし)',
    TextBody: body.textBody,
    FromFull: { Email: body.from, Name: '' },
    ToFull: [{ Email: body.to, Name: '' }],
  };

  const result = await handleInboundEmail(payload);
  return NextResponse.json({ ok: true, result });
}
