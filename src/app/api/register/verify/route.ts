import { NextRequest, NextResponse } from 'next/server';
import { verifyIdToken, pushMessage } from '@/lib/line';
import { getPending, putPending, deletePending, registerMapping } from '@/lib/redis';
import { verifyOtp } from '@/lib/otp';
import { errorResponse, parseJsonBody, INVALID_REQUEST } from '@/lib/apiHelpers';

export const runtime = 'nodejs';

const MAX_ATTEMPTS = 5;

interface VerifyRequestBody {
  idToken?: string;
  otp?: string;
}

export async function POST(req: NextRequest) {
  const body = await parseJsonBody<VerifyRequestBody>(req);
  if (!body?.idToken || !body.otp) {
    return INVALID_REQUEST();
  }

  const verified = await verifyIdToken(body.idToken);
  if (!verified.ok) {
    return errorResponse(401, verified.code, 'LINEログインの有効期限が切れました');
  }
  const userId = verified.userId;

  const pending = await getPending(userId);
  if (!pending) {
    return errorResponse(410, 'OTP_EXPIRED', 'コードの有効期限が切れました。最初からやり直してください');
  }

  if (pending.attempts >= MAX_ATTEMPTS) {
    await deletePending(userId);
    return errorResponse(429, 'TOO_MANY_ATTEMPTS', '試行回数を超えました。最初からやり直してください');
  }

  const isValid = verifyOtp(body.otp, process.env.OTP_PEPPER!, pending.otpHash);
  if (!isValid) {
    const attempts = pending.attempts + 1;
    await putPending(userId, { ...pending, attempts });
    const remaining = MAX_ATTEMPTS - attempts;
    return NextResponse.json(
      { ok: false, code: 'OTP_MISMATCH', message: `コードが一致しません(残り${remaining}回)`, remaining },
      { status: 401 },
    );
  }

  await registerMapping(pending.email, userId);
  await deletePending(userId);

  const setupUrl = `${process.env.APP_BASE_URL}/setup`;
  await pushMessage(
    userId,
    `✅ メール連携が完了しました!\n\n最後にOutlookの転送設定をすれば通知が始まります(5分)\n👇 手順はこちら\n${setupUrl}`,
  ).catch(() => {});

  return NextResponse.json({ ok: true });
}
