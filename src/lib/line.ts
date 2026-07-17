import { mockOutbox, assertAvailableInProd, isProd } from './devState';

// LINE Messaging API / IDトークン検証(docs/design/06-mail-processing.md §6.6, docs/design/07-liff.md §7.3)
// 資格情報が無い場合、開発時のみモック(インメモリoutbox)にフォールバックする。

const hasLineChannelToken = Boolean(process.env.LINE_CHANNEL_ACCESS_TOKEN);
const hasLineLoginChannelId = Boolean(process.env.LINE_LOGIN_CHANNEL_ID);

export async function pushMessage(userId: string, text: string): Promise<Response> {
  assertAvailableInProd('LINE_CHANNEL_ACCESS_TOKEN', hasLineChannelToken);

  if (!hasLineChannelToken) {
    mockOutbox.addLine(userId, text);
    return new Response(JSON.stringify({ mocked: true }), { status: 200 });
  }

  return fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: userId,
      messages: [{ type: 'text', text }],
    }),
  });
}

interface VerifyIdTokenResult {
  ok: true;
  userId: string;
}

interface VerifyIdTokenError {
  ok: false;
  code: 'TOKEN_INVALID' | 'TOKEN_EXPIRED';
}

const DEBUG_TOKEN_PREFIX = 'debug:';

// 開発時専用のバイパス: idTokenとして "debug:<好きなuserId>" を渡すと
// 本物のLINEログインなしにそのuserIdとして扱う。本番では絶対に許可しない。
export async function verifyIdToken(idToken: string): Promise<VerifyIdTokenResult | VerifyIdTokenError> {
  if (!isProd && idToken.startsWith(DEBUG_TOKEN_PREFIX)) {
    return { ok: true, userId: idToken.slice(DEBUG_TOKEN_PREFIX.length) };
  }

  assertAvailableInProd('LINE_LOGIN_CHANNEL_ID', hasLineLoginChannelId);
  if (!hasLineLoginChannelId) {
    return { ok: false, code: 'TOKEN_INVALID' };
  }

  const res = await fetch('https://api.line.me/oauth2/v2.1/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      id_token: idToken,
      client_id: process.env.LINE_LOGIN_CHANNEL_ID!,
    }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const code =
      body?.error === 'invalid_request' && body?.error_description?.includes('expired')
        ? 'TOKEN_EXPIRED'
        : 'TOKEN_INVALID';
    return { ok: false, code };
  }

  const payload = (await res.json()) as { sub: string };
  return { ok: true, userId: payload.sub };
}
