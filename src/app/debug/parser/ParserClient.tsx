'use client';

import { useState } from 'react';
import { parseBeefPlus } from '@/mail/parser';
import { formatNotification } from '@/mail/format';
import { Card, Textarea, Button } from '@/components/ui';

const SAMPLE = `履修者：2474393t

曜日・時限：月曜３限
授業名：情報基礎
教員名：山田太郎
更新内容：
・資料(第1回講義スライド)が追加されました。(04/10 09:00)
・課題(レポート1)が更新されました。(04/11 23:59)

曜日・時限：火曜２限
授業名：線形代数
教員名：鈴木花子
更新内容：
・お知らせ(休講のお知らせ)が追加されました。(04/12 08:00)

========================================
本メールはBEEF+システムより自動送信されています。返信はできません。`;

export function ParserClient() {
  const [input, setInput] = useState(SAMPLE);
  const [ran, setRan] = useState(false);
  const [parsed, setParsed] = useState<ReturnType<typeof parseBeefPlus>>(null);
  const [formatted, setFormatted] = useState('');

  function run() {
    const result = parseBeefPlus(input);
    setParsed(result);
    setFormatted(result ? formatNotification(result) : '');
    setRan(true);
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <h2 className="mb-2 font-semibold text-slate-800">入力(TextBody)</h2>
        <Textarea rows={18} value={input} onChange={(e) => setInput(e.target.value)} />
        <Button className="mt-3" onClick={run}>
          パース実行
        </Button>
      </Card>

      <Card>
        <h2 className="mb-2 font-semibold text-slate-800">結果</h2>
        {!ran && <p className="text-sm text-slate-500">まだ実行していません</p>}
        {ran && !parsed && (
          <p className="text-sm text-amber-700">
            パース失敗(科目ブロックが0件)。実際の受信処理ではフォールバック通知になります。
          </p>
        )}
        {ran && parsed && (
          <>
            <h3 className="mb-1 text-sm font-semibold text-slate-600">LINE通知プレビュー</h3>
            <pre className="mb-4 whitespace-pre-wrap rounded bg-slate-100 p-3 text-sm">{formatted}</pre>
            <h3 className="mb-1 text-sm font-semibold text-slate-600">パース結果(JSON)</h3>
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded bg-slate-100 p-3 text-xs">
              {JSON.stringify(parsed, null, 2)}
            </pre>
          </>
        )}
      </Card>
    </div>
  );
}
