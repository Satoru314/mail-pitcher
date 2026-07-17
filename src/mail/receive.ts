import { parseBeefPlus } from '@/mail/parser';
import { formatFallbackNotification, formatNotification } from '@/mail/format';
import { getUserIdByEmail, isDuplicateMessage, markMessageProcessed, deactivateUser } from '@/lib/redis';
import { pushMessage } from '@/lib/line';
import { sendAdminAlert } from '@/lib/postmark';

// メール受信処理の本体(docs/design/06-mail-processing.md §6.1)。
// 実際のWebhook(/api/mail)とデバッグ用シミュレーター(/debug/mail)の両方から呼ばれる。

export interface PostmarkInboundPayload {
  MessageID: string;
  Subject: string;
  TextBody: string;
  FromFull?: { Email: string; Name: string };
  ToFull?: { Email: string; Name: string }[];
}

export type InboundResult =
  | { outcome: 'rejected_sender' }
  | { outcome: 'duplicate' }
  | { outcome: 'unregistered' }
  | { outcome: 'pushed'; userId: string; message: string; parsed: boolean }
  | { outcome: 'push_failed'; userId: string; status: number };

export async function handleInboundEmail(payload: PostmarkInboundPayload): Promise<InboundResult> {
  const fromAddress = payload.FromFull?.Email?.toLowerCase();
  const allowedSender = process.env.ALLOWED_SENDER?.toLowerCase();
  if (!fromAddress || fromAddress !== allowedSender) {
    console.log(JSON.stringify({ ev: 'reject_sender', from: fromAddress }));
    return { outcome: 'rejected_sender' };
  }

  if (await isDuplicateMessage(payload.MessageID)) {
    console.log(JSON.stringify({ ev: 'duplicate', msgId: payload.MessageID }));
    return { outcome: 'duplicate' };
  }

  const userId = await resolveUserId(payload);
  if (!userId) {
    console.log(JSON.stringify({ ev: 'unregistered', to: payload.ToFull?.[0]?.Email }));
    return { outcome: 'unregistered' };
  }

  const parsed = parseBeefPlus(payload.TextBody);
  const message = parsed ? formatNotification(parsed) : formatFallbackNotification(payload.Subject, payload.TextBody);
  if (!parsed) {
    console.log(JSON.stringify({ ev: 'parse_failed', subject: payload.Subject }));
  }

  const res = await pushMessage(userId, message);
  if (!res.ok) {
    await handlePushFailure(res, userId, payload);
    return { outcome: 'push_failed', userId, status: res.status };
  }

  await markMessageProcessed(payload.MessageID);
  console.log(JSON.stringify({ ev: 'push_ok', user: userId.slice(0, 6), msgId: payload.MessageID }));
  return { outcome: 'pushed', userId, message, parsed: Boolean(parsed) };
}

async function resolveUserId(payload: PostmarkInboundPayload): Promise<string | null> {
  const toAddress = payload.ToFull?.[0]?.Email?.toLowerCase();
  if (toAddress) {
    const userId = await getUserIdByEmail(toAddress);
    if (userId) return userId;
  }

  // 予備: 本文の「履修者：ID」から再構成(docs/design/06-mail-processing.md §6.3)
  const studentIdMatch = payload.TextBody.match(/履修者：(\S+)/);
  if (!studentIdMatch) return null;

  const fallbackEmail = `${studentIdMatch[1]}@${process.env.ALLOWED_USER_DOMAIN}`.toLowerCase();
  return getUserIdByEmail(fallbackEmail);
}

async function handlePushFailure(
  res: Response,
  userId: string,
  payload: PostmarkInboundPayload,
): Promise<void> {
  if (res.status === 400 || res.status === 403) {
    await deactivateUser(userId);
    console.log(JSON.stringify({ ev: 'push_deactivate', user: userId.slice(0, 6), status: res.status }));
    return;
  }

  // 429(quota枯渇)・5xx(一時障害) → 管理者へ退避(docs/design/09-error-handling.md §9.3)
  console.log(JSON.stringify({ ev: 'push_failed', status: res.status, msgId: payload.MessageID }));
  await sendAdminAlert(
    `LINE pushに失敗しました(status ${res.status})\nMessageID: ${payload.MessageID}\n\n件名: ${payload.Subject}\n\n${payload.TextBody}`,
  );
}
