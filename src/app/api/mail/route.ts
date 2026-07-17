import { NextRequest, NextResponse } from 'next/server';
import { handleInboundEmail, type PostmarkInboundPayload } from '@/mail/receive';
import { sendAdminAlert } from '@/lib/postmark';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return new NextResponse('unauthorized', { status: 401 });
  }

  let payload: PostmarkInboundPayload;
  try {
    payload = await req.json();
  } catch {
    return new NextResponse('bad request', { status: 400 });
  }

  try {
    await handleInboundEmail(payload);
  } catch (err) {
    console.log(JSON.stringify({ ev: 'unexpected_error', msgId: payload?.MessageID, err: String(err) }));
    await sendAdminAlert(`想定外のエラーが発生しました\nMessageID: ${payload?.MessageID}\n\n${String(err)}`);
  }

  // Postmarkの再送ループを避けるため常に200を返す(docs/design/09-error-handling.md §9.4の思想を踏襲)
  return NextResponse.json({ ok: true });
}

function isAuthorized(req: NextRequest): boolean {
  const expectedUser = process.env.POSTMARK_INBOUND_BASIC_AUTH_USER;
  const expectedPass = process.env.POSTMARK_INBOUND_BASIC_AUTH_PASS;
  if (!expectedUser || !expectedPass) return true; // 未設定なら開発中としてスキップ

  const auth = req.headers.get('authorization');
  if (!auth?.startsWith('Basic ')) return false;
  const decoded = Buffer.from(auth.slice(6), 'base64').toString('utf8');
  const [user, pass] = decoded.split(':');
  return user === expectedUser && pass === expectedPass;
}
