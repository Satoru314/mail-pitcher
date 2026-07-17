'use client';

import { useState } from 'react';
import type { OutboxEmail } from '@/lib/devState';
import { Card, Input, Button, ErrorText, Badge } from '@/components/ui';

type Stage = 'email' | 'otp' | 'done';

function randomDebugUserId(): string {
  return `debug-user-${Math.random().toString(36).slice(2, 10)}`;
}

export function RegisterDebugClient() {
  const [userId, setUserId] = useState(randomDebugUserId);
  const [email, setEmail] = useState('2474393t@stu.kobe-u.ac.jp');
  const [otp, setOtp] = useState('');
  const [stage, setStage] = useState<Stage>('email');
  const [message, setMessage] = useState('');
  const [foundOtp, setFoundOtp] = useState<string | null>(null);

  const idToken = `debug:${userId}`;

  async function start() {
    setMessage('');
    setFoundOtp(null);

    const res = await fetch('/api/register/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken, email }),
    });
    const data = await res.json();
    if (!data.ok) {
      setMessage(data.message);
      return;
    }

    setStage('otp');

    // outboxから今送られたOTPメールをのぞき見て自動入力補助する(デバッグ専用)
    const stateRes = await fetch('/api/debug/state');
    const state = (await stateRes.json()) as { emailOutbox: OutboxEmail[] };
    const mail = state.emailOutbox.find((m) => m.to === email);
    const match = mail?.text.match(/(\d{6})/);
    if (match) setFoundOtp(match[1]);
  }

  async function verify() {
    setMessage('');
    const res = await fetch('/api/register/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken, otp }),
    });
    const data = await res.json();
    if (!data.ok) {
      setMessage(data.message);
      return;
    }
    setStage('done');
  }

  function reset() {
    setUserId(randomDebugUserId());
    setOtp('');
    setMessage('');
    setFoundOtp(null);
    setStage('email');
  }

  return (
    <div className="grid gap-4">
      <Card>
        <p className="mb-3 text-sm text-slate-500">
          idToken に <code>debug:&lt;userId&gt;</code> を使ってverifyIdTokenをバイパスする(このバイパスは本番では無効)。
        </p>
        <label className="block text-sm font-medium text-slate-700">
          userId(LINEのuserId代わり。何でもよい)
          <Input
            className="mt-1"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            disabled={stage !== 'email'}
          />
        </label>
      </Card>

      {stage === 'email' && (
        <Card>
          <label className="block text-sm font-medium text-slate-700">
            メールアドレス
            <Input className="mt-1" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <Button className="mt-3" onClick={start}>
            確認コードを送る
          </Button>
        </Card>
      )}

      {stage === 'otp' && (
        <Card>
          {foundOtp && (
            <p className="mb-3 text-sm">
              <Badge tone="ok">デバッグ検出</Badge> outboxから見つけたOTP:{' '}
              <code className="font-bold">{foundOtp}</code>
            </p>
          )}
          <label className="block text-sm font-medium text-slate-700">
            OTP
            <Input className="mt-1" value={otp} onChange={(e) => setOtp(e.target.value)} />
          </label>
          <Button className="mt-3" onClick={verify}>
            検証
          </Button>
        </Card>
      )}

      {stage === 'done' && (
        <Card>
          <p className="text-emerald-700">
            ✅ 登録完了。<a className="underline" href="/debug/outbox">送信outbox</a>{' '}
            でLINEの完了通知が積まれているか確認できます。
          </p>
          <Button className="mt-3" onClick={reset}>
            別のuserIdでもう一度試す
          </Button>
        </Card>
      )}

      <ErrorText>{message}</ErrorText>
    </div>
  );
}
