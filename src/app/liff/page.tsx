'use client';

// 登録フォームの画面状態遷移(docs/design/07-liff.md §7.4)
import { useEffect, useState } from 'react';
import liff from '@line/liff';
import { Card, PageHeader, Input, Button, ErrorText } from '@/components/ui';

type Screen = 'init' | 'email' | 'otp' | 'done' | 'error-outside' | 'error-init';

const LIFF_URL = `https://liff.line.me/${process.env.NEXT_PUBLIC_LIFF_ID}`;

export default function LiffPage() {
  const [screen, setScreen] = useState<Screen>('init');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    liff
      .init({ liffId: process.env.NEXT_PUBLIC_LIFF_ID! })
      .then(() => {
        if (!liff.isInClient() && !liff.isLoggedIn()) {
          setScreen('error-outside');
          return;
        }
        setScreen('email');
      })
      .catch(() => setScreen('error-init'));
  }, []);

  async function getIdTokenOrReLogin(): Promise<string | null> {
    const idToken = liff.getIDToken();
    if (!idToken) {
      liff.login();
      return null;
    }
    return idToken;
  }

  async function handleStart() {
    setMessage('');
    if (!email.toLowerCase().endsWith('@stu.kobe-u.ac.jp')) {
      setMessage('神戸大学の学生メールアドレス(@stu.kobe-u.ac.jp)のみ登録できます');
      return;
    }

    const idToken = await getIdTokenOrReLogin();
    if (!idToken) return;

    try {
      const res = await fetch('/api/register/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, email }),
      });
      const data = await res.json();
      if (data.ok) {
        setScreen('otp');
      } else if (data.code === 'TOKEN_EXPIRED') {
        liff.login();
      } else {
        setMessage(data.message);
      }
    } catch {
      setMessage('通信に失敗しました。電波の良い場所でお試しください');
    }
  }

  async function handleVerify() {
    setMessage('');
    const idToken = await getIdTokenOrReLogin();
    if (!idToken) return;

    try {
      const res = await fetch('/api/register/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, otp }),
      });
      const data = await res.json();
      if (data.ok) {
        setScreen('done');
      } else if (data.code === 'TOKEN_EXPIRED') {
        liff.login();
      } else {
        setMessage(data.message);
        if (data.code === 'OTP_EXPIRED' || data.code === 'TOO_MANY_ATTEMPTS') {
          setScreen('email');
        }
      }
    } catch {
      setMessage('通信に失敗しました。電波の良い場所でお試しください');
    }
  }

  return (
    <main className="mx-auto max-w-md p-6">
      <PageHeader title="Beef通知くん 登録" />

      {screen === 'init' && <p className="text-sm text-slate-500">読み込み中...</p>}

      {screen === 'error-outside' && (
        <Card>
          <p className="mb-2 text-sm">このページはLINEアプリ内から開いてください。</p>
          <a className="break-all text-sm text-emerald-700 underline" href={LIFF_URL}>
            {LIFF_URL}
          </a>
        </Card>
      )}

      {screen === 'error-init' && (
        <Card>
          <p className="text-sm">読み込みに失敗しました。トークに戻って開き直してください。</p>
        </Card>
      )}

      {screen === 'email' && (
        <Card>
          <p className="mb-3 text-sm text-slate-600">
            学籍番号のメールアドレスに確認コードを送ります。Gmailに転送設定済みの人はGmailに届きます。
          </p>
          <Input
            type="email"
            placeholder="例: 2474393t@stu.kobe-u.ac.jp"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button className="mt-3 w-full" onClick={handleStart}>
            送信
          </Button>
          <div className="mt-2">
            <ErrorText>{message}</ErrorText>
          </div>
        </Card>
      )}

      {screen === 'otp' && (
        <Card>
          <p className="mb-3 text-sm text-slate-600">
            {email} に6桁のコードを送りました(有効期限10分)。届かない場合は迷惑メールフォルダも確認してください。
          </p>
          <Input
            type="text"
            inputMode="numeric"
            placeholder="123456"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
          />
          <Button className="mt-3 w-full" onClick={handleVerify}>
            検証
          </Button>
          <div className="mt-2">
            <ErrorText>{message}</ErrorText>
          </div>
        </Card>
      )}

      {screen === 'done' && (
        <Card>
          <p className="mb-3 text-sm">✅ 連携完了!最後にOutlookで転送設定をしてください。</p>
          <a className="text-emerald-700 underline" href="/setup">
            転送設定の手順へ
          </a>
        </Card>
      )}
    </main>
  );
}
