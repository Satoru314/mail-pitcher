import { mockOutbox, assertAvailableInProd } from './devState';

// Postmark送信API(OTPメール・管理者アラート共用。docs/design/08-api.md §8.1, docs/design/09-error-handling.md §9.3)
// 資格情報が無い場合、開発時のみモック(インメモリoutbox)にフォールバックする。

const hasPostmarkToken = Boolean(process.env.POSTMARK_SERVER_TOKEN);

export async function sendEmail(to: string, subject: string, text: string): Promise<void> {
  assertAvailableInProd('POSTMARK_SERVER_TOKEN', hasPostmarkToken);

  if (!hasPostmarkToken) {
    mockOutbox.addEmail(to, subject, text);
    return;
  }

  const res = await fetch('https://api.postmarkapp.com/email', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-Postmark-Server-Token': process.env.POSTMARK_SERVER_TOKEN!,
    },
    body: JSON.stringify({
      From: `Beef通知くん <verify@${process.env.EMAIL_DOMAIN}>`,
      To: to,
      Subject: subject,
      TextBody: text,
    }),
  });

  if (!res.ok) {
    throw new Error(`postmark send failed: ${res.status}`);
  }
}

export async function sendAdminAlert(text: string): Promise<void> {
  const adminAddress = process.env.ADMIN_FORWARD;
  if (!adminAddress) return;
  try {
    await sendEmail(adminAddress, '[Beef通知くん] 処理エラー', text);
  } catch (err) {
    console.log(JSON.stringify({ ev: 'admin_alert_failed', err: String(err) }));
  }
}
