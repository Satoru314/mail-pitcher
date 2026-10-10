'use client';

import { useRef, useState } from 'react';
import { parseEml } from '@/mail/eml';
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
  const [imported, setImported] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleEmlFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setImported('');
    try {
      const parsed = parseEml(new Uint8Array(await file.arrayBuffer()));
      if (parsed.from) setFrom(parsed.from);
      if (parsed.to) setTo(parsed.to);
      if (parsed.subject) setSubject(parsed.subject);
      if (parsed.textBody) setTextBody(parsed.textBody);
      setImported(`${file.name} を読み込みました`);
    } catch {
      setError('.emlの解析に失敗しました');
    } finally {
      // 同じファイルを連続で選び直せるように値をリセット
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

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
          <div className="rounded border border-dashed border-slate-300 p-3">
            <label className="text-sm font-medium text-slate-700">
              .emlファイルから読み込む(実際のメールを保存したファイル)
              <input
                ref={fileInputRef}
                type="file"
                accept=".eml,message/rfc822"
                onChange={handleEmlFile}
                className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm hover:file:bg-slate-200"
              />
            </label>
            {imported && <p className="mt-2 text-xs text-emerald-700">✅ {imported}(下のフォームに反映済み)</p>}
            <p className="mt-1 text-xs text-slate-500">
              ISO-2022-JP / Base64 / quoted-printable をデコードして From/To/Subject/本文を自動入力します。
            </p>
          </div>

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
