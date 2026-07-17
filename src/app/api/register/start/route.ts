import { NextRequest, NextResponse } from 'next/server';
import { verifyIdToken } from '@/lib/line';
import { getPending, putPending } from '@/lib/redis';
import { generateOtp, hashOtp } from '@/lib/otp';
import { sendEmail } from '@/lib/postmark';
import { errorResponse, parseJsonBody, INVALID_REQUEST } from '@/lib/apiHelpers';

export const runtime = 'nodejs';

const RESEND_COOLDOWN_MS = 60_000;

interface StartRequestBody {
  idToken?: string;
  email?: string;
}

export async function POST(req: NextRequest) {
  const body = await parseJsonBody<StartRequestBody>(req);
  if (!body?.idToken || !body.email) {
    return INVALID_REQUEST();
  }

  const verified = await verifyIdToken(body.idToken);
  if (!verified.ok) {
    return errorResponse(401, verified.code, 'LINEログインの有効期限が切れました');
  }
  const userId = verified.userId;

  const email = body.email.trim().toLowerCase();
  const allowedDomain = process.env.ALLOWED_USER_DOMAIN!;
  if (!email.endsWith(`@${allowedDomain}`)) {
    return errorResponse(
      400,
      'INVALID_EMAIL_DOMAIN',
      `神戸大学の学生メールアドレス(@${allowedDomain})のみ登録できます`,
    );
  }

  const existingPending = await getPending(userId);
  if (existingPending && Date.now() - existingPending.issuedAt < RESEND_COOLDOWN_MS) {
    return errorResponse(429, 'RESEND_TOO_SOON', '送信済みです。1分ほど待ってから再送してください');
  }

  const otp = generateOtp();
  const otpHash = hashOtp(otp, process.env.OTP_PEPPER!);

  try {
    await sendEmail(
      email,
      `【Beef通知くん】確認コード: ${otp}`,
      `確認コードは ${otp} です(有効期限10分)。\n\nこのメールに心当たりがない場合は破棄してください。`,
    );
  } catch {
    return errorResponse(
      502,
      'MAIL_SEND_FAILED',
      '確認コードの送信に失敗しました。時間をおいて再度お試しください',
    );
  }

  await putPending(userId, { email, otpHash, attempts: 0, issuedAt: Date.now() });

  return NextResponse.json({ ok: true });
}
