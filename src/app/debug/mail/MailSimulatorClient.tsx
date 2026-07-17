'use client';

import { useState } from 'react';
import { Card, Input, Textarea, Button, ErrorText } from '@/components/ui';

const SAMPLE_BODY = `履修者：2474393t

曜日・時限：月曜３限
授業名：情報基礎
教員名：山田太郎
更新内容：
・資料(第1回講義スライド)が追加されました。(04/10 09:00)

========================================
本メールはBEEF+システムより自動送信されています。`;

export function MailSimulatorClient() {
  const [from, setFrom] = useState('noreply@beefplus.center.kobe-u.ac.jp');
  const [to, setTo] = useState('2474393t@stu.kobe-u.ac.jp');
  const [subject, setSubject] = useState('【BEEF+】更新通知');
  const [textBody, setTextBody] = useState(SAMPLE_BODY);
  const [result, setResult] = useState<unknown>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch('/api/debug/mail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, subject, textBody }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? '実行に失敗しました');
      } else {
        setResult(data.result);
      }
    } catch {
      setError('通信に失敗しました');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-4">
      <Card>
        <div className="grid gap-3">
          <label className="text-sm font-medium text-slate-700">
            From(送信元。ALLOWED_SENDERと一致しないと reject_sender になる)
            <Input className="mt-1" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="text-sm font-medium text-slate-700">
            To(この宛先で登録済みユーザーを検索する。未登録なら unregistered になる)
            <Input className="mt-1" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Subject
            <Input className="mt-1" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </label>
          <label className="text-sm font-medium text-slate-700">
            TextBody
            <Textarea className="mt-1" rows={12} value={textBody} onChange={(e) => setTextBody(e.target.value)} />
          </label>
          <Button onClick={submit} disabled={loading}>
            {loading ? '送信中...' : 'このメールを受信させる'}
          </Button>
          <ErrorText>{error}</ErrorText>
          <p className="text-xs text-slate-500">
            事前に <a className="underline" href="/debug/register">登録フロー確認</a> でToのアドレスを登録しておくと push_ok
            まで進める。結果は <a className="underline" href="/debug/outbox">送信outbox</a> でも確認できる。
          </p>
        </div>
      </Card>

      {result !== null && (
        <Card>
          <h2 className="mb-2 font-semibold text-slate-800">結果</h2>
          <pre className="whitespace-pre-wrap rounded bg-slate-100 p-3 text-sm">
            {JSON.stringify(result, null, 2)}
          </pre>
        </Card>
      )}
    </div>
  );
}
