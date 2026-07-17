import Link from 'next/link';
import { guardDebugPage } from '@/lib/debugGuard';
import { Card, PageHeader, Badge } from '@/components/ui';

const ENV_CHECKS = [
  'LINE_CHANNEL_ACCESS_TOKEN',
  'LINE_LOGIN_CHANNEL_ID',
  'POSTMARK_SERVER_TOKEN',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
] as const;

const TOOLS = [
  { href: '/debug/parser', title: 'パーサー動作確認', desc: 'BEEF+本文を貼り付けて抽出結果・LINE通知プレビューを見る' },
  { href: '/debug/mail', title: '受信メール シミュレーター', desc: 'Postmark Inbound Webhookを模したリクエストを送って一連の処理を確認する' },
  { href: '/debug/register', title: '登録フロー確認', desc: '実LINEアプリなしで、userIdを手入力して登録OTPの流れを試す' },
  { href: '/debug/outbox', title: '送信outbox', desc: 'モックのLINE push・メール送信ログとKVの中身を見る' },
];

export default function DebugIndexPage() {
  guardDebugPage();

  return (
    <main className="mx-auto max-w-2xl p-8">
      <PageHeader title="デバッグメニュー" description="開発環境専用(本番デプロイでは404になる)" />

      <div className="grid gap-4">
        <Card>
          <h2 className="mb-3 font-semibold text-slate-800">環境変数の設定状況</h2>
          <ul className="space-y-1.5 text-sm">
            {ENV_CHECKS.map((key) => {
              const ok = Boolean(process.env[key]);
              return (
                <li key={key} className="flex items-center justify-between">
                  <code className="text-slate-600">{key}</code>
                  <Badge tone={ok ? 'ok' : 'warn'}>{ok ? '設定済み' : '未設定(モックで動作)'}</Badge>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold text-slate-800">ツール</h2>
          <ul className="space-y-3">
            {TOOLS.map((tool) => (
              <li key={tool.href}>
                <Link className="font-medium text-emerald-700 underline" href={tool.href}>
                  {tool.title}
                </Link>
                <p className="text-sm text-slate-500">{tool.desc}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </main>
  );
}
