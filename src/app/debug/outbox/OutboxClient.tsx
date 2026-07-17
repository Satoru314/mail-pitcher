'use client';

import { useEffect, useState } from 'react';
import type { OutboxEmail, OutboxLineMessage } from '@/lib/devState';
import { Card, Button, SecondaryButton, Badge } from '@/components/ui';

interface DebugState {
  usingMockRedis: boolean;
  lineOutbox: OutboxLineMessage[];
  emailOutbox: OutboxEmail[];
  kv: Array<{ key: string; value: unknown; expiresAt: number | null }>;
  env: Record<string, boolean | string | null>;
}

export function OutboxClient() {
  const [state, setState] = useState<DebugState | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/debug/state');
    setState(await res.json());
    setLoading(false);
  }

  async function reset() {
    await fetch('/api/debug/reset', { method: 'POST' });
    await load();
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3">
        <Button onClick={load} disabled={loading}>
          {loading ? '読み込み中...' : '再読み込み'}
        </Button>
        <SecondaryButton onClick={reset}>outbox / KVをクリア</SecondaryButton>
        {state && (
          <Badge tone={state.usingMockRedis ? 'warn' : 'ok'}>
            {state.usingMockRedis ? 'インメモリKV(モック)使用中' : 'Upstash Redis接続中'}
          </Badge>
        )}
      </div>

      {state && (
        <>
          <Card>
            <h2 className="mb-2 font-semibold text-slate-800">LINE push outbox({state.lineOutbox.length})</h2>
            {state.lineOutbox.length === 0 && <p className="text-sm text-slate-500">まだ送信なし</p>}
            <ul className="space-y-2">
              {state.lineOutbox.map((m, i) => (
                <li key={i} className="rounded border border-slate-200 p-2 text-sm">
                  <div className="text-xs text-slate-400">
                    to: {m.to} / {new Date(m.sentAt).toLocaleString('ja-JP')}
                  </div>
                  <pre className="whitespace-pre-wrap">{m.text}</pre>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <h2 className="mb-2 font-semibold text-slate-800">メール送信 outbox({state.emailOutbox.length})</h2>
            {state.emailOutbox.length === 0 && <p className="text-sm text-slate-500">まだ送信なし</p>}
            <ul className="space-y-2">
              {state.emailOutbox.map((m, i) => (
                <li key={i} className="rounded border border-slate-200 p-2 text-sm">
                  <div className="text-xs text-slate-400">
                    to: {m.to} / {new Date(m.sentAt).toLocaleString('ja-JP')}
                  </div>
                  <div className="font-medium">{m.subject}</div>
                  <pre className="whitespace-pre-wrap">{m.text}</pre>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <h2 className="mb-2 font-semibold text-slate-800">KVダンプ({state.kv.length}件)</h2>
            {state.kv.length === 0 && <p className="text-sm text-slate-500">空です</p>}
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded bg-slate-100 p-3 text-xs">
              {JSON.stringify(state.kv, null, 2)}
            </pre>
          </Card>
        </>
      )}
    </div>
  );
}
